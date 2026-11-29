import { audioChannelLabel } from '@shared/audioLooperChannels'
import { formatBytes, formatClock } from './format'

export interface AudioTechnicalMetaInput {
  bitrate?: number | null
  sampleRate?: number | null
  channels?: number | null
  channelLayout?: string | null
  durationSec?: number | null
  fileSize?: number | null
}

export function estimateBitrateKbpsFromSize(fileSize: number, durationSec: number): number | null {
  if (fileSize <= 0 || durationSec <= 0) return null
  const bps = (fileSize * 8) / durationSec
  return Math.max(1, Math.round(bps / 1000))
}

/** Match Audio Looper track cards: bitrate · sample rate · channels · duration · size. */
export function formatAudioTechnicalMetaLine(input: AudioTechnicalMetaInput): string {
  const parts: string[] = []
  let kbps: number | null = null
  if (input.bitrate != null && input.bitrate > 0) {
    kbps = Math.max(1, Math.round(input.bitrate / 1000))
  } else if (input.fileSize != null && input.durationSec != null) {
    kbps = estimateBitrateKbpsFromSize(input.fileSize, input.durationSec)
  }
  if (kbps != null) parts.push(`${kbps} kbps`)

  if (input.sampleRate != null && input.sampleRate > 0) {
    const hz = Math.round(input.sampleRate)
    parts.push(hz % 1000 === 0 ? `${hz / 1000} kHz` : `${(hz / 1000).toFixed(1)} kHz`)
  }

  const channels = audioChannelLabel(input.channels, input.channelLayout)
  if (channels) parts.push(channels)

  if (input.durationSec != null && input.durationSec > 0) parts.push(formatClock(input.durationSec))
  if (input.fileSize != null && input.fileSize > 0) parts.push(formatBytes(input.fileSize))

  return parts.join(' · ')
}