import { rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { SCREENSAVER_CFR_TIMESCALE } from '../../shared/screensaver'
import {
  SUBSCRIBE_ANIMATION_FPS,
  subscribeAnimationOccurrences,
  type SubscribeAnimationSettings,
} from '../../shared/screensaverSubscribeAnimation'
import type { ScreensaverComposition } from '../../shared/screensaverComposition'
import { resolveScreensaverMuxEligibility } from '../../shared/screensaverMuxStrategy'
import type { EncoderId } from './encoders'
import { n, RenderCancelled, spawnFfmpeg, verifyVideoOutput } from './ffmpegUtil'
import { probeSourceDetails } from './probe'
import type { ScreensaverRenderHooks } from './renderScreensaver'
import {
  compositionFilterLines,
  legacyScaleFilter,
  planVideoLoopCycleCoverage,
  shouldReuseFilteredVideoCycle,
  videoLoopCycleFrameCount,
} from './screensaverGraph'
import { muxScreensaverAudio } from './screensaverAudioMux'
import { screensaverExportExpectsAudio } from './screensaverSoundEffectMix'

/**
 * Shared MP4 track timescale for hybrid VFR segments.
 * Static (1 fps) and animation (SUBSCRIBE_ANIMATION_FPS) keep different packet
 * durations, but the same timescale so concat stream-copy preserves wall-clock
 * length. See docs/optimized-cfr-poc-report.md (64 s vs 60 s defect).
 */
const VFR_TIMESCALE = SCREENSAVER_CFR_TIMESCALE

export interface HybridJob {
  id: string
  width: number
  height: number
  fps: number
  duration: number
  compositionPath: string | null
  musicPath: string | null
  audioAssetId?: string | null
  mediaPath: string
  mediaKind: 'image' | 'video'
  mode: 'static' | 'loop'
  fit: 'contain' | 'cover' | 'blur'
  backgroundColor: string
  composition: ScreensaverComposition | null
  framePath: string | null
  maskPath: string | null
  sourceWidth: number
  sourceHeight: number
  audioMode: 'none' | 'source' | 'upload'
  audioVolume: number
  audioFadeIn: number
  audioFadeOut: number
  loopAudio: boolean
  soundEffectsEnabled?: boolean
  soundEffectAssetId?: string | null
  soundEffectVolume?: number | null
  sourceHasAudio: boolean
  subscribeAnimation: SubscribeAnimationSettings
  animationDir: string
  animationOverlayX: number
  animationOverlayY: number
  /** Source media length. Used to encode one filtered loop cycle and copy it across long gaps. */
  sourceDuration: number
}

interface VideoCycleReuse {
  frames: number
  path: string | null
  remainders: Map<number, string>
  scratch: string[]
}

interface ChosenEncoder {
  id: EncoderId
  label: string
  hardware: boolean
  args: string[]
}

export async function renderScreensaverHybrid(
  job: HybridJob,
  encoder: ChosenEncoder,
  outputPath: string,
  workDir: string,
  hooks: ScreensaverRenderHooks,
  inheritedWarning: string | null,
): Promise<{
  outputPath: string
  bytes: number
  duration: number
  warning: string | null
  processingStrategy?: string
  processingLabel?: string
  lossyEncodeCount?: number
}> {
  if (hooks.cancelled()) throw new RenderCancelled()
  hooks.onStatus('rendering', 'Encoding subscribe animation segments')
  const occurrences = subscribeAnimationOccurrences(job.subscribeAnimation, job.duration)
  if (occurrences.length < 1) throw new Error('Subscribe animation does not fit in the export duration.')

  const animSec = occurrences[0]!.durationSec
  const animPath = path.join(workDir, 'seg-anim.mp4')
  const concatList = path.join(workDir, 'segments.txt')
  const videoOnly = path.join(workDir, 'video-only.mp4')
  const tempFiles: string[] = [animPath, concatList, videoOnly]
  const cycleReuse: VideoCycleReuse | null =
    !usesStillBackground(job) && shouldReuseFilteredVideoCycle(job.sourceDuration, job.duration)
      ? {
          frames: videoLoopCycleFrameCount(job.sourceDuration, job.fps),
          path: null,
          remainders: new Map(),
          scratch: tempFiles,
        }
      : null
  let warning = inheritedWarning
  const eligibility = resolveScreensaverMuxEligibility()
  const expectAudio = wantsAudio(job)

  try {
    await encodeAnimationSegment(job, encoder, animPath, animSec, hooks, 0.5, eligibility.skipIntermediateFaststart)
    if (hooks.cancelled()) throw new RenderCancelled()

    type HybridPiece = { kind: 'static' | 'dynamic'; durationSec: number; path: string }
    const pieces: HybridPiece[] = []
    const staticByDuration = new Map<string, string>()
    let cursor = 0
    let staticIndex = 0

    const ensureStatic = async (durationSec: number, progressCap: number): Promise<string> => {
      const key = n(durationSec)
      const existing = staticByDuration.get(key)
      if (existing) return existing
      const file = path.join(workDir, `seg-static-${staticIndex}.mp4`)
      staticIndex += 1
      tempFiles.push(file)
      await encodeStaticSegment(
        job,
        encoder,
        file,
        durationSec,
        hooks,
        progressCap,
        eligibility.skipIntermediateFaststart,
        cycleReuse,
      )
      staticByDuration.set(key, file)
      return file
    }

    for (let index = 0; index < occurrences.length; index += 1) {
      const occurrence = occurrences[index]!
      const gap = occurrence.startSec - cursor
      if (gap >= 0.05) {
        const file = await ensureStatic(gap, 0.35 + (0.4 * index) / Math.max(1, occurrences.length))
        pieces.push({ kind: 'static', durationSec: gap, path: file })
      }
      pieces.push({ kind: 'dynamic', durationSec: occurrence.durationSec, path: animPath })
      cursor = occurrence.startSec + occurrence.durationSec
    }
    const tailSec = job.duration - cursor
    if (tailSec >= 0.05) {
      const file = await ensureStatic(tailSec, 0.9)
      pieces.push({ kind: 'static', durationSec: tailSec, path: file })
    }
    if (hooks.cancelled()) throw new RenderCancelled()

    const entries: string[] = ['ffconcat version 1.0']
    for (const piece of pieces) {
      entries.push(`file '${escapeConcatPath(piece.path)}'`)
      entries.push(`duration ${n(piece.durationSec)}`)
    }
    await writeFile(concatList, `${entries.join('\n')}\n`)

    let audioMeta: { processingStrategy?: string; processingLabel?: string; lossyEncodeCount?: number } = {
      lossyEncodeCount: 0,
    }

    const buildVideoOnly = async (): Promise<void> => {
      try {
        await concatCopy(concatList, videoOnly, job.duration, hooks, false)
      } catch (error) {
        if (hooks.cancelled() || error instanceof RenderCancelled) throw error
        warning = warning
          ? `${warning} Segment concat copy failed; re-encoded with VFR.`
          : 'Segment concat copy failed; re-encoded with VFR.'
        await concatReencode(job, encoder, concatList, videoOnly, hooks)
      }
    }

    if (eligibility.directVideoAssembly && !expectAudio) {
      try {
        hooks.onStatus('rendering', 'Muxing final video')
        await concatCopy(concatList, outputPath, job.duration, hooks, true)
      } catch (error) {
        if (hooks.cancelled() || error instanceof RenderCancelled) throw error
        warning = warning
          ? `${warning} Segment concat copy failed; re-encoded with VFR.`
          : 'Segment concat copy failed; re-encoded with VFR.'
        await concatReencode(job, encoder, concatList, videoOnly, hooks)
        audioMeta = await muxAudio(job, videoOnly, outputPath, workDir, hooks)
      }
    } else if (eligibility.directVideoAssembly && expectAudio) {
      try {
        hooks.onStatus('rendering', 'Muxing final video')
        const meta = await muxScreensaverAudio({
          job: {
            id: job.id,
            duration: job.duration,
            audioMode: job.audioMode,
            audioVolume: job.audioVolume,
            audioFadeIn: job.audioFadeIn,
            audioFadeOut: job.audioFadeOut,
            loopAudio: job.loopAudio,
            soundEffectsEnabled: job.soundEffectsEnabled,
            soundEffectAssetId: job.soundEffectAssetId,
            soundEffectVolume: job.soundEffectVolume,
            musicPath: job.musicPath,
            audioAssetId: job.audioAssetId,
            sourceHasAudio: job.sourceHasAudio,
            mediaKind: job.mediaKind,
            mediaPath: job.mediaPath,
          },
          videoInput: { kind: 'concat', listPath: concatList, timescale: VFR_TIMESCALE },
          outputPath,
          workDir,
          durationSec: job.duration,
          hooks,
          copyVideo: true,
          preferDirectAudioLoop: eligibility.directAudioPeriodLoop,
          onFaststartStatus: () => hooks.onStatus('rendering', 'Optimizing MP4 metadata'),
        })
        audioMeta = {
          processingStrategy: meta.processingStrategy,
          processingLabel: meta.processingLabel,
          lossyEncodeCount: meta.lossyEncodeCount,
        }
      } catch (error) {
        if (hooks.cancelled() || error instanceof RenderCancelled) throw error
        console.warn('[Hybrid] Direct concat mux failed; using video-only intermediate.', error)
        await rm(outputPath, { force: true }).catch(() => undefined)
        await buildVideoOnly()
        audioMeta = await muxAudio(job, videoOnly, outputPath, workDir, hooks)
      }
    } else {
      await buildVideoOnly()
      audioMeta = await muxAudio(job, videoOnly, outputPath, workDir, hooks)
    }

    if (hooks.cancelled()) throw new RenderCancelled()
    hooks.onStatus('verifying', 'Validating output')
    return {
      ...(await verifyVideoOutput(outputPath, job.width, job.height, job.duration, expectAudio)),
      warning,
      ...audioMeta,
    }
  } finally {
    await Promise.all(tempFiles.map((file) => rm(file, { force: true }).catch(() => undefined)))
  }
}

function usesStillBackground(job: HybridJob): boolean {
  return Boolean(job.compositionPath) && (job.mediaKind === 'image' || job.mode === 'static')
}

function appendVideoLoopInputs(args: string[], job: HybridJob): { maskIndex: number | null; frameIndex: number | null } {
  args.push('-stream_loop', '-1', '-i', job.mediaPath)
  let maskIndex: number | null = null
  let frameIndex: number | null = null
  if (job.maskPath) {
    args.push('-i', job.maskPath)
    maskIndex = 1
  }
  if (job.framePath) {
    args.push('-loop', '1', '-i', job.framePath)
    frameIndex = maskIndex == null ? 1 : 2
  }
  return { maskIndex, frameIndex }
}

function videoLoopBackgroundLines(
  job: HybridJob,
  durationSec: number,
  fps: number,
  outputLabel: string,
  maskIndex: number | null,
  frameIndex: number | null,
): string[] {
  if (job.composition && job.sourceWidth > 0 && job.sourceHeight > 0) {
    return compositionFilterLines({
      composition: job.composition,
      inputLabel: '0:v',
      outputLabel,
      sourceWidth: job.sourceWidth,
      sourceHeight: job.sourceHeight,
      width: job.width,
      height: job.height,
      fps,
      duration: durationSec,
      maskIndex,
      frameIndex,
    })
  }
  return [
    `[0:v]${legacyScaleFilter(job.width, job.height, job.fit, job.backgroundColor)},fps=${fps},trim=0:${n(durationSec)},setpts=PTS-STARTPTS[${outputLabel}]`,
  ]
}

async function encodeVideoLoopSegment(
  job: HybridJob,
  encoder: ChosenEncoder,
  output: string,
  durationSec: number,
  fps: number,
  hooks: ScreensaverRenderHooks,
  progressCap: number,
  skipFaststart: boolean,
  overlay: { animationDir: string; overlayX: number; overlayY: number } | null,
): Promise<void> {
  const filterPath = path.join(path.dirname(output), overlay ? 'seg-anim-vid-filter.txt' : 'seg-static-vid-filter.txt')
  const args = ['-y', '-hide_banner', '-progress', 'pipe:1', '-nostats']
  const { maskIndex, frameIndex } = appendVideoLoopInputs(args, job)
  const lines: string[] = []
  const outLabel = overlay ? 'bg' : 'vout'
  lines.push(...videoLoopBackgroundLines(job, durationSec, fps, outLabel, maskIndex, frameIndex))
  if (overlay) {
    const animIndex = args.filter((arg) => arg === '-i').length
    const animFps = String(SUBSCRIBE_ANIMATION_FPS)
    args.push('-framerate', animFps, '-start_number', '1', '-i', path.join(overlay.animationDir, '%04d.png'))
    lines.push(`[${animIndex}:v]format=rgba,fps=${animFps}[ov]`)
    lines.push(`[bg][ov]overlay=${overlay.overlayX}:${overlay.overlayY}:format=auto[vout]`)
  }
  await writeFile(filterPath, lines.join(';\n'))
  args.push(
    '-filter_complex_script',
    filterPath,
    '-map',
    '[vout]',
    '-an',
    ...encoder.args,
    '-r',
    String(fps),
    '-frames:v',
    String(Math.max(1, Math.round(durationSec * fps))),
    '-video_track_timescale',
    String(VFR_TIMESCALE),
  )
  if (!skipFaststart) args.push('-movflags', '+faststart')
  args.push(output)
  await spawnFfmpeg(args, durationSec, wrapProgress(hooks, progressCap))
}

async function encodeVideoStaticGap(
  job: HybridJob,
  encoder: ChosenEncoder,
  output: string,
  durationSec: number,
  hooks: ScreensaverRenderHooks,
  progressCap: number,
  skipFaststart: boolean,
  cycleReuse: VideoCycleReuse | null,
): Promise<void> {
  const gapFrames = Math.max(1, Math.round(durationSec * job.fps))
  const plan = cycleReuse
    ? planVideoLoopCycleCoverage(gapFrames, cycleReuse.frames, cycleReuse.path != null)
    : null
  if (!cycleReuse || !plan || cycleReuse.frames < 1) {
    await encodeVideoLoopSegment(job, encoder, output, durationSec, job.fps, hooks, progressCap, skipFaststart, null)
    return
  }
  try {
    if (!cycleReuse.path) {
      hooks.onStatus('rendering', 'Encoding reusable video loop')
      const cyclePath = path.join(path.dirname(output), 'seg-video-cycle.mp4')
      cycleReuse.scratch.push(cyclePath)
      await encodeVideoLoopSegment(
        job,
        encoder,
        cyclePath,
        cycleReuse.frames / job.fps,
        job.fps,
        hooks,
        progressCap,
        true,
        null,
      )
      cycleReuse.path = cyclePath
    }
    const cyclePath = cycleReuse.path
    if (!cyclePath) throw new Error('Reusable video loop was not encoded.')
    const files: string[] = []
    for (let index = 0; index < plan.repeats; index += 1) files.push(cyclePath)
    if (plan.remainderFrames > 0) {
      let remainder = cycleReuse.remainders.get(plan.remainderFrames)
      if (!remainder) {
        remainder = path.join(path.dirname(output), `seg-video-rem-${plan.remainderFrames}.mp4`)
        cycleReuse.scratch.push(remainder)
        await encodeVideoLoopSegment(
          job,
          encoder,
          remainder,
          plan.remainderFrames / job.fps,
          job.fps,
          hooks,
          progressCap,
          true,
          null,
        )
        cycleReuse.remainders.set(plan.remainderFrames, remainder)
      }
      files.push(remainder)
    }
    const listPath = path.join(path.dirname(output), `seg-video-gap-${gapFrames}.ffconcat`)
    cycleReuse.scratch.push(listPath)
    const lines = ['ffconcat version 1.0', ...files.map((file) => `file '${escapeConcatPath(file)}'`)]
    await writeFile(listPath, `${lines.join('\n')}\n`)
    await concatCopy(listPath, output, durationSec, hooks, skipFaststart)
    const copied = await probeSourceDetails(output)
    const slack = Math.max(0.5, durationSec * 0.01)
    if (copied.duration < durationSec - slack) {
      throw new Error('Reused video loop was shorter than the static gap.')
    }
  } catch (error) {
    if (hooks.cancelled() || error instanceof RenderCancelled) throw error
    cycleReuse.path = null
    cycleReuse.frames = 0
    await rm(output, { force: true }).catch(() => undefined)
    await encodeVideoLoopSegment(job, encoder, output, durationSec, job.fps, hooks, progressCap, skipFaststart, null)
  }
}

async function encodeStaticSegment(
  job: HybridJob,
  encoder: ChosenEncoder,
  output: string,
  durationSec: number,
  hooks: ScreensaverRenderHooks,
  progressCap: number,
  skipFaststart = true,
  cycleReuse: VideoCycleReuse | null = null,
): Promise<void> {
  if (!usesStillBackground(job)) {
    await encodeVideoStaticGap(job, encoder, output, durationSec, hooks, progressCap, skipFaststart, cycleReuse)
    return
  }
  const frameCount = Math.max(1, Math.round(durationSec))
  const args = [
    '-y',
    '-hide_banner',
    '-progress',
    'pipe:1',
    '-nostats',
    '-loop',
    '1',
    '-framerate',
    '1',
    '-i',
    job.compositionPath!,
    '-vf',
    `fps=1`,
    '-frames:v',
    String(frameCount),
    '-an',
    ...encoder.args,
    '-r',
    '1',
    '-video_track_timescale',
    String(VFR_TIMESCALE),
  ]
  if (!skipFaststart) args.push('-movflags', '+faststart')
  args.push(output)
  await spawnFfmpeg(args, durationSec, wrapProgress(hooks, progressCap))
}

async function encodeAnimationSegment(
  job: HybridJob,
  encoder: ChosenEncoder,
  output: string,
  durationSec: number,
  hooks: ScreensaverRenderHooks,
  progressCap: number,
  skipFaststart = true,
): Promise<void> {
  if (!usesStillBackground(job)) {
    await encodeVideoLoopSegment(job, encoder, output, durationSec, SUBSCRIBE_ANIMATION_FPS, hooks, progressCap, skipFaststart, {
      animationDir: job.animationDir,
      overlayX: job.animationOverlayX,
      overlayY: job.animationOverlayY,
    })
    return
  }
  const filterPath = path.join(path.dirname(output), 'seg-b-filter.txt')
  const ox = job.animationOverlayX
  const oy = job.animationOverlayY
  const animFps = String(SUBSCRIBE_ANIMATION_FPS)
  const lines = [
    `[0:v]fps=${animFps},trim=0:${n(durationSec)},setpts=PTS-STARTPTS[bg]`,
    `[1:v]format=rgba,fps=${animFps}[ov]`,
    `[bg][ov]overlay=${ox}:${oy}:format=auto[vout]`,
  ]
  await writeFile(filterPath, lines.join(';\n'))
  const args = [
    '-y',
    '-hide_banner',
    '-progress',
    'pipe:1',
    '-nostats',
    '-loop',
    '1',
    '-framerate',
    animFps,
    '-i',
    job.compositionPath!,
    '-framerate',
    animFps,
    '-start_number',
    '1',
    '-i',
    path.join(job.animationDir, '%04d.png'),
    '-filter_complex_script',
    filterPath,
    '-map',
    '[vout]',
    '-an',
    ...encoder.args,
    '-r',
    animFps,
    '-frames:v',
    String(Math.max(1, Math.round(durationSec * SUBSCRIBE_ANIMATION_FPS))),
    '-video_track_timescale',
    String(VFR_TIMESCALE),
  ]
  if (!skipFaststart) args.push('-movflags', '+faststart')
  args.push(output)
  await spawnFfmpeg(args, durationSec, wrapProgress(hooks, progressCap))
}

async function concatCopy(
  listPath: string,
  output: string,
  expectedDuration: number,
  hooks: ScreensaverRenderHooks,
  faststart: boolean,
): Promise<void> {
  const args = [
    '-y',
    '-hide_banner',
    '-progress',
    'pipe:1',
    '-nostats',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    listPath,
    '-c',
    'copy',
    '-avoid_negative_ts',
    'make_zero',
    '-video_track_timescale',
    String(VFR_TIMESCALE),
  ]
  if (faststart) args.push('-movflags', '+faststart')
  args.push(output)
  await spawnFfmpeg(args, expectedDuration, hooks)
}

function escapeConcatPath(file: string): string {
  return file.replace(/\\/g, '/').replace(/'/g, "'\\''")
}

async function concatReencode(job: HybridJob, encoder: ChosenEncoder, listPath: string, output: string, hooks: ScreensaverRenderHooks): Promise<void> {
  const args = [
    '-y',
    '-hide_banner',
    '-progress',
    'pipe:1',
    '-nostats',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    listPath,
    ...encoder.args,
    '-fps_mode',
    'vfr',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    output,
  ]
  await spawnFfmpeg(args, job.duration, hooks)
}

async function muxAudio(
  job: HybridJob,
  videoPath: string,
  outputPath: string,
  workDir: string,
  hooks: ScreensaverRenderHooks,
): Promise<{ processingStrategy?: string; processingLabel?: string; lossyEncodeCount?: number }> {
  if (!wantsAudio(job)) {
    const args = [
      '-y',
      '-hide_banner',
      '-progress',
      'pipe:1',
      '-nostats',
      '-i',
      videoPath,
      '-map',
      '0:v:0',
      '-c:v',
      'copy',
      '-an',
      '-t',
      n(job.duration + 0.05),
      '-movflags',
      '+faststart',
      outputPath,
    ]
    hooks.onStatus('rendering', 'Optimizing MP4 metadata')
    await spawnFfmpeg(args, job.duration, hooks)
    return { lossyEncodeCount: 0 }
  }
  const meta = await muxScreensaverAudio({
    job: {
      id: job.id,
      duration: job.duration,
      audioMode: job.audioMode,
      audioVolume: job.audioVolume,
      audioFadeIn: job.audioFadeIn,
      audioFadeOut: job.audioFadeOut,
      loopAudio: job.loopAudio,
      soundEffectsEnabled: job.soundEffectsEnabled,
      soundEffectAssetId: job.soundEffectAssetId,
      soundEffectVolume: job.soundEffectVolume,
      musicPath: job.musicPath,
      audioAssetId: job.audioAssetId,
      sourceHasAudio: job.sourceHasAudio,
      mediaKind: job.mediaKind,
      mediaPath: job.mediaPath,
    },
    videoPath,
    outputPath,
    workDir,
    durationSec: job.duration,
    hooks,
    copyVideo: true,
    onFaststartStatus: () => hooks.onStatus('rendering', 'Optimizing MP4 metadata'),
  })
  return {
    processingStrategy: meta.processingStrategy,
    processingLabel: meta.processingLabel,
    lossyEncodeCount: meta.lossyEncodeCount,
  }
}

function wantsAudio(job: HybridJob): boolean {
  return screensaverExportExpectsAudio(job)
}

function wrapProgress(hooks: ScreensaverRenderHooks, cap: number): ScreensaverRenderHooks {
  return {
    ...hooks,
    onProgress: (progress, message) => hooks.onProgress(Math.min(cap, progress * cap), message),
  }
}
