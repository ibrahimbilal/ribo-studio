import type { ScreensaverSoundEffectItem } from '@shared/screensaverSoundEffects'
import type { SoundEffectLibraryEntry } from '../../../lib/api'
import { formatAudioTechnicalMetaLine } from '../../../lib/audioTechnicalMeta'
import { audioFormatKey } from '../../../lib/media'
import { formatBytes, formatClock } from '../../../lib/format'
import type { SoundEffectEntryRuntime } from './soundEffectLayerRuntime'

export interface SoundEffectCardMeta {
  originalFilename: string
  fileSize: number
  duration: number
  format: string
  createdAt: number | null
  bitrate: number
  sampleRate: number
  channels: number
}

export type SoundEffectDetailLabels = {
  file: string
  size: string
  duration: string
  format: string
  uploaded: string
}

export function soundEffectCardMetaFromLibrary(entry: SoundEffectLibraryEntry): SoundEffectCardMeta {
  return {
    originalFilename: entry.originalFilename,
    fileSize: entry.fileSize,
    duration: entry.duration,
    format: entry.format,
    createdAt: entry.createdAt > 0 ? entry.createdAt : null,
    bitrate: entry.bitrate,
    sampleRate: entry.sampleRate,
    channels: entry.channels,
  }
}

export function soundEffectCardMetaFromLayer(
  item: ScreensaverSoundEffectItem,
  runtime: SoundEffectEntryRuntime | null,
  libraryEntry: SoundEffectLibraryEntry | null,
): SoundEffectCardMeta | null {
  if (libraryEntry) return soundEffectCardMetaFromLibrary(libraryEntry)
  if (!item.audioFileId && !item.fileName) return null
  const name = item.fileName ?? ''
  const fileSize = runtime?.fileSize ?? 0
  const duration = runtime?.durationSec ?? 0
  if (!name && fileSize <= 0 && duration <= 0) return null
  return {
    originalFilename: name,
    fileSize,
    duration,
    format: name ? audioFormatKey(name) : '',
    createdAt: null,
    bitrate: runtime?.bitrate ?? 0,
    sampleRate: runtime?.sampleRate ?? 0,
    channels: runtime?.channels ?? 0,
  }
}

export function soundEffectCardMetaLine(meta: SoundEffectCardMeta): string {
  return formatAudioTechnicalMetaLine({
    bitrate: meta.bitrate,
    sampleRate: meta.sampleRate,
    channels: meta.channels,
    durationSec: meta.duration,
    fileSize: meta.fileSize,
  })
}

export function soundEffectCardDetailLines(meta: SoundEffectCardMeta, labels: SoundEffectDetailLabels): string[] {
  const lines = [
    `${labels.file}: ${meta.originalFilename}`,
    `${labels.size}: ${formatBytes(meta.fileSize)}`,
    `${labels.duration}: ${formatClock(meta.duration)}`,
    `${labels.format}: ${meta.format.toUpperCase()}`,
  ]
  if (meta.createdAt != null && meta.createdAt > 0) {
    lines.push(`${labels.uploaded}: ${new Date(meta.createdAt).toLocaleString()}`)
  }
  const technical = soundEffectCardMetaLine(meta)
  if (technical) lines.push(technical)
  return lines
}

export function joinDetailTooltip(lines: string[]): string {
  return lines.join('\n')
}

/** @deprecated Use soundEffectCardMetaFromLibrary + soundEffectCardMetaLine */
export function soundEffectLibraryMetaLine(entry: SoundEffectLibraryEntry): string {
  return soundEffectCardMetaLine(soundEffectCardMetaFromLibrary(entry))
}

/** @deprecated Use soundEffectCardMetaFromLibrary + soundEffectCardDetailLines */
export function soundEffectLibraryDetailLines(entry: SoundEffectLibraryEntry, labels: SoundEffectDetailLabels): string[] {
  return soundEffectCardDetailLines(soundEffectCardMetaFromLibrary(entry), labels)
}