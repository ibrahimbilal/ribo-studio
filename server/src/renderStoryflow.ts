import { mkdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { storyflowAudioMixSegments } from '../../shared/storyflowAudioMix'
import { resolveStoryflowEncodeSettings, type StoryflowExportQuality } from '../../shared/storyflowExport'
import { storyflowTotalDurationSec } from '../../shared/storyflowTimeline'
import type { StoryflowDocument } from '../../shared/storyflowProject'
import { parseStoryflowDocument } from '../../shared/storyflowProject'
import { selectEncoder, type EncoderId } from './encoders'
import { ffmpegGlobalThreads, x264Params, x264Threads } from './ffmpegThreading'
import { RenderCancelled, n, spawnFfmpeg, verifyVideoOutput, type FfmpegStats } from './ffmpegUtil'
import { jobsDir, outputsDir } from './storage'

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

  const encoder = await selectEncoder({
    choice: 'auto',
    width: job.width,
    height: job.height,
  })
  hooks.onEncode?.({ encoder: encoder.label, hardware: encoder.hardware, encoderId: encoder.id })

  const audioSegments = storyflowAudioMixSegments(job.document, {
    assetPathById: job.audioPaths,
    assetDurationById: job.audioDurations,
  })

  const videoPattern = path.join(job.framesDir, 'frame_%06d.jpg')
  const silentVideo = path.join(workDir, 'silent.mp4')
  const threads = x264Threads()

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
    '-c:v',
    'libx264',
    '-preset',
    encode.preset,
    '-crf',
    String(encode.crf),
    '-profile:v',
    encode.profile,
    '-threads',
    String(threads),
    '-x264-params',
    x264Params(threads),
    '-pix_fmt',
    encode.pixelFormat,
    '-movflags',
    '+faststart',
    silentVideo,
  ]

  hooks.onStatus('rendering', 'Encoding video frames.')
  hooks.onProgress(0.1, 'Encoding video')

  await spawnFfmpeg(videoArgs, duration, hooks)

  if (hooks.cancelled()) throw new RenderCancelled()

  if (audioSegments.length > 0) {
    hooks.onProgress(0.7, 'Mixing audio')
    const filterParts: string[] = []
    const inputs = ['-i', silentVideo]
    const mixLabels: string[] = []
    let inputIndex = 1
    for (const segment of audioSegments) {
      inputs.push('-i', segment.path)
      const label = `a${inputIndex}`
      const fadeIn = segment.fadeInSec > 0 ? `,afade=t=in:st=0:d=${segment.fadeInSec}` : ''
      const fadeOut =
        segment.fadeOutSec > 0
          ? `,afade=t=out:st=${Math.max(0, segment.durationSec - segment.fadeOutSec)}:d=${segment.fadeOutSec}`
          : ''
      filterParts.push(
        `[${inputIndex}:a]atrim=0:${segment.durationSec},asetpts=PTS-STARTPTS,volume=${segment.volume}${fadeIn}${fadeOut}[${label}]`,
      )
      filterParts.push(
        `[${label}]adelay=${Math.round(segment.startSec * 1000)}|${Math.round(segment.startSec * 1000)}[${label}d]`,
      )
      mixLabels.push(`[${label}d]`)
      inputIndex += 1
    }
    const filter =
      mixLabels.length === 1
        ? `${filterParts.join(';')};${mixLabels[0]}apad[aout]`
        : `${filterParts.join(';')};${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=longest:dropout_transition=0[aout]`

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
    warning: null,
  }
}