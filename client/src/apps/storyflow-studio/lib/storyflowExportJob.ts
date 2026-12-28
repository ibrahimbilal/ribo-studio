import {
  storyflowExportFrameCount,
  storyflowExportFrameTimestampSec,
  type StoryflowExportRequest,
} from '@shared/storyflowExport'
import type { StoryflowDocument } from '@shared/storyflowProject'
import { audioAssetIdsInDocument } from '@shared/storyflowVoiceover'
import { pollJobUntilDone, type JobPollUpdate } from '../../../lib/jobPoll'
import { cancelJob } from '../../../lib/api'
import * as audioAssetStore from './audioAssetStore'
import type { StoredImageAsset } from '../../../lib/idb'
import {
  canvasToJpegBlob,
  preloadStoryflowCatalogElementMedia,
  preloadStoryflowExportMedia,
  renderStoryflowExportFrame,
  syncStoryflowExportVideosAtTime,
} from './renderStoryflowExportFrame'
import { preloadStoryflowCloudSprites } from './storyflowCloudPaint'
import {
  listStoryflowIconRasterLoadsFromDocument,
  preloadStoryflowIconRasters,
} from './storyflowIconRasterCache'

export type StoryflowExportUpdate = JobPollUpdate & { phase?: 'frames' | 'upload' | 'encode' }

interface StoryflowExportInput {
  doc: StoryflowDocument
  assetUrls: Record<string, string>
  projectAssets: StoredImageAsset[]
  settings: StoryflowExportRequest
  downloadName: string
  signal: AbortSignal
  onUpdate: (patch: StoryflowExportUpdate) => void
}

function audioUploadFilename(assetId: string, mime: string, name: string): string {
  const lower = name.toLowerCase()
  if (mime.includes('mpeg') || lower.endsWith('.mp3')) return `${assetId}.mp3`
  if (mime.includes('wav') || lower.endsWith('.wav')) return `${assetId}.wav`
  if (mime.includes('ogg') || lower.endsWith('.ogg')) return `${assetId}.ogg`
  if (mime.includes('mp4') || mime.includes('m4a') || lower.endsWith('.m4a')) return `${assetId}.m4a`
  return `${assetId}.webm`
}

async function readExportResponse(response: Response): Promise<{ id?: string; error?: string }> {
  const text = await response.text()
  if (!text.trim()) {
    throw new Error(
      response.ok
        ? 'StoryFlow export returned an empty response.'
        : `StoryFlow export failed (${response.status} ${response.statusText}).`,
    )
  }
  const trimmed = text.trimStart()
  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
    throw new Error(
      `StoryFlow export failed on the server (${response.status}). Restart the dev server and try again.`,
    )
  }
  let payload: { id?: string; error?: string }
  try {
    payload = JSON.parse(text) as { id?: string; error?: string }
  } catch {
    throw new Error(
      response.ok
        ? 'StoryFlow export returned an invalid response.'
        : trimmed.slice(0, 240) || `StoryFlow export failed (${response.status}).`,
    )
  }
  if (!response.ok) {
    throw new Error(payload.error ?? `StoryFlow export failed (${response.status}).`)
  }
  return payload
}

export async function submitStoryflowExport(input: StoryflowExportInput): Promise<string> {
  const { doc, settings } = input
  const frameCount = storyflowExportFrameCount(doc, settings.fps)
  if (frameCount <= 0) throw new Error('The project has no duration to export.')

  const canvas = document.createElement('canvas')
  canvas.width = settings.width
  canvas.height = settings.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser cannot render StoryFlow export frames.')

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  const media = await preloadStoryflowExportMedia(
    input.projectAssets.map((asset) => ({
      id: asset.id,
      mime: asset.mime,
      durationSec: asset.durationSec,
    })),
    input.assetUrls,
  )
  await preloadStoryflowIconRasters(listStoryflowIconRasterLoadsFromDocument(doc))
  await preloadStoryflowCloudSprites(doc)
  await preloadStoryflowCatalogElementMedia(doc, media)
  if (document.fonts?.ready) await document.fonts.ready

  const frames: Blob[] = []
  for (let index = 0; index < frameCount; index += 1) {
    if (input.signal.aborted) throw new DOMException('The export was cancelled.', 'AbortError')
    const timeSec = storyflowExportFrameTimestampSec(index, settings.fps)
    await syncStoryflowExportVideosAtTime(doc, timeSec, media)
    renderStoryflowExportFrame(ctx, doc, timeSec, settings.width, settings.height, media)
    frames.push(await canvasToJpegBlob(canvas, 0.92))
    input.onUpdate({
      phase: 'frames',
      progress: 0.05 + ((index + 1) / frameCount) * 0.45,
      message: `Rendering frame ${index + 1} of ${frameCount}.`,
      error: null,
      warning: null,
      downloadUrl: null,
    })
  }

  input.onUpdate({ phase: 'upload', progress: 0.52, message: 'Uploading frames and audio.' })
  const body = new FormData()
  body.append('project', JSON.stringify(doc))
  body.append('width', String(settings.width))
  body.append('height', String(settings.height))
  body.append('fps', String(settings.fps))
  body.append('quality', settings.quality)
  body.append('downloadName', input.downloadName)
  frames.forEach((blob, index) => {
    body.append('frames', blob, `frame_${String(index).padStart(6, '0')}.jpg`)
  })
  const audioIds = audioAssetIdsInDocument(doc)
  const durations: Record<string, number> = {}
  for (const id of audioIds) {
    const record = await audioAssetStore.getAudioAsset(id)
    if (!record) continue
    durations[id] = record.durationSec
    const url = await audioAssetStore.getAudioAssetObjectUrl(id)
    if (!url) continue
    const blob = await fetch(url).then((r) => r.blob())
    body.append('audio', blob, audioUploadFilename(id, record.mime, record.name))
  }
  body.append('audioDurations', JSON.stringify(durations))

  const response = await fetch('/api/storyflow/export', { method: 'POST', body, signal: input.signal })
  const payload = await readExportResponse(response)
  const jobId = payload.id
  if (!jobId) throw new Error('StoryFlow export did not return a job id.')

  let downloadUrl = ''
  await pollJobUntilDone(
    jobId,
    input.signal,
    (patch: JobPollUpdate) => {
      const progress = patch.progress ?? 0
      input.onUpdate({
        ...patch,
        phase: 'encode',
        progress: 0.55 + progress * 0.45,
      })
      if (patch.downloadUrl) downloadUrl = patch.downloadUrl
    },
    0.55,
  )
  return downloadUrl || `/api/jobs/${jobId}/download`
}

export async function cancelStoryflowExportJob(jobId: string | null): Promise<void> {
  if (!jobId) return
  await cancelJob(jobId)
}