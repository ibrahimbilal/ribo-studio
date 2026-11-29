/** One optional Screensaver sound-effect layer. Files stay in the shared audio-asset store. */

export interface ScreensaverSoundEffects {
  enabled: boolean
  /** Server audio-asset id. Null when none is selected. */
  audioFileId: string | null
  /** 0–100, independent of the Audio Playlist volume. */
  volume: number
  /** Display name only. Not a copy of the file. */
  fileName: string | null
}

export const DEFAULT_SCREENSAVER_SOUND_EFFECTS: ScreensaverSoundEffects = {
  enabled: false,
  audioFileId: null,
  volume: 30,
  fileName: null,
}

export function normalizeScreensaverSoundEffects(raw: unknown): ScreensaverSoundEffects {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SCREENSAVER_SOUND_EFFECTS }
  const value = raw as Partial<ScreensaverSoundEffects>
  const volume = Number(value.volume)
  const id = typeof value.audioFileId === 'string' ? value.audioFileId.trim() : ''
  const fileName = typeof value.fileName === 'string' ? value.fileName.trim() : ''
  return {
    enabled: value.enabled === true,
    audioFileId: id || null,
    volume: Number.isFinite(volume) ? Math.max(0, Math.min(100, Math.round(volume))) : DEFAULT_SCREENSAVER_SOUND_EFFECTS.volume,
    fileName: fileName || null,
  }
}

/** True when export should loop and mix this layer. Volume 0 stays silent and skips the mix. */
export function soundEffectsWillMix(settings: ScreensaverSoundEffects): boolean {
  return settings.enabled && Boolean(settings.audioFileId) && settings.volume > 0
}
