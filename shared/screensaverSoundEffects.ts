/** Screensaver ambient sound-effect layers. Files stay in the shared audio-asset store. */

export const MAX_SCREENSAVER_SOUND_EFFECT_LAYERS = 8

export const LEGACY_SOUND_EFFECT_ITEM_ID = 'legacy-primary'

export interface ScreensaverSoundEffectItem {
  id: string
  /** Server audio-asset id. Null when none is selected. */
  audioFileId: string | null
  enabled: boolean
  /** 0–100, independent of the Audio Playlist volume. */
  volume: number
  /** Display name only. Not a copy of the file. */
  fileName: string | null
}

export interface ScreensaverSoundEffects {
  enabled: boolean
  items: ScreensaverSoundEffectItem[]
}

export const DEFAULT_SCREENSAVER_SOUND_EFFECT_ITEM: Omit<ScreensaverSoundEffectItem, 'id'> = {
  audioFileId: null,
  enabled: true,
  volume: 30,
  fileName: null,
}

export const DEFAULT_SCREENSAVER_SOUND_EFFECTS: ScreensaverSoundEffects = {
  enabled: false,
  items: [],
}

function clampVolume(value: unknown, fallback: number): number {
  const volume = Number(value)
  return Number.isFinite(volume) ? Math.max(0, Math.min(100, Math.round(volume))) : fallback
}

function normalizeItem(raw: unknown, fallbackId: string): ScreensaverSoundEffectItem | null {
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Partial<ScreensaverSoundEffectItem>
  const idRaw = typeof value.id === 'string' ? value.id.trim() : ''
  const id = idRaw || fallbackId
  const fileId = typeof value.audioFileId === 'string' ? value.audioFileId.trim() : ''
  const fileName = typeof value.fileName === 'string' ? value.fileName.trim() : ''
  return {
    id,
    audioFileId: fileId || null,
    enabled: value.enabled !== false,
    volume: clampVolume(value.volume, DEFAULT_SCREENSAVER_SOUND_EFFECT_ITEM.volume),
    fileName: fileName || null,
  }
}

function migrateLegacyFlat(value: Record<string, unknown>): ScreensaverSoundEffects | null {
  const hasLegacy =
    'audioFileId' in value ||
    'volume' in value ||
    'fileName' in value ||
    (!('items' in value) && value.enabled === true)
  if (!hasLegacy) return null
  const id =
    typeof value.audioFileId === 'string' && value.audioFileId.trim()
      ? LEGACY_SOUND_EFFECT_ITEM_ID
      : LEGACY_SOUND_EFFECT_ITEM_ID
  const fileId = typeof value.audioFileId === 'string' ? value.audioFileId.trim() : ''
  const fileName = typeof value.fileName === 'string' ? value.fileName.trim() : ''
  const item: ScreensaverSoundEffectItem = {
    id,
    audioFileId: fileId || null,
    enabled: true,
    volume: clampVolume(value.volume, DEFAULT_SCREENSAVER_SOUND_EFFECT_ITEM.volume),
    fileName: fileName || null,
  }
  const items = fileId || fileName ? [item] : []
  return {
    enabled: value.enabled === true,
    items,
  }
}

export function normalizeScreensaverSoundEffects(raw: unknown): ScreensaverSoundEffects {
  if (!raw || typeof raw !== 'object') return { enabled: false, items: [] }
  const value = raw as Record<string, unknown>

  if (Array.isArray(value.items)) {
    const items: ScreensaverSoundEffectItem[] = []
    const seenIds = new Set<string>()
    for (let index = 0; index < value.items.length && items.length < MAX_SCREENSAVER_SOUND_EFFECT_LAYERS; index += 1) {
      const normalized = normalizeItem(value.items[index], `item-${index + 1}`)
      if (!normalized) continue
      let id = normalized.id
      while (seenIds.has(id)) {
        id = `${normalized.id}-${index}`
      }
      seenIds.add(id)
      items.push({ ...normalized, id })
    }
    return {
      enabled: value.enabled === true,
      items,
    }
  }

  const legacy = migrateLegacyFlat(value)
  if (legacy) return legacy

  return {
    enabled: value.enabled === true,
    items: [],
  }
}

/** Item contributes to export mix when master and per-item gates pass. */
export function soundEffectItemWillMix(
  settings: ScreensaverSoundEffects,
  item: ScreensaverSoundEffectItem,
): boolean {
  return (
    settings.enabled &&
    item.enabled &&
    Boolean(item.audioFileId) &&
    item.volume > 0
  )
}

/** True when export should loop and mix at least one layer. */
export function soundEffectsWillMix(settings: ScreensaverSoundEffects): boolean {
  if (!settings.enabled) return false
  return settings.items.some((item) => soundEffectItemWillMix(settings, item))
}

export function activeSoundEffectItemsForMix(settings: ScreensaverSoundEffects): ScreensaverSoundEffectItem[] {
  if (!settings.enabled) return []
  return settings.items.filter((item) => soundEffectItemWillMix(settings, item))
}

/** Unique server audio-asset ids referenced by items (for retain/release). */
export function collectSoundEffectAssetIds(settings: ScreensaverSoundEffects): string[] {
  const ids = new Set<string>()
  for (const item of settings.items) {
    if (item.audioFileId) ids.add(item.audioFileId)
  }
  return [...ids]
}