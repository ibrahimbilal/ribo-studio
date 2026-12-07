import { syncAssetRefs } from '@shared/storyflowAssets'
import { STORYFLOW_MAX_AUDIO_BYTES, normalizeImportAudioMime, type StoryflowAudioSource } from '@shared/storyflowVoiceover'
import {
  deleteStoryflowAudioAsset,
  findStoryflowAudioAssetByHash,
  getStoryflowAudioAsset,
  listStoryflowAudioAssetsForRef,
  saveStoryflowAudioAsset,
  type StoredStoryflowAudioAsset,
} from '../../../lib/idb'

async function sha256Hex(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function measureAudioDurationSec(blob: Blob): Promise<number> {
  const url = URL.createObjectURL(blob)
  try {
    const duration = await new Promise<number>((resolve, reject) => {
      const audio = new Audio()
      audio.preload = 'auto'
      let settled = false
      const finish = (): void => {
        if (settled) return
        const value = audio.duration
        if (Number.isFinite(value) && value > 0 && value !== Number.POSITIVE_INFINITY) {
          settled = true
          resolve(value)
          return
        }
      }
      audio.onloadedmetadata = finish
      audio.oncanplaythrough = finish
      audio.onerror = () => {
        if (!settled) reject(new Error('Could not read audio duration.'))
      }
      audio.src = url
      window.setTimeout(() => {
        if (!settled) reject(new Error('Could not read audio duration.'))
      }, 8000)
    })
    return Math.max(0, duration)
  } catch {
    return 0
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function storeAudioBlob(
  blob: Blob,
  name: string,
  projectId: string,
  source: StoryflowAudioSource,
  mimeOverride?: string,
  durationHintSec?: number,
): Promise<StoredStoryflowAudioAsset> {
  if (blob.size > STORYFLOW_MAX_AUDIO_BYTES) {
    throw new Error('Audio file is too large.')
  }
  const mime = normalizeImportAudioMime(mimeOverride ?? blob.type, name)
  if (!mime) throw new Error('Unsupported audio format.')
  const sha256 = await sha256Hex(blob)
  const existing = await findStoryflowAudioAssetByHash(sha256)
  if (existing) {
    const refs = existing.refs.includes(projectId) ? existing.refs : [...existing.refs, projectId]
    let durationSec = existing.durationSec
    if ((!durationSec || !Number.isFinite(durationSec)) && durationHintSec && durationHintSec > 0) {
      durationSec = durationHintSec
    } else if (!durationSec || !Number.isFinite(durationSec)) {
      durationSec = await measureAudioDurationSec(blob)
    }
    const next = { ...existing, refs, durationSec: Math.max(0, durationSec) }
    await saveStoryflowAudioAsset(next)
    return next
  }
  let durationSec = await measureAudioDurationSec(blob)
  if ((!durationSec || !Number.isFinite(durationSec)) && durationHintSec && durationHintSec > 0) {
    durationSec = durationHintSec
  }
  const record: StoredStoryflowAudioAsset = {
    id: crypto.randomUUID(),
    name: name.trim() || 'audio',
    mime,
    byteLength: blob.size,
    durationSec,
    sha256,
    refs: [projectId],
    blob,
    createdAt: Date.now(),
    source,
  }
  await saveStoryflowAudioAsset(record)
  return record
}

export async function syncProjectAudioAssets(
  projectId: string,
  previousIds: string[],
  nextIds: string[],
): Promise<string[]> {
  const ids = [...new Set([...previousIds, ...nextIds])]
  const records: StoredStoryflowAudioAsset[] = []
  for (const id of ids) {
    const asset = await getStoryflowAudioAsset(id)
    if (asset) records.push(asset)
  }
  const result = syncAssetRefs(records, projectId, nextIds)
  const removed = new Set(result.removed)
  for (const asset of result.assets) {
    const original = records.find((item) => item.id === asset.id)
    if (!original) continue
    if (original.refs.join('|') === asset.refs.join('|')) continue
    await saveStoryflowAudioAsset({ ...original, refs: asset.refs })
  }
  for (const id of removed) await deleteStoryflowAudioAsset(id)
  return [...removed]
}

export async function listProjectAudioAssets(projectId: string): Promise<StoredStoryflowAudioAsset[]> {
  return listStoryflowAudioAssetsForRef(projectId)
}

export async function getAudioAssetObjectUrl(assetId: string): Promise<string | null> {
  const asset = await getStoryflowAudioAsset(assetId)
  if (!asset) return null
  return URL.createObjectURL(asset.blob)
}

export async function getAudioAsset(assetId: string): Promise<StoredStoryflowAudioAsset | null> {
  return getStoryflowAudioAsset(assetId)
}