export const STORYFLOW_MAX_AUDIO_BYTES = 80 * 1024 * 1024
export const STORYFLOW_MIN_AUDIO_VOLUME = 0
export const STORYFLOW_MAX_AUDIO_VOLUME = 2
export const DEFAULT_STORYFLOW_AUDIO_VOLUME = 1

export const STORYFLOW_IMPORT_AUDIO_MIMES = [
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/aac',
  'audio/ogg',
  'audio/webm',
] as const

export const STORYFLOW_IMPORT_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.webm'] as const

export type StoryflowAudioSource = 'recorded' | 'imported'

export interface StoryflowAudioTrim {
  startSec: number
  endSec: number | null
}

export interface StoryflowVoiceoverBinding {
  assetId: string
  volume: number
  trim: StoryflowAudioTrim
  startOffsetSec: number
  source: StoryflowAudioSource
}

export interface StoryflowSceneVoiceover extends StoryflowVoiceoverBinding {
  id: string
}

/** Project-timeline narration clip (`startOffsetSec` is global time, not scene-local). */
export type StoryflowNarrationClip = StoryflowSceneVoiceover

export interface StoryflowContinuousVoiceover extends StoryflowVoiceoverBinding {
  enabled: boolean
}

export function defaultAudioTrim(): StoryflowAudioTrim {
  return { startSec: 0, endSec: null }
}

export function defaultVoiceoverBinding(
  assetId: string,
  source: StoryflowAudioSource,
): StoryflowVoiceoverBinding {
  return {
    assetId,
    volume: DEFAULT_STORYFLOW_AUDIO_VOLUME,
    trim: defaultAudioTrim(),
    startOffsetSec: 0,
    source,
  }
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_STORYFLOW_AUDIO_VOLUME
  return Math.min(STORYFLOW_MAX_AUDIO_VOLUME, Math.max(STORYFLOW_MIN_AUDIO_VOLUME, value))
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

function parseSource(value: unknown): StoryflowAudioSource {
  return value === 'imported' ? 'imported' : 'recorded'
}

export function parseSceneVoiceover(raw: unknown): StoryflowSceneVoiceover | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  const binding = parseVoiceoverBinding(raw)
  if (!binding) return null
  const id = typeof data.id === 'string' && data.id.trim() ? data.id.trim() : crypto.randomUUID()
  return { id, ...binding }
}

export function ensureSceneVoiceovers(
  sceneId: string,
  scene: {
    voiceovers?: StoryflowSceneVoiceover[]
    voiceover?: StoryflowVoiceoverBinding | null
  },
): StoryflowSceneVoiceover[] {
  if (Array.isArray(scene.voiceovers)) {
    if (scene.voiceovers.length > 0) return scene.voiceovers
    // Empty array is valid once legacy `voiceover` is absent; re-assigning [] each read caused reactive loops.
    if (scene.voiceover == null) return scene.voiceovers
  }
  const migrated = parseSceneVoiceovers(sceneId, scene.voiceovers, scene.voiceover)
  scene.voiceovers = migrated
  if ('voiceover' in scene) {
    delete scene.voiceover
  }
  return migrated
}

export function parseSceneVoiceovers(
  sceneId: string,
  rawVoiceovers: unknown,
  legacyVoiceover: unknown,
): StoryflowSceneVoiceover[] {
  if (Array.isArray(rawVoiceovers)) {
    const list: StoryflowSceneVoiceover[] = []
    for (const item of rawVoiceovers) {
      const vo = parseSceneVoiceover(item)
      if (vo) list.push(vo)
    }
    if (list.length > 0) return list
  }
  const legacy = parseVoiceoverBinding(legacyVoiceover)
  if (legacy) {
    return [{ id: `${sceneId}-legacy-vo`, ...legacy }]
  }
  return []
}

export function createSceneVoiceover(
  assetId: string,
  source: StoryflowAudioSource,
  startOffsetSec = 0,
): StoryflowSceneVoiceover {
  return {
    id: crypto.randomUUID(),
    ...defaultVoiceoverBinding(assetId, source),
    startOffsetSec: Math.max(0, startOffsetSec),
  }
}

export const createNarrationClip = createSceneVoiceover

export function parseNarrationClip(raw: unknown): StoryflowNarrationClip | null {
  return parseSceneVoiceover(raw)
}

export function narrationClipsSorted(clips: StoryflowNarrationClip[]): StoryflowNarrationClip[] {
  return [...clips].sort(
    (a, b) => a.startOffsetSec - b.startOffsetSec || a.id.localeCompare(b.id),
  )
}

export function sanitizeSceneVoiceover(
  track: StoryflowSceneVoiceover,
  assetDurationSec: number,
): StoryflowSceneVoiceover {
  const { id, ...binding } = track
  return { id, ...sanitizeVoiceoverBinding(binding, assetDurationSec) }
}

export function parseVoiceoverBinding(raw: unknown): StoryflowVoiceoverBinding | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (typeof data.assetId !== 'string' || !data.assetId.trim()) return null
  return {
    assetId: data.assetId.trim(),
    volume: clampVolume(numberOr(data.volume, DEFAULT_STORYFLOW_AUDIO_VOLUME)),
    trim: parseTrim(data.trim),
    startOffsetSec: Math.max(0, numberOr(data.startOffsetSec, 0)),
    source: parseSource(data.source),
  }
}

export function sanitizeVoiceoverBinding(
  binding: StoryflowVoiceoverBinding,
  assetDurationSec: number,
): StoryflowVoiceoverBinding {
  const duration = Math.max(0, assetDurationSec)
  let startSec = Math.min(Math.max(0, binding.trim.startSec), duration)
  let endSec = binding.trim.endSec === null ? null : Math.min(Math.max(startSec, binding.trim.endSec), duration)
  if (duration > 0 && endSec !== null && endSec <= startSec) {
    endSec = duration
    if (endSec <= startSec) startSec = 0
  }
  return {
    ...binding,
    volume: clampVolume(binding.volume),
    startOffsetSec: Math.max(0, binding.startOffsetSec),
    trim: { startSec, endSec },
  }
}

export function parseContinuousVoiceover(raw: unknown): StoryflowContinuousVoiceover | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  const base = parseVoiceoverBinding(raw)
  if (!base) return null
  return {
    ...base,
    enabled: data.enabled === true,
  }
}

export function effectiveTrimDurationSec(trim: StoryflowAudioTrim, assetDurationSec: number): number {
  const total = Math.max(0, assetDurationSec)
  const start = Math.min(Math.max(0, trim.startSec), total)
  const end = trim.endSec === null ? total : Math.min(Math.max(start, trim.endSec), total)
  return Math.max(0, end - start)
}

export interface StoryflowBackgroundMusic extends StoryflowVoiceoverBinding {
  label: string
  startSec: number
  endSec: number | null
  fadeInSec: number
  fadeOutSec: number
}

export function defaultBackgroundMusic(assetId: string, source: StoryflowAudioSource, label = 'Music'): StoryflowBackgroundMusic {
  return {
    ...defaultVoiceoverBinding(assetId, source),
    label: label.slice(0, 80),
    startSec: 0,
    endSec: null,
    fadeInSec: 0.5,
    fadeOutSec: 0.5,
  }
}

export function parseBackgroundMusic(raw: unknown): StoryflowBackgroundMusic | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  const base = parseVoiceoverBinding(raw)
  if (!base) return null
  const startSec = Math.max(0, numberOr(data.startSec, 0))
  const endRaw = data.endSec
  const endSec =
    endRaw === null || endRaw === undefined
      ? null
      : typeof endRaw === 'number' && Number.isFinite(endRaw)
        ? Math.max(startSec, endRaw)
        : null
  return {
    ...base,
    label: typeof data.label === 'string' && data.label.trim() ? data.label.trim().slice(0, 80) : 'Music',
    startSec,
    endSec,
    fadeInSec: Math.min(30, Math.max(0, numberOr(data.fadeInSec, 0.5))),
    fadeOutSec: Math.min(30, Math.max(0, numberOr(data.fadeOutSec, 0.5))),
  }
}

export function sanitizeBackgroundMusic(
  music: StoryflowBackgroundMusic,
  assetDurationSec: number,
): StoryflowBackgroundMusic {
  const base = sanitizeVoiceoverBinding(music, assetDurationSec)
  return {
    ...music,
    ...base,
    label: music.label.slice(0, 80),
    startSec: Math.max(0, music.startSec),
    endSec: music.endSec === null ? null : Math.max(music.startSec, music.endSec),
    fadeInSec: Math.min(30, Math.max(0, music.fadeInSec)),
    fadeOutSec: Math.min(30, Math.max(0, music.fadeOutSec)),
  }
}

export function audioAssetIdsInDocument(doc: {
  narrationClips?: StoryflowNarrationClip[]
  scenes: { voiceovers?: StoryflowSceneVoiceover[] }[]
  continuousVoiceover?: StoryflowContinuousVoiceover | null
  backgroundMusic?: StoryflowBackgroundMusic | null
  soundFxClips?: { source?: string; assetId?: string }[]
}): string[] {
  const ids: string[] = []
  for (const vo of doc.narrationClips ?? []) {
    if (vo.assetId) ids.push(vo.assetId)
  }
  for (const scene of doc.scenes) {
    for (const vo of scene.voiceovers ?? []) {
      if (vo.assetId) ids.push(vo.assetId)
    }
  }
  const continuousId = doc.continuousVoiceover?.assetId
  if (continuousId) ids.push(continuousId)
  const musicId = doc.backgroundMusic?.assetId
  if (musicId) ids.push(musicId)
  for (const clip of doc.soundFxClips ?? []) {
    if (clip.source !== 'catalog' && clip.assetId) ids.push(clip.assetId)
  }
  return [...new Set(ids)]
}

export function sceneVoiceoverAssetIds(scene: { voiceovers?: StoryflowSceneVoiceover[] }): string[] {
  return (scene.voiceovers ?? []).map((vo) => vo.assetId).filter(Boolean)
}

export function extensionLooksLikeAudio(name: string): boolean {
  const lower = name.toLowerCase()
  return STORYFLOW_IMPORT_AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

export function normalizeImportAudioMime(declared: string, fileName: string): string | null {
  const type = declared.toLowerCase().split(';')[0]?.trim() ?? ''
  if ((STORYFLOW_IMPORT_AUDIO_MIMES as readonly string[]).includes(type)) return type
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.mp3')) return 'audio/mpeg'
  if (lower.endsWith('.wav')) return 'audio/wav'
  if (lower.endsWith('.m4a')) return 'audio/mp4'
  if (lower.endsWith('.aac')) return 'audio/aac'
  if (lower.endsWith('.ogg')) return 'audio/ogg'
  if (lower.endsWith('.webm')) return 'audio/webm'
  return extensionLooksLikeAudio(fileName) ? 'audio/mpeg' : null
}