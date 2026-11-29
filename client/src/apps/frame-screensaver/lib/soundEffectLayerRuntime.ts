import type { ScreensaverAudioAvailability } from '@shared/screensaverAudio'
import {
  DEFAULT_SCREENSAVER_SOUND_EFFECT_ITEM,
  MAX_SCREENSAVER_SOUND_EFFECT_LAYERS,
  activeSoundEffectItemsForMix,
  type ScreensaverSoundEffectItem,
  type ScreensaverSoundEffects,
} from '@shared/screensaverSoundEffects'

export interface SoundEffectEntryRuntime {
  availability: ScreensaverAudioAvailability
  url: string | null
  fileSize: number | null
  durationSec: number | null
  bitrate: number | null
  sampleRate: number | null
  channels: number | null
  uploadProgress: number
  error: string | null
}

export function createEmptySoundEffectRuntime(): SoundEffectEntryRuntime {
  return {
    availability: 'idle',
    url: null,
    fileSize: null,
    durationSec: null,
    bitrate: null,
    sampleRate: null,
    channels: null,
    uploadProgress: 0,
    error: null,
  }
}

export function runtimeForItems(items: ScreensaverSoundEffectItem[]): Record<string, SoundEffectEntryRuntime> {
  const next: Record<string, SoundEffectEntryRuntime> = {}
  for (const item of items) {
    next[item.id] = {
      ...createEmptySoundEffectRuntime(),
      availability: item.audioFileId ? 'validating' : 'idle',
    }
  }
  return next
}

export function newSoundEffectItem(audioFileId: string | null = null): ScreensaverSoundEffectItem {
  return {
    id: crypto.randomUUID(),
    audioFileId,
    enabled: true,
    volume: DEFAULT_SCREENSAVER_SOUND_EFFECT_ITEM.volume,
    fileName: null,
  }
}

export function canAddSoundEffectLayer(items: readonly ScreensaverSoundEffectItem[]): boolean {
  return items.length < MAX_SCREENSAVER_SOUND_EFFECT_LAYERS
}

export function duplicateAssetId(items: readonly ScreensaverSoundEffectItem[], assetId: string, exceptId?: string): boolean {
  return items.some((item) => item.id !== exceptId && item.audioFileId === assetId)
}

export type SoundEffectExportBlockerReason = 'busy' | 'choose' | 'missing' | null

export function soundEffectExportBlocker(
  settings: ScreensaverSoundEffects,
  runtime: Record<string, SoundEffectEntryRuntime>,
): SoundEffectExportBlockerReason {
  if (!settings.enabled) return null
  const active = settings.items.filter((item) => item.enabled)
  if (active.length === 0) return null
  for (const item of active) {
    const state = runtime[item.id] ?? createEmptySoundEffectRuntime()
    if (state.availability === 'uploading' || state.availability === 'validating') return 'busy'
    if (!item.audioFileId) return 'choose'
    if (state.availability === 'missing' || state.availability === 'error') return 'missing'
  }
  return null
}

export function primarySoundEffectLabel(settings: ScreensaverSoundEffects): string | null {
  const mixing = activeSoundEffectItemsForMix(settings)
  if (mixing.length === 0) {
    const first = settings.items.find((item) => item.fileName || item.audioFileId)
    return first?.fileName ?? first?.audioFileId ?? null
  }
  if (mixing.length === 1) return mixing[0]?.fileName ?? mixing[0]?.audioFileId ?? null
  return `${mixing.length} layers`
}