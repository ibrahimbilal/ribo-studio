import {
  normalizeScreensaverSoundEffects,
  soundEffectsWillMix,
  type ScreensaverSoundEffects,
} from '../../shared/screensaverSoundEffects'
import { n } from './ffmpegUtil'
import { getAudioAsset } from './audioAssets'

export const SOUND_EFFECT_MIX_SAMPLE_RATE = 48000

export const SOUND_EFFECT_MISSING_MESSAGE =
  'The sound effect file is no longer available. Choose it again before exporting.'

export const SOUND_EFFECT_RECIPE_MESSAGE =
  'Sound effects need a single audio file, not a playlist recipe.'

export interface SoundEffectJobFields {
  soundEffectsEnabled?: boolean
  soundEffectAssetId?: string | null
  soundEffectVolume?: number | null
}

export interface ResolvedSoundEffect {
  path: string
  /** Linear gain, 0–1. */
  volume: number
  sampleRate: number
  channels: number
}

export function soundEffectsFromJob(job: SoundEffectJobFields): ScreensaverSoundEffects {
  return normalizeScreensaverSoundEffects({
    enabled: job.soundEffectsEnabled,
    audioFileId: job.soundEffectAssetId,
    volume: job.soundEffectVolume ?? undefined,
  })
}

export function playlistAudioRequested(job: {
  audioVolume: number
  audioMode: string
  musicPath?: string | null
  audioAssetId?: string | null
  sourceHasAudio?: boolean
  mediaKind?: string
}): boolean {
  if (job.audioVolume <= 0.001) return false
  if (job.audioMode === 'upload') return Boolean(job.musicPath || job.audioAssetId)
  if (job.audioMode === 'source') return Boolean(job.sourceHasAudio && job.mediaKind === 'video')
  return false
}

export function screensaverExportExpectsAudio(
  job: SoundEffectJobFields & {
    audioVolume: number
    audioMode: string
    musicPath?: string | null
    audioAssetId?: string | null
    sourceHasAudio?: boolean
    mediaKind?: string
  },
): boolean {
  return playlistAudioRequested(job) || soundEffectsWillMix(soundEffectsFromJob(job))
}

/**
 * Resolve the sound-effect file for mux.
 * Disabled, unset, or zero volume returns null (playlist graph stays unchanged).
 * Enabled with a missing or playlist-recipe file throws.
 */
export function resolveSoundEffectMix(job: SoundEffectJobFields): ResolvedSoundEffect | null {
  const settings = soundEffectsFromJob(job)
  if (!settings.enabled || !settings.audioFileId) return null
  const asset = getAudioAsset(settings.audioFileId)
  if (!asset) throw new Error(SOUND_EFFECT_MISSING_MESSAGE)
  if (asset.origin === 'looper-plan' || asset.recipe) throw new Error(SOUND_EFFECT_RECIPE_MESSAGE)
  if (settings.volume <= 0) return null
  return {
    path: asset.path,
    volume: settings.volume / 100,
    sampleRate: asset.sampleRate || SOUND_EFFECT_MIX_SAMPLE_RATE,
    channels: asset.channels || 2,
  }
}

export function soundEffectChain(
  inputIndex: number,
  volume: number,
  durationSec: number,
  sampleRate: number,
  outputLabel: string,
): string {
  const rate = sampleRate > 0 ? Math.round(sampleRate) : SOUND_EFFECT_MIX_SAMPLE_RATE
  return `[${inputIndex}:a]aresample=${rate},aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${n(volume)},atrim=0:${n(durationSec)},asetpts=PTS-STARTPTS[${outputLabel}]`
}

export function mixPlaylistWithSoundEffect(
  playlistLabel: string,
  sfxLabel: string,
  durationSec: number,
  outputLabel = 'aout',
): string {
  return `[${playlistLabel}][${sfxLabel}]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95:level=0:latency=0,atrim=0:${n(durationSec)},asetpts=PTS-STARTPTS[${outputLabel}]`
}

function retargetTrailingLabel(lines: string[], from: string, to: string): boolean {
  const suffix = `[${from}]`
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index]
    if (!line?.endsWith(suffix)) continue
    lines[index] = line.slice(0, -suffix.length) + `[${to}]`
    return true
  }
  return false
}

/**
 * Add a looped sound-effect input and mix it onto the playlist filter output.
 * `-stream_loop -1` repeats the file; `atrim` stops it at the video duration.
 * When no playlist filter is present, the sound effect becomes the only audio output.
 */
export function appendLoopedSoundEffect(
  args: string[],
  lines: string[],
  effect: ResolvedSoundEffect,
  durationSec: number,
  sampleRate: number,
): void {
  const index = args.filter((arg) => arg === '-i').length
  args.push('-stream_loop', '-1', '-i', effect.path)
  const rate = sampleRate > 0 ? Math.round(sampleRate) : SOUND_EFFECT_MIX_SAMPLE_RATE
  const hasPlaylist = retargetTrailingLabel(lines, 'aout', 'playlist')
  if (hasPlaylist) {
    lines.push(soundEffectChain(index, effect.volume, durationSec, rate, 'sfx'))
    lines.push(mixPlaylistWithSoundEffect('playlist', 'sfx', durationSec, 'aout'))
    return
  }
  lines.push(soundEffectChain(index, effect.volume, durationSec, rate, 'aout'))
}
