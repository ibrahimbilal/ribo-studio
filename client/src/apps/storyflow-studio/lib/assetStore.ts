import { syncAssetRefs } from '@shared/storyflowAssets'
import {
  deleteImageAsset,
  findImageAssetByHash,
  getImageAsset,
  listImageAssetsForRef,
  saveImageAsset,
  type StoredImageAsset,
} from '../../../lib/idb'
import { STORYFLOW_MAX_IMAGE_BYTES, STORYFLOW_MAX_VIDEO_BYTES } from '@shared/storyflowProject'

const IMAGE_ALLOWED = new Set(['image/png', 'image/jpeg', 'image/svg+xml'])
const VIDEO_ALLOWED = new Set(['video/mp4', 'video/webm', 'video/quicktime'])

export function isVideoAsset(asset: Pick<StoredImageAsset, 'mime'>): boolean {
  return asset.mime.startsWith('video/')
}

export function isVideoUpload(file: Pick<File, 'type' | 'name'>): boolean {
  if (file.type.startsWith('video/')) return true
  return Boolean(videoMimeFromFilename(file.name))
}

function normalizeImageMime(declared: string, header: Uint8Array): string | null {
  const normalizedDeclared =
    declared === 'image/jpg' ? 'image/jpeg' : declared
  if (normalizedDeclared === 'image/svg+xml') return 'image/svg+xml'
  if (normalizedDeclared === 'image/png') return 'image/png'
  if (normalizedDeclared === 'image/jpeg') return 'image/jpeg'
  const pngSig = [137, 80, 78, 71, 13, 10, 26, 10]
  if (pngSig.every((byte, index) => header[index] === byte)) return 'image/png'
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return 'image/jpeg'
  const text = new TextDecoder().decode(header.slice(0, 256)).trimStart()
  if (text.startsWith('<svg') || text.includes('<svg')) return 'image/svg+xml'
  return null
}

async function sha256Hex(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function measureImage(blob: Blob, mime: string): Promise<{ width: number; height: number }> {
  if (mime === 'image/svg+xml') {
    const text = await blob.text()
    const widthMatch = /\bwidth=["'](\d+)/i.exec(text)
    const heightMatch = /\bheight=["'](\d+)/i.exec(text)
    const viewBox = /viewBox=["'][\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)/i.exec(text)
    const width = widthMatch ? Number(widthMatch[1]) : viewBox ? Number(viewBox[1]) : 512
    const height = heightMatch ? Number(heightMatch[1]) : viewBox ? Number(viewBox[2]) : 512
    return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) }
  }
  const bitmap = await createImageBitmap(blob)
  const size = { width: bitmap.width, height: bitmap.height }
  bitmap.close()
  return size
}

export async function storeImageBlob(blob: Blob, name: string, projectId: string): Promise<StoredImageAsset> {
  if (blob.size > STORYFLOW_MAX_IMAGE_BYTES) {
    throw new Error('Image is too large.')
  }
  const header = new Uint8Array(await blob.slice(0, 256).arrayBuffer())
  const mime = normalizeImageMime(blob.type, header)
  if (!mime || !IMAGE_ALLOWED.has(mime)) throw new Error('Use a PNG, JPEG, or SVG image.')
  const sha256 = await sha256Hex(blob)
  const existing = await findImageAssetByHash(sha256)
  if (existing) {
    const refs = existing.refs.includes(projectId) ? existing.refs : [...existing.refs, projectId]
    const next = { ...existing, refs }
    await saveImageAsset(next)
    return next
  }
  const { width, height } = await measureImage(blob, mime)
  const record: StoredImageAsset = {
    id: crypto.randomUUID(),
    name: name.trim() || 'image',
    mime,
    width,
    height,
    byteLength: blob.size,
    sha256,
    refs: [projectId],
    blob,
    createdAt: Date.now(),
  }
  await saveImageAsset(record)
  return record
}

function videoMimeFromFilename(name: string): string | null {
  const lower = name.toLowerCase()
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return 'video/mp4'
  if (lower.endsWith('.webm')) return 'video/webm'
  if (lower.endsWith('.mov')) return 'video/quicktime'
  return null
}

function normalizeVideoMime(declared: string, filename = ''): string | null {
  const normalized = declared === 'video/x-m4v' ? 'video/mp4' : declared
  if (VIDEO_ALLOWED.has(normalized)) return normalized
  if (normalized === 'video/mp4' || normalized.startsWith('video/mp4')) return 'video/mp4'
  if (!declared.trim() && filename) return videoMimeFromFilename(filename)
  return null
}

async function measureVideo(blob: Blob): Promise<{ width: number; height: number; durationSec: number }> {
  const url = URL.createObjectURL(blob)
  try {
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve()
      video.onerror = () => reject(new Error('Could not read video metadata.'))
      video.src = url
    })
    const width = video.videoWidth > 0 ? video.videoWidth : 1920
    const height = video.videoHeight > 0 ? video.videoHeight : 1080
    const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1
    return { width, height, durationSec }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function storeVideoBlob(blob: Blob, name: string, projectId: string): Promise<StoredImageAsset> {
  if (blob.size > STORYFLOW_MAX_VIDEO_BYTES) {
    throw new Error('Video is too large.')
  }
  const mime = normalizeVideoMime(blob.type, name)
  if (!mime) throw new Error('Use an MP4, WebM, or MOV video.')
  const sha256 = await sha256Hex(blob)
  const existing = await findImageAssetByHash(sha256)
  if (existing) {
    const refs = existing.refs.includes(projectId) ? existing.refs : [...existing.refs, projectId]
    const next = { ...existing, refs }
    await saveImageAsset(next)
    return next
  }
  const { width, height, durationSec } = await measureVideo(blob)
  const record: StoredImageAsset = {
    id: crypto.randomUUID(),
    name: name.trim() || 'video',
    mime,
    width,
    height,
    durationSec,
    byteLength: blob.size,
    sha256,
    refs: [projectId],
    blob,
    createdAt: Date.now(),
  }
  await saveImageAsset(record)
  return record
}

export async function syncProjectAssets(projectId: string, previousIds: string[], nextIds: string[]): Promise<string[]> {
  const ids = [...new Set([...previousIds, ...nextIds])]
  const records: StoredImageAsset[] = []
  for (const id of ids) {
    const asset = await getImageAsset(id)
    if (asset) records.push(asset)
  }
  const result = syncAssetRefs(records, projectId, nextIds)
  const removed = new Set(result.removed)
  for (const asset of result.assets) {
    const original = records.find((item) => item.id === asset.id)
    if (!original) continue
    if (original.refs.join('|') === asset.refs.join('|')) continue
    await saveImageAsset({ ...original, refs: asset.refs })
  }
  for (const id of removed) await deleteImageAsset(id)
  return [...removed]
}

export async function listProjectAssets(projectId: string): Promise<StoredImageAsset[]> {
  return listImageAssetsForRef(projectId)
}

export async function getAssetObjectUrl(assetId: string): Promise<string | null> {
  const asset = await getImageAsset(assetId)
  if (!asset) return null
  return URL.createObjectURL(asset.blob)
}