import {
  defaultAudioTrim,
  effectiveTrimDurationSec,
  type StoryflowAudioTrim,
} from './storyflowVoiceover'
import { storyflowSoundFxCatalogAssetKey } from './storyflowCatalog'

export const STORYFLOW_MAX_SOUND_FX_CLIPS = 64
export const STORYFLOW_MIN_SFX_VOLUME = 0
export const STORYFLOW_MAX_SFX_VOLUME = 1.5
export const DEFAULT_STORYFLOW_SFX_VOLUME = 1
export const STORYFLOW_MIN_PLAYBACK_RATE = 0.85
export const STORYFLOW_MAX_PLAYBACK_RATE = 1.15
export const DEFAULT_STORYFLOW_PLAYBACK_RATE = 1

export type StoryflowSoundFxSource = 'catalog' | 'upload'
export type StoryflowSoundFxLinkedTrigger = 'entrance' | 'exit'

export interface StoryflowSoundFxClip {
  id: string
  source: StoryflowSoundFxSource
  catalogId?: string
  assetId?: string
  label: string
  startOffsetSec: number
  volume: number
  trim: StoryflowAudioTrim
  fadeInSec: number
  fadeOutSec: number
  playbackRate: number
  linkedElementId?: string
  linkedTrigger?: StoryflowSoundFxLinkedTrigger
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function parseTrim(raw: unknown): StoryflowAudioTrim {
  if (!raw || typeof raw !== 'object') return defaultAudioTrim()
  const data = raw as Record<string, unknown>
  const startSec = Math.max(0, numberOr(data.startSec, 0))
  const endRaw = data.endSec
  const endSec =
    endRaw === null || endRaw === undefined
      ? null
      : typeof endRaw === 'number' && Number.isFinite(endRaw)
        ? Math.max(startSec, endRaw)
        : null
  return { startSec, endSec }
}

function parseSource(value: unknown): StoryflowSoundFxSource {
  return value === 'catalog' ? 'catalog' : 'upload'
}

function parseLinkedTrigger(value: unknown): StoryflowSoundFxLinkedTrigger | undefined {
  return value === 'exit' ? 'exit' : value === 'entrance' ? 'entrance' : undefined
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_STORYFLOW_SFX_VOLUME
  return Math.min(STORYFLOW_MAX_SFX_VOLUME, Math.max(STORYFLOW_MIN_SFX_VOLUME, value))
}

function clampPlaybackRate(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_STORYFLOW_PLAYBACK_RATE
  return Math.min(STORYFLOW_MAX_PLAYBACK_RATE, Math.max(STORYFLOW_MIN_PLAYBACK_RATE, value))
}

export function defaultStoryflowSoundFxClip(catalogId?: string, source: StoryflowSoundFxSource = 'catalog'): StoryflowSoundFxClip {
  return {
    id: crypto.randomUUID(),
    source,
    ...(catalogId?.trim() ? { catalogId: catalogId.trim() } : {}),
    label: 'Sound effect',
    startOffsetSec: 0,
    volume: DEFAULT_STORYFLOW_SFX_VOLUME,
    trim: defaultAudioTrim(),
    fadeInSec: 0,
    fadeOutSec: 0,
    playbackRate: DEFAULT_STORYFLOW_PLAYBACK_RATE,
  }
}

export function parseStoryflowSoundFxClip(raw: unknown): StoryflowSoundFxClip | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  const id = typeof data.id === 'string' && data.id.trim() ? data.id.trim() : crypto.randomUUID()
  const source = parseSource(data.source)
  const catalogId = typeof data.catalogId === 'string' && data.catalogId.trim() ? data.catalogId.trim() : undefined
  const assetId = typeof data.assetId === 'string' && data.assetId.trim() ? data.assetId.trim() : undefined
  if (source === 'catalog' && !catalogId) return null
  if (source === 'upload' && !assetId) return null
  const linkedElementId =
    typeof data.linkedElementId === 'string' && data.linkedElementId.trim() ? data.linkedElementId.trim() : undefined
  const linkedTrigger = parseLinkedTrigger(data.linkedTrigger)
  return {
    id,
    source,
    ...(catalogId ? { catalogId } : {}),
    ...(assetId ? { assetId } : {}),
    label: typeof data.label === 'string' && data.label.trim() ? data.label.trim().slice(0, 80) : 'Sound effect',
    startOffsetSec: Math.max(0, numberOr(data.startOffsetSec, 0)),
    volume: clampVolume(numberOr(data.volume, DEFAULT_STORYFLOW_SFX_VOLUME)),
    trim: parseTrim(data.trim),
    fadeInSec: Math.min(30, Math.max(0, numberOr(data.fadeInSec, 0))),
    fadeOutSec: Math.min(30, Math.max(0, numberOr(data.fadeOutSec, 0))),
    playbackRate: clampPlaybackRate(numberOr(data.playbackRate, DEFAULT_STORYFLOW_PLAYBACK_RATE)),
    ...(linkedElementId ? { linkedElementId, ...(linkedTrigger ? { linkedTrigger } : {}) } : {}),
  }
}

export function parseStoryflowSoundFxClips(raw: unknown): StoryflowSoundFxClip[] {
  if (!Array.isArray(raw)) return []
  const clips: StoryflowSoundFxClip[] = []
  for (const item of raw) {
    const clip = parseStoryflowSoundFxClip(item)
    if (clip) clips.push(clip)
    if (clips.length >= STORYFLOW_MAX_SOUND_FX_CLIPS) break
  }
  return clips.sort((a, b) => a.startOffsetSec - b.startOffsetSec || a.id.localeCompare(b.id))
}

export function soundFxClipAudioKey(clip: Pick<StoryflowSoundFxClip, 'source' | 'catalogId' | 'assetId'>): string | null {
  if (clip.source === 'upload' && clip.assetId) return clip.assetId
  if (clip.source === 'catalog' && clip.catalogId) return storyflowSoundFxCatalogAssetKey(clip.catalogId)
  return null
}

export function soundFxAssetIdsInDocument(doc: { soundFxClips?: StoryflowSoundFxClip[] }): string[] {
  const ids: string[] = []
  for (const clip of doc.soundFxClips ?? []) {
    if (clip.source === 'upload' && clip.assetId) ids.push(clip.assetId)
  }
  return [...new Set(ids)]
}

export function sanitizeStoryflowSoundFxClip(
  clip: StoryflowSoundFxClip,
  assetDurationSec: number,
): StoryflowSoundFxClip {
  const trimStart = Math.max(0, clip.trim.startSec)
  const trimEnd =
    clip.trim.endSec === null ? null : Math.max(trimStart, Math.min(assetDurationSec, clip.trim.endSec))
  return {
    ...clip,
    label: clip.label.slice(0, 80),
    volume: clampVolume(clip.volume),
    playbackRate: clampPlaybackRate(clip.playbackRate),
    fadeInSec: Math.min(30, Math.max(0, clip.fadeInSec)),
    fadeOutSec: Math.min(30, Math.max(0, clip.fadeOutSec)),
    trim: { startSec: trimStart, endSec: trimEnd },
  }
}

export function soundFxClipMixDurationSec(clip: StoryflowSoundFxClip, assetDurationSec: number): number {
  return effectiveTrimDurationSec(clip.trim, assetDurationSec)
}