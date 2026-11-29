import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  cfrQualityToEncoderTier,
  type EncoderChoice,
  type ScreensaverCfrQuality,
  type ScreensaverProfile,
  type ScreensaverRenderMode,
} from '../../shared/screensaver'
import type { SubscribeAnimationSettings } from '../../shared/screensaverSubscribeAnimation'
import type { ScreensaverComposition } from '../../shared/screensaverComposition'
import { EncoderRejected, selectEncoder, type EncoderId } from './encoders'
import { n, RenderCancelled, spawnFfmpeg, verifyVideoOutput, type FfmpegStats } from './ffmpegUtil'
import { probeSourceDetails } from './probe'
import {
  canStreamCopy,
  compositionFilterLines,
  legacyScaleFilter,
  shouldReuseFilteredVideoCycle,
  type GraphJob,
} from './screensaverGraph'
import { renderScreensaverHybrid, type HybridJob } from './renderScreensaverHybrid'
import { renderScreensaverCfr } from './screensaverCfr/renderScreensaverCfr'
import { jobsDir, outputsDir } from './storage'
import type { ScreensaverSoundEffects } from '../../shared/screensaverSoundEffects'
import {
  appendLoopedSoundEffects,
  playlistAudioRequested,
  resolveSoundEffectMixLayers,
  screensaverExportExpectsAudio,
  SOUND_EFFECT_MIX_SAMPLE_RATE,
} from './screensaverSoundEffectMix'

export interface ScreensaverRenderRequest {
  mediaPath: string
  mediaKind: 'image' | 'video'
  mode: 'static' | 'loop'
  width: number
  height: number
  fps: number
  duration: number
  fit: 'contain' | 'cover' | 'blur'
  loopType: 'hard' | 'smooth'
  crossfadeSeconds: number
  audioMode: 'none' | 'source' | 'upload'
  audioVolume: number
  audioFadeIn: number
  audioFadeOut: number
  loopAudio: boolean
  backgroundColor: string
  musicPath: string | null
  /** Server audio-asset id when music came from the shared asset store (not a job-local copy). */
  audioAssetId?: string | null
  sourceDuration: number
  sourceHasAudio: boolean
  profile?: ScreensaverProfile
  encoder?: EncoderChoice
  /** Missing on older jobs — treated as fast-vfr. */
  renderingMode?: ScreensaverRenderMode | null
  cfrQuality?: ScreensaverCfrQuality | null
  composition?: ScreensaverComposition | null
  compositionPath?: string | null
  framePath?: string | null
  maskPath?: string | null
  sourceWidth?: number
  sourceHeight?: number
  sourceCodec?: string | null
  sourcePixFmt?: string | null
  sourceAudioCodec?: string | null
  subscribeAnimation?: SubscribeAnimationSettings | null
  animationDir?: string | null
  animationOverlayX?: number
  animationOverlayY?: number
  /** Persistent subscribe-animation cache key retained for the job lifetime. */
  animationCacheKey?: string | null
  soundEffects?: ScreensaverSoundEffects
  /** @deprecated Prefer soundEffects. */
  soundEffectsEnabled?: boolean
  /** @deprecated Prefer soundEffects. */
  soundEffectAssetId?: string | null
  /** @deprecated Prefer soundEffects. */
  soundEffectVolume?: number | null
}

export interface ScreensaverRenderHooks {
  cancelled: () => boolean
  onProgress: (progress: number, message?: string) => void
  onStats?: (stats: FfmpegStats) => void
  onSpawn?: (pid: number) => void
  onEncode?: (info: { encoder: string; hardware: boolean; encoderId: EncoderId }) => void
  onStatus: (status: 'preparing' | 'rendering' | 'verifying' | 'cancelled', message: string) => void
  registerKill: (kill: () => void) => void
}

interface ChosenEncoder {
  id: EncoderId
  label: string
  hardware: boolean
  args: string[]
}

export async function renderScreensaver(
  raw: ScreensaverRenderRequest & { id: string },
  hooks: ScreensaverRenderHooks,
): Promise<{ outputPath: string; bytes: number; duration: number; warning: string | null }> {
  if (hooks.cancelled()) throw new RenderCancelled()
  hooks.onStatus('preparing', 'Selecting encoder')
  hooks.onProgress(0.02, 'Selecting encoder')
  const job = normalize(raw)
  const still = job.mediaKind === 'image' || Boolean(job.compositionPath)
  const encoderTier =
    job.renderingMode === 'optimized-cfr' ? cfrQualityToEncoderTier(job.cfrQuality ?? 'balanced') : undefined
  const chosen = await selectEncoder({
    choice: job.encoder,
    profile: job.profile,
    tier: encoderTier,
    width: job.width,
    height: job.height,
    still,
  })
  hooks.onEncode?.({ encoder: chosen.label, hardware: chosen.hardware, encoderId: chosen.id })
  hooks.onProgress(0.06, 'Encoder ready')
  try {
    return await renderWithEncoder(job, chosen, hooks, null)
  } catch (error) {
    if (job.encoder !== 'auto' || chosen.id === 'libx264' || hooks.cancelled() || error instanceof RenderCancelled) throw error
    const detail = error instanceof Error ? error.message : 'The hardware encoder failed.'
    hooks.onStatus('preparing', 'Retrying with CPU encoder')
    hooks.onProgress(0.04, 'Retrying with CPU encoder')
    const cpu = await selectEncoder({
      choice: 'cpu',
      profile: job.profile,
      tier: encoderTier,
      width: job.width,
      height: job.height,
      still,
    })
    hooks.onEncode?.({ encoder: cpu.label, hardware: false, encoderId: cpu.id })
    hooks.onProgress(0.06, 'Encoder ready')
    const result = await renderWithEncoder(job, cpu, hooks, null)
    return { ...result, warning: joinWarning(result.warning, `${chosen.label} failed (${detail}). Used CPU encoding instead.`) }
  }
}

async function renderWithEncoder(
  job: NormalizedJob,
  encoder: ChosenEncoder,
  hooks: ScreensaverRenderHooks,
  inheritedWarning: string | null,
): Promise<{ outputPath: string; bytes: number; duration: number; warning: string | null }> {
  const outputPath = path.join(outputsDir, `${job.id}.mp4`)
  const workDir = path.join(jobsDir, job.id)
  await mkdir(workDir, { recursive: true })
  let warning = inheritedWarning
  const expectAudio = wantsAudio(job)

  if (canHybridSubscribe(job)) {
    if (job.mode === 'loop' && job.loopType === 'smooth' && job.mediaKind === 'video') {
      warning = joinWarning(
        warning,
        'Subscribe animation export uses a hard loop for segmented encoding (smooth crossfade is not applied).',
      )
    }
    const hybridResult = await renderScreensaverHybrid(
      hybridJobFromNormalized(job),
      encoder,
      outputPath,
      workDir,
      hooks,
      warning,
    )
    return hybridResult
  }

  if (canStreamCopy(job)) {
    try {
      await encodeCopy(job, outputPath, hooks)
      const verified = await verifyReady(outputPath, job, expectAudio)
      return { ...verified, warning }
    } catch (error) {
      if (hooks.cancelled() || error instanceof RenderCancelled) throw error
      warning = joinWarning(warning, 'Stream copy was not safe for this file. The video was re-encoded.')
      await rm(outputPath, { force: true }).catch(() => undefined)
    }
  }

  if (job.mode === 'loop' && job.loopType === 'smooth' && job.mediaKind === 'video') {
    const fade = Math.min(job.crossfadeSeconds, job.sourceDuration / 2 - 0.05)
    if (fade >= 0.25 && job.sourceDuration >= 1) {
      try {
        const cyclePath = path.join(workDir, 'cycle.mp4')
        await encodeSmoothCycle(job, encoder, cyclePath, fade, hooks)
        const cycle = await probeSourceDetails(cyclePath)
        await encodeLoopCopy(cyclePath, outputPath, job, hooks, cycle.audioCodec != null)
        try {
          const verified = await verifyReady(outputPath, job, expectAudio)
          return { ...verified, warning }
        } catch (error) {
          if (hooks.cancelled() || error instanceof RenderCancelled) throw error
          warning = joinWarning(warning, 'The looped crossfade could not be copied. It was re-encoded for the full duration.')
          await rm(outputPath, { force: true }).catch(() => undefined)
          await encodeFromCycle(job, encoder, cyclePath, outputPath, hooks)
          const verified = await verifyReady(outputPath, job, expectAudio)
          return { ...verified, warning }
        }
      } catch (error) {
        if (hooks.cancelled() || error instanceof RenderCancelled) throw error
        if (error instanceof EncoderRejected) throw error
        warning = joinWarning(warning, 'Smooth loop was not possible for this clip. Used a hard loop instead.')
      }
    } else {
      warning = joinWarning(warning, 'Smooth loop was not possible for this clip. Used a hard loop instead.')
    }
  }

  const useOptimizedCfr =
    job.renderingMode === 'optimized-cfr' &&
    job.compositionPath &&
    (job.mediaKind === 'image' || job.mode === 'static')

  if (useOptimizedCfr) {
    const cfrResult = await renderScreensaverCfr(
      {
        id: job.id,
        width: job.width,
        height: job.height,
        fps: job.fps,
        duration: job.duration,
        compositionPath: job.compositionPath!,
        musicPath: job.musicPath,
        audioAssetId: job.audioAssetId,
        mediaPath: job.mediaPath,
        mediaKind: job.mediaKind,
        audioMode: job.audioMode,
        audioVolume: job.audioVolume,
        audioFadeIn: job.audioFadeIn,
        audioFadeOut: job.audioFadeOut,
        loopAudio: job.loopAudio,
        soundEffects: job.soundEffects,
        sourceHasAudio: job.sourceHasAudio,
        subscribeAnimation: job.subscribeAnimation ?? null,
        animationDir: job.animationDir ?? null,
        animationOverlayX: job.animationOverlayX ?? 0,
        animationOverlayY: job.animationOverlayY ?? 0,
        cfrQuality: job.cfrQuality ?? 'balanced',
      },
      encoder,
      outputPath,
      workDir,
      hooks,
      warning,
    )
    return cfrResult
  }

  if (
    job.mediaKind === 'video' &&
    job.mode === 'loop' &&
    job.loopType === 'hard' &&
    shouldReuseFilteredVideoCycle(job.sourceDuration, job.duration)
  ) {
    const cyclePath = path.join(workDir, 'filtered-cycle.mp4')
    try {
      hooks.onStatus('rendering', 'Encoding loop cycle')
      await encodeFiltered(job, encoder, cyclePath, workDir, hooks, {
        durationSec: job.sourceDuration,
        videoOnly: true,
        skipFaststart: true,
      })
      await encodeLoopCopy(cyclePath, outputPath, job, hooks, false)
      try {
        const verified = await verifyReady(outputPath, job, expectAudio)
        return { ...verified, warning }
      } catch (error) {
        if (hooks.cancelled() || error instanceof RenderCancelled) throw error
        warning = joinWarning(warning, 'The filtered loop could not be copied. It was re-encoded for the full duration.')
        await rm(outputPath, { force: true }).catch(() => undefined)
        await encodeFromCycle(job, encoder, cyclePath, outputPath, hooks)
        const verified = await verifyReady(outputPath, job, expectAudio)
        return { ...verified, warning }
      }
    } catch (error) {
      if (hooks.cancelled() || error instanceof RenderCancelled) throw error
      if (error instanceof EncoderRejected) throw error
      warning = joinWarning(warning, 'Filtered loop cycle was not possible. Encoded the full duration.')
      await rm(outputPath, { force: true }).catch(() => undefined)
    }
  }

  await encodeFiltered(job, encoder, outputPath, workDir, hooks)
  if (hooks.cancelled()) throw new RenderCancelled()
  hooks.onStatus('verifying', 'Validating output')
  const verified = await verifyVideoOutput(outputPath, job.width, job.height, job.duration, expectAudio)
  return { ...verified, warning }
}

async function encodeCopy(job: NormalizedJob, outputPath: string, hooks: ScreensaverRenderHooks): Promise<void> {
  hooks.onStatus('rendering', 'Encoding')
  const args = ['-y', '-hide_banner', '-progress', 'pipe:1', '-nostats', '-stream_loop', '-1', '-i', job.mediaPath]
  await attachAudio(args, job, true)
  args.push('-c:v', 'copy', '-t', n(job.duration + 0.05), '-movflags', '+faststart', outputPath)
  await spawnFfmpeg(args, job.duration, hooks)
}

async function encodeLoopCopy(
  cyclePath: string,
  outputPath: string,
  job: NormalizedJob,
  hooks: ScreensaverRenderHooks,
  _cycleHasAudio: boolean,
): Promise<void> {
  hooks.onStatus('rendering', 'Encoding')
  const args = ['-y', '-hide_banner', '-progress', 'pipe:1', '-nostats', '-stream_loop', '-1', '-i', cyclePath]
  await attachAudio(args, job, false)
  args.push('-c:v', 'copy', '-t', n(job.duration + 0.05), '-movflags', '+faststart', outputPath)
  await spawnFfmpeg(args, job.duration, hooks)
}

async function encodeFromCycle(
  job: NormalizedJob,
  encoder: ChosenEncoder,
  cyclePath: string,
  outputPath: string,
  hooks: ScreensaverRenderHooks,
): Promise<void> {
  hooks.onStatus('rendering', 'Encoding')
  const args = ['-y', '-hide_banner', '-progress', 'pipe:1', '-nostats', '-stream_loop', '-1', '-i', cyclePath]
  await attachAudio(args, job, false)
  args.push(...encoder.args, '-r', String(job.fps), '-t', n(job.duration + 0.05), '-movflags', '+faststart', outputPath)
  await spawnFfmpeg(args, job.duration, hooks)
}

async function encodeSmoothCycle(
  job: NormalizedJob,
  encoder: ChosenEncoder,
  cyclePath: string,
  fade: number,
  hooks: ScreensaverRenderHooks,
): Promise<void> {
  hooks.onStatus('rendering', 'Encoding')
  const offset = Math.max(0, job.sourceDuration - fade)
  const lines = [
    `[0:v]split=2[v1][v2]`,
    `[v1]trim=0:${n(offset)},setpts=PTS-STARTPTS[va]`,
    `[v2]trim=0:${n(fade)},setpts=PTS-STARTPTS[vb]`,
    `[va][vb]xfade=transition=fade:duration=${n(fade)}:offset=${n(Math.max(0, offset - fade))}[vx]`,
  ]
  if (job.composition && job.sourceWidth > 0 && job.sourceHeight > 0) {
    lines.push(
      ...compositionFilterLines({
        composition: job.composition,
        inputLabel: 'vx',
        outputLabel: 'vout',
        sourceWidth: job.sourceWidth,
        sourceHeight: job.sourceHeight,
        width: job.width,
        height: job.height,
        fps: job.fps,
        duration: job.sourceDuration,
        maskIndex: null,
        frameIndex: null,
      }),
    )
  } else {
    lines.push(`[vx]${legacyScaleFilter(job.width, job.height, job.fit, job.backgroundColor)},fps=${job.fps},trim=0:${n(job.sourceDuration)},setpts=PTS-STARTPTS[vout]`)
  }
  const filterPath = path.join(jobsDir, job.id, 'cycle.txt')
  await mkdir(path.dirname(filterPath), { recursive: true })
  await writeFile(filterPath, lines.join(';\n'))
  const args = [
    '-y',
    '-hide_banner',
    '-progress',
    'pipe:1',
    '-nostats',
    '-i',
    job.mediaPath,
    '-filter_complex_script',
    filterPath,
    '-map',
    '[vout]',
    '-an',
    ...encoder.args,
    '-r',
    String(job.fps),
    '-t',
    n(job.sourceDuration),
    '-movflags',
    '+faststart',
    cyclePath,
  ]
  await spawnFfmpeg(args, job.sourceDuration, hooks)
}

async function encodeFiltered(
  job: NormalizedJob,
  encoder: ChosenEncoder,
  outputPath: string,
  workDir: string,
  hooks: ScreensaverRenderHooks,
  options?: { durationSec?: number; videoOnly?: boolean; skipFaststart?: boolean },
): Promise<void> {
  if (!options?.videoOnly) hooks.onStatus('rendering', 'Encoding')
  const lines: string[] = []
  const args = ['-y', '-hide_banner', '-progress', 'pipe:1', '-nostats']
  const span = options?.durationSec ?? job.duration
  const limit = options?.videoOnly ? span : span + 0.05
  const precomposed = Boolean(job.compositionPath) && (job.mediaKind === 'image' || job.mode === 'static')
  if (precomposed && job.compositionPath) {
    args.push('-loop', '1', '-framerate', String(job.fps), '-i', job.compositionPath)
  } else if (job.mediaKind === 'image' || job.mode === 'static') {
    args.push('-loop', '1', '-framerate', '1', '-i', job.mediaPath)
    lines.push(`[0:v]${legacyScaleFilter(job.width, job.height, job.fit, job.backgroundColor)},fps=${job.fps},trim=0:${n(span)},setpts=PTS-STARTPTS[vout]`)
  } else if (job.composition && job.sourceWidth > 0) {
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
    lines.push(
      ...compositionFilterLines({
        composition: job.composition,
        inputLabel: '0:v',
        outputLabel: 'vout',
        sourceWidth: job.sourceWidth,
        sourceHeight: job.sourceHeight,
        width: job.width,
        height: job.height,
        fps: job.fps,
        duration: span,
        maskIndex,
        frameIndex,
      }),
    )
  } else {
    args.push('-stream_loop', '-1', '-i', job.mediaPath)
    lines.push(`[0:v]${legacyScaleFilter(job.width, job.height, job.fit, job.backgroundColor)},fps=${job.fps},trim=0:${n(span)},setpts=PTS-STARTPTS[vout]`)
  }

  const { aacEncodeArgs, buildScreensaverAudioFilter, canStreamCopyIntoMp4, planAndLog } = await import(
    './audioProcessing'
  )
  const videoOnly = options?.videoOnly === true
  const soundEffectLayers = videoOnly ? [] : resolveSoundEffectMixLayers(job)
  const hasSoundEffects = soundEffectLayers.length > 0
  const playlist = !videoOnly && playlistAudioRequested(job)
  const asset = playlist && job.audioAssetId ? (await import('./audioAssets')).getAudioAsset(job.audioAssetId) : undefined
  const probeCodec = asset?.codec ?? (job.audioMode === 'source' ? job.sourceAudioCodec : null)
  const plain =
    playlist &&
    !hasSoundEffects &&
    canStreamCopyIntoMp4({
      codec: probeCodec,
      volume: job.audioVolume,
      fadeIn: job.audioFadeIn,
      fadeOut: job.audioFadeOut,
    })
  let audioCopyMapped = false
  const musicIndex = args.filter((arg) => arg === '-i').length
  const playlistDuration = hasSoundEffects ? span : job.duration
  if (playlist && job.audioMode === 'upload' && job.musicPath) {
    if (job.loopAudio) args.push('-stream_loop', '-1')
    args.push('-i', job.musicPath)
    if (!plain) {
      lines.push(
        buildScreensaverAudioFilter({
          inputLabel: `${musicIndex}:a`,
          volume: job.audioVolume,
          fadeIn: job.audioFadeIn,
          fadeOut: job.audioFadeOut,
          duration: playlistDuration,
          sampleRate: hasSoundEffects ? SOUND_EFFECT_MIX_SAMPLE_RATE : (asset?.sampleRate ?? 48000),
          channels: asset?.channels ?? 2,
          forceResample: hasSoundEffects,
          forceStereo: hasSoundEffects || (asset?.channels ?? 2) !== 2,
        }),
      )
    } else {
      audioCopyMapped = true
    }
  } else if (playlist && job.audioMode === 'source') {
    if (!plain) {
      lines.push(
        buildScreensaverAudioFilter({
          inputLabel: '0:a',
          volume: job.audioVolume,
          fadeIn: job.audioFadeIn,
          fadeOut: job.audioFadeOut,
          duration: playlistDuration,
          sampleRate: SOUND_EFFECT_MIX_SAMPLE_RATE,
          forceResample: true,
          forceStereo: true,
        }),
      )
    } else {
      audioCopyMapped = true
    }
  }
  if (hasSoundEffects) {
    appendLoopedSoundEffects(args, lines, soundEffectLayers, span, SOUND_EFFECT_MIX_SAMPLE_RATE)
  }

  if (lines.length) {
    const filterPath = path.join(workDir, 'filter.txt')
    await writeFile(filterPath, lines.join(';\n'))
    args.push('-filter_complex_script', filterPath)
    args.push('-map', lines.some((line) => line.includes('[vout]')) ? '[vout]' : '0:v:0')
    if (lines.some((line) => line.includes('[aout]'))) args.push('-map', '[aout]')
  } else {
    args.push('-map', '0:v:0')
    if (audioCopyMapped && job.audioMode === 'upload') args.push('-map', `${musicIndex}:a:0`)
    if (audioCopyMapped && job.audioMode === 'source') args.push('-map', '0:a:0')
  }
  args.push(...encoder.args, '-r', String(job.fps), '-t', n(limit))
  if (videoOnly) args.push('-frames:v', String(Math.max(1, Math.round(span * job.fps))))
  if (!videoOnly && wantsAudio(job)) {
    const plan = planAndLog({
      sources: [
        {
          codec: probeCodec ?? null,
          bitrate: asset?.bitrate ?? 0,
          sampleRate: asset?.sampleRate ?? 48000,
          channels: asset?.channels ?? 2,
          duration: job.duration,
        },
      ],
      destination: plain ? 'mp4-copy' : 'mp4-aac',
      operations: {
        muxVolume: job.audioVolume,
        muxFadeIn: job.audioFadeIn,
        muxFadeOut: job.audioFadeOut,
      },
    })
    if (plan.strategy === 'STREAM_COPY' && plain) {
      args.push('-c:a', 'copy')
    } else {
      args.push(
        ...aacEncodeArgs({
          bitrateKbps: plan.targetBitrateKbps ?? 320,
          sampleRate: plan.expectedSampleRate,
          channels: Math.min(2, plan.expectedChannels) || 2,
        }),
      )
    }
  } else {
    args.push('-an')
  }
  if (!options?.skipFaststart) args.push('-movflags', '+faststart')
  args.push(outputPath)
  await spawnFfmpeg(args, span, hooks)
}

async function attachAudio(args: string[], job: NormalizedJob, videoHasAudio: boolean): Promise<void> {
  const soundEffectLayers = resolveSoundEffectMixLayers(job)
  const hasSoundEffects = soundEffectLayers.length > 0
  const playlist = playlistAudioRequested(job)
  if (!playlist && !hasSoundEffects) {
    args.push('-map', '0:v:0', '-an')
    return
  }
  const { aacEncodeArgs, buildScreensaverAudioFilter, canStreamCopyIntoMp4, planAndLog } = await import(
    './audioProcessing'
  )
  const asset = playlist && job.audioAssetId ? (await import('./audioAssets')).getAudioAsset(job.audioAssetId) : undefined
  const uploadCodec = asset?.codec ?? null
  const plainUpload =
    !hasSoundEffects &&
    canStreamCopyIntoMp4({
      codec: uploadCodec,
      volume: job.audioVolume,
      fadeIn: job.audioFadeIn,
      fadeOut: job.audioFadeOut,
    })
  const plainSource =
    !hasSoundEffects &&
    canStreamCopyIntoMp4({
      codec: job.sourceAudioCodec,
      volume: job.audioVolume,
      fadeIn: job.audioFadeIn,
      fadeOut: job.audioFadeOut,
    })
  if (playlist && job.audioMode === 'source' && videoHasAudio && plainSource) {
    args.push('-map', '0:v:0', '-map', '0:a:0', '-c:a', 'copy')
    return
  }
  if (playlist && job.audioMode === 'upload' && job.musicPath && plainUpload) {
    if (job.loopAudio) args.push('-stream_loop', '-1')
    args.push('-i', job.musicPath, '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'copy')
    return
  }
  let audioIndex = 0
  if (playlist && job.audioMode === 'upload' && job.musicPath) {
    if (job.loopAudio) args.push('-stream_loop', '-1')
    args.push('-i', job.musicPath)
    audioIndex = 1
  } else if (playlist && job.audioMode === 'source' && !videoHasAudio) {
    args.push('-stream_loop', '-1', '-i', job.mediaPath)
    audioIndex = 1
  }
  const plan = planAndLog({
    sources: [
      {
        codec: uploadCodec ?? job.sourceAudioCodec ?? null,
        bitrate: asset?.bitrate ?? 0,
        sampleRate: hasSoundEffects ? SOUND_EFFECT_MIX_SAMPLE_RATE : (asset?.sampleRate ?? 48000),
        channels: asset?.channels ?? 2,
        duration: job.duration,
      },
    ],
    destination: 'mp4-aac',
    operations: {
      muxVolume: job.audioVolume,
      muxFadeIn: job.audioFadeIn,
      muxFadeOut: job.audioFadeOut,
    },
  })
  const lines: string[] = []
  if (playlist) {
    lines.push(
      buildScreensaverAudioFilter({
        inputLabel: `${audioIndex}:a`,
        volume: job.audioVolume,
        fadeIn: job.audioFadeIn,
        fadeOut: job.audioFadeOut,
        duration: job.duration,
        sampleRate: hasSoundEffects ? SOUND_EFFECT_MIX_SAMPLE_RATE : plan.expectedSampleRate,
        channels: Math.min(2, plan.expectedChannels) || 2,
        forceResample: true,
        forceStereo: true,
      }),
    )
  }
  if (hasSoundEffects) {
    appendLoopedSoundEffects(args, lines, soundEffectLayers, job.duration, SOUND_EFFECT_MIX_SAMPLE_RATE)
  }
  const filterPath = path.join(jobsDir, job.id, 'audio.txt')
  await mkdir(path.dirname(filterPath), { recursive: true })
  await writeFile(filterPath, lines.join(';\n'))
  args.push(
    '-filter_complex_script',
    filterPath,
    '-map',
    '0:v:0',
    '-map',
    '[aout]',
    ...aacEncodeArgs({
      bitrateKbps: plan.targetBitrateKbps ?? 320,
      sampleRate: hasSoundEffects ? SOUND_EFFECT_MIX_SAMPLE_RATE : plan.expectedSampleRate,
      channels: Math.min(2, plan.expectedChannels) || 2,
    }),
  )
}

async function verifyReady(
  outputPath: string,
  job: NormalizedJob,
  expectAudio: boolean,
): Promise<{ outputPath: string; bytes: number; duration: number }> {
  const details = await probeSourceDetails(outputPath)
  if (details.startTime < -0.2) throw new Error('The looped file had broken timestamps.')
  return verifyVideoOutput(outputPath, job.width, job.height, job.duration, expectAudio)
}

function wantsAudio(job: NormalizedJob): boolean {
  return screensaverExportExpectsAudio(job)
}

type NormalizedJob = ScreensaverRenderRequest & { id: string; profile: ScreensaverProfile; encoder: EncoderChoice } & GraphJob

function normalize(raw: ScreensaverRenderRequest & { id: string }): NormalizedJob {
  return {
    ...raw,
    profile: raw.profile ?? 'balanced',
    encoder: raw.encoder ?? 'cpu',
    renderingMode: raw.renderingMode ?? 'fast-vfr',
    cfrQuality: raw.cfrQuality ?? 'balanced',
    composition: raw.composition ?? null,
    compositionPath: raw.compositionPath ?? null,
    framePath: raw.framePath ?? null,
    maskPath: raw.maskPath ?? null,
    sourceWidth: raw.sourceWidth ?? 0,
    sourceHeight: raw.sourceHeight ?? 0,
    sourceCodec: raw.sourceCodec ?? null,
    sourcePixFmt: raw.sourcePixFmt ?? null,
    sourceAudioCodec: raw.sourceAudioCodec ?? null,
    subscribeAnimation: raw.subscribeAnimation ?? null,
    animationDir: raw.animationDir ?? null,
    animationOverlayX: raw.animationOverlayX ?? 0,
    animationOverlayY: raw.animationOverlayY ?? 0,
    animationCacheKey: raw.animationCacheKey ?? null,
  }
}

function joinWarning(current: string | null, next: string): string {
  return current ? `${current} ${next}` : next
}

function canHybridSubscribe(job: NormalizedJob): boolean {
  if (!job.subscribeAnimation?.enabled || !job.animationDir) return false
  if (job.mediaKind === 'image' || job.mode === 'static') return Boolean(job.compositionPath)
  return job.mediaKind === 'video' && job.mode === 'loop'
}

function hybridJobFromNormalized(job: NormalizedJob): HybridJob {
  return {
    id: job.id,
    width: job.width,
    height: job.height,
    fps: job.fps,
    duration: job.duration,
    compositionPath: job.compositionPath,
    musicPath: job.musicPath,
    audioAssetId: job.audioAssetId,
    mediaPath: job.mediaPath,
    mediaKind: job.mediaKind,
    mode: job.mode,
    fit: job.fit,
    backgroundColor: job.backgroundColor,
    composition: job.composition,
    framePath: job.framePath,
    maskPath: job.maskPath,
    sourceWidth: job.sourceWidth,
    sourceHeight: job.sourceHeight,
    audioMode: job.audioMode,
    audioVolume: job.audioVolume,
    audioFadeIn: job.audioFadeIn,
    audioFadeOut: job.audioFadeOut,
    loopAudio: job.loopAudio,
    soundEffects: job.soundEffects,
    sourceHasAudio: job.sourceHasAudio,
    subscribeAnimation: job.subscribeAnimation!,
    animationDir: job.animationDir!,
    animationOverlayX: job.animationOverlayX ?? 0,
    animationOverlayY: job.animationOverlayY ?? 0,
    sourceDuration: job.sourceDuration,
  }
}
