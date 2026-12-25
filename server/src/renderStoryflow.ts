import { mkdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { storyflowAudioMixSegments } from '../../shared/storyflowAudioMix'
import { resolveStoryflowEncodeSettings, type StoryflowExportQuality } from '../../shared/storyflowExport'
import { storyflowTotalDurationSec } from '../../shared/storyflowTimeline'
import type { StoryflowDocument } from '../../shared/storyflowProject'
import { parseStoryflowDocument } from '../../shared/storyflowProject'
import { selectEncoder, type EncoderId } from './encoders'
import { ffmpegGlobalThreads } from './ffmpegThreading'
import { RenderCancelled, n, spawnFfmpeg, verifyVideoOutput, type FfmpegStats } from './ffmpegUtil'
import { jobsDir, outputsDir } from './storage'
import { storyflowAudioMixGraph } from './storyflowExportAudio'
import { storyflowEncodeTier, storyflowVideoEncodeArgs, type StoryflowChosenEncoder } from './storyflowExportVideo'

export interface StoryflowRenderRequest {
  document: StoryflowDocument
  width: number
  height: number
  fps: number
  quality: StoryflowExportQuality
  framesDir: string
  frameCount: number
  audioPaths: Record<string, string>
  audioDurations: Record<string, number>
}

export interface StoryflowRenderHooks {
  cancelled: () => boolean
  onProgress: (progress: number, message?: string) => void
  onStats?: (stats: FfmpegStats) => void
  onSpawn?: (pid: number) => void
  onEncode?: (info: { encoder: string; hardware: boolean; encoderId: EncoderId }) => void
  onStatus: (status: 'preparing' | 'rendering' | 'verifying' | 'cancelled', message: string) => void
  registerKill: (kill: () => void) => void
}

export function parseStoryflowRenderDocument(raw: unknown): StoryflowDocument | null {
  return parseStoryflowDocument(raw)
}

async function encodeSilentVideo(
  job: StoryflowRenderRequest & { id: string },
  encoder: StoryflowChosenEncoder,
  silentVideo: string,
  duration: number,
  hooks: StoryflowRenderHooks,
): Promise<void> {
  const encode = resolveStoryflowEncodeSettings(job.quality)
  const videoPattern = path.join(job.framesDir, 'frame_%06d.jpg')
  const globalThreads = ffmpegGlobalThreads()
  const videoArgs = [
    '-threads',
    String(globalThreads),
    '-y',
    '-framerate',
    n(job.fps),
    '-i',
    videoPattern,
    '-frames:v',
    n(job.frameCount),
    ...storyflowVideoEncodeArgs(encoder, encode),
    '-pix_fmt',
    encode.pixelFormat,
    '-movflags',
    '+faststart',
    silentVideo,
  ]
  await spawnFfmpeg(videoArgs, duration, hooks)
}

export async function renderStoryflow(
  job: StoryflowRenderRequest & { id: string; downloadName: string },
  hooks: StoryflowRenderHooks,
): Promise<{ outputPath: string; bytes: number; duration: number; warning: string | null }> {
  if (hooks.cancelled()) throw new RenderCancelled()
  hooks.onStatus('preparing', 'Preparing StoryFlow encode.')

  const duration = storyflowTotalDurationSec(job.document.scenes)
  const encode = resolveStoryflowEncodeSettings(job.quality)
  const outputPath = path.join(outputsDir, `${job.id}.mp4`)
  const workDir = path.join(jobsDir, job.id, 'storyflow-work')
  await mkdir(workDir, { recursive: true })

  let encoder = await selectEncoder({
    choice: 'auto',
    width: job.width,
    height: job.height,
    still: false,
    workload: 'motion_30fps',
    tier: storyflowEncodeTier(job.quality),
  })
  hooks.onEncode?.({ encoder: encoder.label, hardware: encoder.hardware, encoderId: encoder.id })

  const audioSegments = storyflowAudioMixSegments(job.document, {
    assetPathById: job.audioPaths,
    assetDurationById: job.audioDurations,
  })

  const silentVideo = path.join(workDir, 'silent.mp4')
  const globalThreads = ffmpegGlobalThreads()

  hooks.onStatus('rendering', 'Encoding video frames.')
  hooks.onProgress(0.1, 'Encoding video')

  let warning: string | null = null
  try {
    await encodeSilentVideo(job, encoder, silentVideo, duration, hooks)
  } catch (error) {
    if (encoder.id === 'libx264' || hooks.cancelled() || error instanceof RenderCancelled) throw error
    const detail = error instanceof Error ? error.message : 'The hardware encoder failed.'
    const failedLabel = encoder.label
    encoder = await selectEncoder({
      choice: 'cpu',
      width: job.width,
      height: job.height,
      still: false,
      workload: 'motion_30fps',
      tier: storyflowEncodeTier(job.quality),
    })
    hooks.onEncode?.({ encoder: encoder.label, hardware: false, encoderId: encoder.id })
    warning = `${failedLabel} failed (${detail}). Used CPU encoding instead.`
    await encodeSilentVideo(job, encoder, silentVideo, duration, hooks)
  }

  if (hooks.cancelled()) throw new RenderCancelled()

  if (audioSegments.length > 0) {
    hooks.onProgress(0.7, 'Mixing audio')
    const filter = storyflowAudioMixGraph(audioSegments, duration)
    const inputs = ['-i', silentVideo]
    audioSegments.forEach((segment) => {
      inputs.push('-i', segment.path)
    })

    await spawnFfmpeg(
      [
        '-threads',
        String(globalThreads),
        '-y',
        ...inputs,
        '-filter_complex',
        filter,
        '-map',
        '0:v:0',
        '-map',
        '[aout]',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        encode.audioBitrate,
        '-ar',
        '48000',
        '-shortest',
        outputPath,
      ],
      duration,
      hooks,
    )
  } else {
    const { copyFile } = await import('node:fs/promises')
    await copyFile(silentVideo, outputPath)
  }

  hooks.onStatus('verifying', 'Verifying output.')
  hooks.onProgress(0.95)
  const verified = await verifyVideoOutput(
    outputPath,
    job.width,
    job.height,
    duration,
    audioSegments.length > 0,
  )

  await rm(workDir, { recursive: true, force: true }).catch(() => {})

  hooks.onProgress(1)
  return {
    outputPath: verified.outputPath,
    bytes: verified.bytes,
    duration: verified.duration,
    warning,
  }
}
