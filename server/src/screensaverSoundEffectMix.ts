import {
  activeSoundEffectItemsForMix,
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
  soundEffects?: ScreensaverSoundEffects
  /** @deprecated Prefer soundEffects on the job. */
  soundEffectsEnabled?: boolean
  /** @deprecated Prefer soundEffects on the job. */
  soundEffectAssetId?: string | null
  /** @deprecated Prefer soundEffects on the job. */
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
  if (job.soundEffects) return normalizeScreensaverSoundEffects(job.soundEffects)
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
 * Resolve active sound-effect layers for mux.
 * Missing or playlist-recipe files throw; inactive layers are omitted.
 */
export function resolveSoundEffectMixLayers(job: SoundEffectJobFields): ResolvedSoundEffect[] {
  const settings = soundEffectsFromJob(job)
  const active = activeSoundEffectItemsForMix(settings)
  const resolved: ResolvedSoundEffect[] = []
  for (const item of active) {
    if (!item.audioFileId) continue
    const asset = getAudioAsset(item.audioFileId)
    if (!asset) throw new Error(SOUND_EFFECT_MISSING_MESSAGE)
    if (asset.origin === 'looper-plan' || asset.recipe) throw new Error(SOUND_EFFECT_RECIPE_MESSAGE)
    resolved.push({
      path: asset.path,
      volume: item.volume / 100,
      sampleRate: asset.sampleRate || SOUND_EFFECT_MIX_SAMPLE_RATE,
      channels: asset.channels || 2,
    })
  }
  return resolved
}

/** @deprecated Use resolveSoundEffectMixLayers. */
export function resolveSoundEffectMix(job: SoundEffectJobFields): ResolvedSoundEffect | null {
  const layers = resolveSoundEffectMixLayers(job)
  return layers[0] ?? null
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

export function mixPlaylistWithSoundEffects(
  playlistLabel: string,
  sfxLabels: string[],
  durationSec: number,
  outputLabel = 'aout',
): string {
  const labels = [`[${playlistLabel}]`, ...sfxLabels.map((label) => `[${label}]`)].join('')
  return `${labels}amix=inputs=${1 + sfxLabels.length}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95:level=0:latency=0,atrim=0:${n(durationSec)},asetpts=PTS-STARTPTS[${outputLabel}]`
}

export function mixSoundEffectsOnly(
  sfxLabels: string[],
  durationSec: number,
  outputLabel = 'aout',
): string {
  const labels = sfxLabels.map((label) => `[${label}]`).join('')
  return `${labels}amix=inputs=${sfxLabels.length}:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.95:level=0:latency=0,atrim=0:${n(durationSec)},asetpts=PTS-STARTPTS[${outputLabel}]`
}

export function mixPlaylistWithSoundEffect(
  playlistLabel: string,
  sfxLabel: string,
  durationSec: number,
  outputLabel = 'aout',
): string {
  return mixPlaylistWithSoundEffects(playlistLabel, [sfxLabel], durationSec, outputLabel)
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
 * Add looped sound-effect inputs and mix onto the playlist filter output.
 * When no playlist filter is present, active effects become the only audio output.
 */
export function appendLoopedSoundEffects(
  args: string[],
  lines: string[],
  effects: ResolvedSoundEffect[],
  durationSec: number,
  sampleRate: number,
): void {
  if (!effects.length) return
  const rate = sampleRate > 0 ? Math.round(sampleRate) : SOUND_EFFECT_MIX_SAMPLE_RATE
  const sfxLabels: string[] = []
  for (const effect of effects) {
    const index = args.filter((arg) => arg === '-i').length
    args.push('-stream_loop', '-1', '-i', effect.path)
    const label = sfxLabels.length === 0 && effects.length === 1 ? 'sfx' : `sfx${sfxLabels.length}`
    lines.push(soundEffectChain(index, effect.volume, durationSec, rate, label))
    sfxLabels.push(label)
  }
  const hasPlaylist = retargetTrailingLabel(lines, 'aout', 'playlist')
  if (hasPlaylist) {
    lines.push(mixPlaylistWithSoundEffects('playlist', sfxLabels, durationSec, 'aout'))
    return
  }
  if (sfxLabels.length === 1) {
    retargetTrailingLabel(lines, sfxLabels[0] ?? 'sfx', 'aout')
    return
  }
  lines.push(mixSoundEffectsOnly(sfxLabels, durationSec, 'aout'))
}

/** @deprecated Use appendLoopedSoundEffects. */
export function appendLoopedSoundEffect(
  args: string[],
  lines: string[],
  effect: ResolvedSoundEffect,
  durationSec: number,
  sampleRate: number,
): void {
  appendLoopedSoundEffects(args, lines, [effect], durationSec, sampleRate)
}

export function hasActiveSoundEffectLayers(job: SoundEffectJobFields): boolean {
  return resolveSoundEffectMixLayers(job).length > 0
}