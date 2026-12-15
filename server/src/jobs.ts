import { rm } from 'node:fs/promises'
import path from 'node:path'
import { collectSoundEffectAssetIds, normalizeScreensaverSoundEffects } from '../../shared/screensaverSoundEffects'
import { releaseAudioAssets, retainAudioAssets } from './audioAssets'
import { soundEffectsFromJob } from './screensaverSoundEffectMix'
import { releaseSubscribeAnimationCache, retainSubscribeAnimationCache } from './subscribeAnimationCache'
import { releaseClips, retainClips, jobsDir, outputsDir } from './storage'
import { renderProject, type RenderRequest } from './render'
import { renderScreensaver, type ScreensaverRenderRequest } from './renderScreensaver'
import { renderAudioLooper, type AudioLooperRenderRequest } from './renderAudioLooper'
import { renderImageMotion, type ImageMotionRenderRequest } from './renderImageMotion'
import { renderStoryflow, type StoryflowRenderRequest } from './renderStoryflow'

export type JobKind = 'ranking' | 'screensaver' | 'audio-looper' | 'image-motion' | 'storyflow'
export type JobStatus = 'queued' | 'preparing' | 'rendering' | 'verifying' | 'done' | 'error' | 'cancelled'

export interface JobView {
  id: string
  kind: JobKind
  status: JobStatus
  progress: number
  message: string
  error: string | null
  warning: string | null
  outputBytes: number | null
  outputDuration: number | null
  /** Probed from the finished audio file (Audio Looper). */
  outputChannels: number | null
  outputSampleRate: number | null
  outputBitrate: number | null
  outputCodec: string | null
  outputChannelLayout: string | null
  processingStrategy: string | null
  processingLabel: string | null
  lossyEncodeCount: number | null
  queuePosition: number
  downloadName: string
  outputExt: string
  encoder: string | null
  hardware: boolean | null
  encodeFps: number | null
  encodeSpeed: number | null
  elapsedSec: number | null
  etaSec: number | null
  stage: string | null
}

interface JobBase {
  id: string
  status: JobStatus
  progress: number
  message: string
  error: string | null
  warning: string | null
  outputBytes: number | null
  outputDuration: number | null
  outputChannels: number | null
  outputSampleRate: number | null
  outputBitrate: number | null
  outputCodec: string | null
  outputChannelLayout: string | null
  processingStrategy: string | null
  processingLabel: string | null
  lossyEncodeCount: number | null
  outputPath: string | null
  outputExt: string
  downloadName: string
  cancelRequested: boolean
  kill: (() => void) | null
  createdAt: number
  encoderLabel: string | null
  hardware: boolean | null
  encodeFps: number | null
  encodeSpeed: number | null
  elapsedSec: number | null
  etaSec: number | null
  stage: string | null
  encodeStarted: number | null
}

interface RankingJob extends JobBase, RenderRequest {
  kind: 'ranking'
}

interface ScreensaverJob extends JobBase, ScreensaverRenderRequest {
  kind: 'screensaver'
  mediaId: string
}

interface AudioLooperJob extends JobBase, AudioLooperRenderRequest {
  kind: 'audio-looper'
}

interface ImageMotionJob extends JobBase, ImageMotionRenderRequest {
  kind: 'image-motion'
  mediaIds: string[]
}

interface StoryflowJob extends JobBase, StoryflowRenderRequest {
  kind: 'storyflow'
}

type Job = RankingJob | ScreensaverJob | AudioLooperJob | ImageMotionJob | StoryflowJob

const jobs = new Map<string, Job>()
const queue: string[] = []
let pumping = false
let activeId: string | null = null

export function renderQueueBusy(): boolean {
  return activeId != null || queue.length > 0
}

export function createJob(id: string, input: RenderRequest & { downloadName: string }): JobView {
  const job: RankingJob = {
    kind: 'ranking',
    ...input,
    id,
    status: 'queued',
    progress: 0,
    message: 'Waiting to render.',
    error: null,
    warning: null,
    outputBytes: null,
    outputDuration: null,
    ...emptyOutputAudio(),
    outputPath: null,
    outputExt: '.mp4',
    downloadName: input.downloadName,
    cancelRequested: false,
    kill: null,
    createdAt: Date.now(),
    ...emptyDiagnostics(),
  }
  jobs.set(id, job)
  retainClips(input.clips.map((clip) => clip.id))
  queue.push(id)
  void pump()
  return view(job)
}

export function createScreensaverJob(
  id: string,
  input: ScreensaverRenderRequest & { downloadName: string; mediaId: string },
): JobView {
  const job: ScreensaverJob = {
    kind: 'screensaver',
    ...input,
    id,
    status: 'queued',
    progress: 0,
    message: 'Waiting to render.',
    error: null,
    warning: null,
    outputBytes: null,
    outputDuration: null,
    ...emptyOutputAudio(),
    outputPath: null,
    outputExt: '.mp4',
    downloadName: input.downloadName,
    cancelRequested: false,
    kill: null,
    createdAt: Date.now(),
    ...emptyDiagnostics(),
  }
  jobs.set(id, job)
  retainClips([input.mediaId])
  const sfxIds = collectSoundEffectAssetIds(
    input.soundEffects
      ? normalizeScreensaverSoundEffects(input.soundEffects)
      : soundEffectsFromJob(input),
  )
  const retainedAudio = [...new Set([input.audioAssetId, ...sfxIds].filter((id): id is string => Boolean(id)))]
  if (retainedAudio.length) retainAudioAssets(retainedAudio)
  if (input.animationCacheKey) retainSubscribeAnimationCache([input.animationCacheKey])
  queue.push(id)
  void pump()
  return view(job)
}

export function createImageMotionJob(
  id: string,
  input: ImageMotionRenderRequest & { downloadName: string; mediaIds: string[] },
): JobView {
  const { mediaIds, downloadName, ...render } = input
  const job: ImageMotionJob = {
    kind: 'image-motion',
    ...render,
    mediaIds,
    id,
    status: 'queued',
    progress: 0,
    message: 'Waiting to render.',
    error: null,
    warning: null,
    outputBytes: null,
    outputDuration: null,
    ...emptyOutputAudio(),
    outputPath: null,
    outputExt: '.mp4',
    downloadName,
    cancelRequested: false,
    kill: null,
    createdAt: Date.now(),
    ...emptyDiagnostics(),
  }
  jobs.set(id, job)
  retainClips(mediaIds)
  queue.push(id)
  void pump()
  return view(job)
}

export function createStoryflowJob(
  id: string,
  input: StoryflowRenderRequest & { downloadName: string },
): JobView {
  const { downloadName, ...render } = input
  const job: StoryflowJob = {
    kind: 'storyflow',
    ...render,
    id,
    status: 'queued',
    progress: 0,
    message: 'Waiting to render.',
    error: null,
    warning: null,
    outputBytes: null,
    outputDuration: null,
    ...emptyOutputAudio(),
    outputPath: null,
    outputExt: '.mp4',
    downloadName,
    cancelRequested: false,
    kill: null,
    createdAt: Date.now(),
    ...emptyDiagnostics(),
  }
  jobs.set(id, job)
  queue.push(id)
  void pump()
  return view(job)
}

export function createAudioLooperJob(
  id: string,
  input: AudioLooperRenderRequest & { downloadName: string; outputExt: string },
): JobView {
  const job: AudioLooperJob = {
    kind: 'audio-looper',
    ...input,
    id,
    status: 'queued',
    progress: 0,
    message: 'Waiting to render.',
    error: null,
    warning: null,
    outputBytes: null,
    outputDuration: null,
    ...emptyOutputAudio(),
    outputPath: null,
    outputExt: input.outputExt,
    downloadName: input.downloadName,
    cancelRequested: false,
    kill: null,
    createdAt: Date.now(),
    ...emptyDiagnostics(),
  }
  jobs.set(id, job)
  queue.push(id)
  void pump()
  return view(job)
}

export function getJob(id: string): JobView | null {
  const job = jobs.get(id)
  return job ? view(job) : null
}

export function listRecoverableJobs(): JobView[] {
  const out: JobView[] = []
  for (const job of jobs.values()) {
    if (job.status === 'error' || job.status === 'cancelled') continue
    out.push(view(job))
  }
  return out
}

export function jobOutput(id: string): { path: string; name: string } | null {
  const job = jobs.get(id)
  if (!job || job.status !== 'done' || !job.outputPath) return null
  const ext = job.outputExt.startsWith('.') ? job.outputExt : `.${job.outputExt}`
  return { path: job.outputPath, name: `${job.downloadName}${ext}` }
}

const ACTIVE_STATUSES = new Set<JobStatus>(['queued', 'preparing', 'rendering', 'verifying'])

export function outputPathsInUse(): Set<string> {
  const keep = new Set<string>()
  for (const job of jobs.values()) {
    if (!job.outputPath || !ACTIVE_STATUSES.has(job.status)) continue
    keep.add(job.outputPath)
  }
  return keep
}

export function jobIdsInUse(): Set<string> {
  const keep = new Set<string>()
  for (const job of jobs.values()) {
    if (ACTIVE_STATUSES.has(job.status)) keep.add(job.id)
  }
  return keep
}

export async function dropJobOutput(jobId: string): Promise<void> {
  const job = jobs.get(jobId)
  const file = job?.outputPath ?? outputFile(jobId, job?.outputExt)
  await rm(file, { force: true }).catch(() => undefined)
  if (job) {
    job.outputPath = null
    job.outputBytes = null
    job.outputDuration = null
    Object.assign(job, emptyOutputAudio())
  }
}

export function cancelJob(id: string): JobView | null {
  const job = jobs.get(id)
  if (!job) return null
  if (job.status === 'done' || job.status === 'error' || job.status === 'cancelled') return view(job)
  job.cancelRequested = true
  job.status = 'cancelled'
  job.message = 'Cancelling.'
  job.kill?.()
  return view(job)
}

async function pump(): Promise<void> {
  if (pumping) return
  pumping = true
  try {
    while (queue.length > 0) {
      const id = queue.shift()
      if (!id) break
      const job = jobs.get(id)
      if (!job || job.status === 'cancelled') {
        if (job) await finish(job)
        continue
      }
      activeId = id
      try {
        const hooks = {
          cancelled: () => job.cancelRequested || job.status === 'cancelled',
          onProgress: (progress: number, message?: string) => {
            if (job.cancelRequested) return
            job.progress = progress
            if (message) {
              job.message = message
              // Keep Export status Stage in sync during long preparing/render work.
              if (job.status === 'preparing' || job.status === 'rendering') {
                job.stage = message
              }
            }
            noteTiming(job)
          },
          onStats: (stats: { fps: number | null; speed: number | null }) => {
            if (job.cancelRequested) return
            job.encodeFps = stats.fps
            job.encodeSpeed = stats.speed
            noteTiming(job)
          },
          onEncode: (info: { encoder: string; hardware: boolean }) => {
            job.encoderLabel = info.encoder
            job.hardware = info.hardware
          },
          onStatus: (status: JobStatus, message: string) => {
            if (job.cancelRequested && status !== 'cancelled') return
            job.status = status
            job.message = message
            job.stage = stageLabel(status, message)
            // Elapsed starts when status leaves queued (preparing/rendering), not while waiting.
            if ((status === 'preparing' || status === 'rendering') && job.encodeStarted == null) {
              job.encodeStarted = Date.now()
            }
            noteTiming(job)
          },
          registerKill: (kill: () => void) => {
            job.kill = kill
            if (job.cancelRequested) kill()
          },
        }
        const result =
          job.kind === 'ranking'
            ? await renderProject(job, hooks)
            : job.kind === 'screensaver'
              ? await renderScreensaver(job, hooks)
              : job.kind === 'image-motion'
                ? await renderImageMotion(job, hooks)
                : job.kind === 'storyflow'
                  ? await renderStoryflow(job, hooks)
                  : await renderAudioLooper(job, hooks)
        if (job.cancelRequested) {
          job.status = 'cancelled'
          job.message = 'Render cancelled.'
        } else {
          job.status = 'done'
          job.progress = 1
          job.stage = 'Completed'
          job.etaSec = 0
          job.message = 'Export verified.'
          job.warning = result.warning
          job.outputPath = result.outputPath
          job.outputBytes = result.bytes
          job.outputDuration = result.duration
          if (job.kind === 'audio-looper') {
            const audio = result as {
              channels?: number
              sampleRate?: number
              bitrate?: number
              codec?: string | null
              channelLayout?: string | null
              processingStrategy?: string
              processingLabel?: string
              lossyEncodeCount?: number
            }
            job.outputChannels = audio.channels ?? null
            job.outputSampleRate = audio.sampleRate ?? null
            job.outputBitrate = audio.bitrate ?? null
            job.outputCodec = audio.codec ?? null
            job.outputChannelLayout = audio.channelLayout ?? null
            job.processingStrategy = audio.processingStrategy ?? null
            job.processingLabel = audio.processingLabel ?? null
            job.lossyEncodeCount = audio.lossyEncodeCount ?? null
          }
          if (job.kind === 'screensaver') {
            const audio = result as {
              processingStrategy?: string
              processingLabel?: string
              lossyEncodeCount?: number
            }
            if (audio.processingStrategy) job.processingStrategy = audio.processingStrategy
            if (audio.processingLabel) job.processingLabel = audio.processingLabel
            if (audio.lossyEncodeCount != null) job.lossyEncodeCount = audio.lossyEncodeCount
          }
        }
      } catch (error) {
        if (job.cancelRequested || (error instanceof Error && error.name === 'RenderCancelled')) {
          job.status = 'cancelled'
          job.message = 'Render cancelled.'
          job.error = null
        } else {
          job.status = 'error'
          job.progress = 0
          job.error = error instanceof Error ? error.message : 'Rendering failed.'
          job.message = job.error
        }
      } finally {
        activeId = null
        job.kill = null
        await finish(job)
      }
    }
  } finally {
    pumping = false
  }
}

async function finish(job: Job): Promise<void> {
  if (job.kind === 'ranking') {
    releaseClips(job.clips.map((clip) => clip.id))
  } else if (job.kind === 'screensaver') {
    releaseClips([job.mediaId])
    const sfxIds = collectSoundEffectAssetIds(
      job.soundEffects ? normalizeScreensaverSoundEffects(job.soundEffects) : soundEffectsFromJob(job),
    )
    const releasedAudio = [...new Set([job.audioAssetId, ...sfxIds].filter((id): id is string => Boolean(id)))]
    if (releasedAudio.length) releaseAudioAssets(releasedAudio)
    if (job.animationCacheKey) releaseSubscribeAnimationCache([job.animationCacheKey])
  } else if (job.kind === 'image-motion') {
    releaseClips(job.mediaIds)
  }
  const dir = path.join(jobsDir, job.id)
  await rm(dir, { recursive: true, force: true })
  if (job.status !== 'done' && job.outputPath) {
    await rm(job.outputPath, { force: true })
    job.outputPath = null
  }
}

function view(job: Job): JobView {
  let queuePosition = 0
  if (job.status === 'queued') {
    const index = queue.indexOf(job.id)
    queuePosition = index === -1 ? 1 : index + 1
    if (activeId) queuePosition += 0
  }
  return {
    id: job.id,
    kind: job.kind,
    status: job.status,
    progress: job.progress,
    message: job.message,
    error: job.error,
    warning: job.warning,
    outputBytes: job.outputBytes,
    outputDuration: job.outputDuration,
    outputChannels: job.outputChannels,
    outputSampleRate: job.outputSampleRate,
    outputBitrate: job.outputBitrate,
    outputCodec: job.outputCodec,
    outputChannelLayout: job.outputChannelLayout,
    processingStrategy: job.processingStrategy,
    processingLabel: job.processingLabel,
    lossyEncodeCount: job.lossyEncodeCount,
    queuePosition,
    downloadName: job.downloadName,
    outputExt: job.outputExt,
    encoder: job.encoderLabel,
    hardware: job.hardware,
    encodeFps: job.encodeFps,
    encodeSpeed: job.encodeSpeed,
    elapsedSec: job.status === 'queued' ? null : job.elapsedSec,
    etaSec: job.status === 'queued' ? null : job.etaSec,
    stage: job.stage,
  }
}

function emptyDiagnostics(): Pick<JobBase, 'encoderLabel' | 'hardware' | 'encodeFps' | 'encodeSpeed' | 'elapsedSec' | 'etaSec' | 'stage' | 'encodeStarted'> {
  return {
    encoderLabel: null,
    hardware: null,
    encodeFps: null,
    encodeSpeed: null,
    elapsedSec: null,
    etaSec: null,
    stage: null,
    encodeStarted: null,
  }
}

function emptyOutputAudio(): Pick<
  JobBase,
  | 'outputChannels'
  | 'outputSampleRate'
  | 'outputBitrate'
  | 'outputCodec'
  | 'outputChannelLayout'
  | 'processingStrategy'
  | 'processingLabel'
  | 'lossyEncodeCount'
> {
  return {
    outputChannels: null,
    outputSampleRate: null,
    outputBitrate: null,
    outputCodec: null,
    outputChannelLayout: null,
    processingStrategy: null,
    processingLabel: null,
    lossyEncodeCount: null,
  }
}

function noteTiming(job: Job): void {
  if (job.encodeStarted == null) return
  const elapsed = (Date.now() - job.encodeStarted) / 1000
  job.elapsedSec = Math.round(elapsed * 10) / 10
  if (job.progress > 0.02 && elapsed > 2) {
    job.etaSec = Math.round((elapsed * (1 - job.progress)) / job.progress)
  } else {
    job.etaSec = null
  }
}

function stageLabel(status: JobStatus, message: string): string {
  const detail = typeof message === 'string' ? message.trim() : ''
  if (status === 'preparing') return detail || 'Preparing media'
  if (status === 'rendering') return detail || 'Encoding'
  if (status === 'verifying') return detail || 'Validating output'
  if (status === 'done') return 'Completed'
  return detail || message
}

export function outputFile(id: string, ext = '.mp4'): string {
  const suffix = ext.startsWith('.') ? ext : `.${ext}`
  return path.join(outputsDir, `${id}${suffix}`)
}
