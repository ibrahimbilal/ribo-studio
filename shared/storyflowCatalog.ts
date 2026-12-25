/** Manifest shapes for StoryFlow server-side asset packs (characters, objects, sound FX). */

export const STORYFLOW_CATALOG_KINDS = ['characters', 'objects', 'soundFx'] as const
export type StoryflowCatalogKind = (typeof STORYFLOW_CATALOG_KINDS)[number]

export function isStoryflowCatalogKind(value: string): value is StoryflowCatalogKind {
  return (STORYFLOW_CATALOG_KINDS as readonly string[]).includes(value)
}

export interface StoryflowVisualPackCategory {
  id: string
  label: string
  description?: string
}

export interface StoryflowVisualPackLicense {
  spdx?: string
  label?: string
  attributionRequired?: boolean
  monetizable?: boolean
  sourceSite?: string
  sourceUrl?: string
  notes?: string
}

export interface StoryflowCharacterPoseVariant {
  id: string
  label: string
  file: string
}

export interface StoryflowVisualPackItem {
  id: string
  name: string
  description?: string
  category: string
  tags?: string[]
  file: string
  /** Character packs: alternate pose files (fallback to `file` when pose missing). */
  poses?: StoryflowCharacterPoseVariant[]
  license?: StoryflowVisualPackLicense
}

export interface StoryflowVisualPackManifest {
  schemaVersion: number
  id: string
  name: string
  version: string
  categories: StoryflowVisualPackCategory[]
  items: StoryflowVisualPackItem[]
}

/** Soeffy StoryFlow SFX kit (`kit.json` at pack root). */
export type StoryflowSoundFxAlign = 'start' | 'peak' | 'end'

export interface StoryflowSoundFxKitCategory {
  id: string
  label: string
  description?: string
  defaultAlign?: StoryflowSoundFxAlign
}

export interface StoryflowSoundFxKitLicense {
  spdx?: string
  label?: string
  attributionRequired?: boolean
  monetizable?: boolean
  sourceSite?: string
  sourceUrl?: string
  notes?: string
}

export interface StoryflowSoundFxKitItem {
  id: string
  name: string
  description?: string
  category: string
  tags?: string[]
  /** Relative to the kit root directory (e.g. `sfx/pop-01.wav`). */
  file: string
  mimeType: string
  fileSize: number
  durationSec: number
  sampleRate: number
  channels: number
  peakDbfs?: number
  peakOffsetSec?: number
  align: StoryflowSoundFxAlign
  levelHintDb?: number
  license?: StoryflowSoundFxKitLicense
}

export interface StoryflowSoundFxKitManifest {
  schemaVersion: number
  id: string
  name: string
  version: string
  format: string
  defaultVolume: number
  defaultGainDb: number
  categories: StoryflowSoundFxKitCategory[]
  items: StoryflowSoundFxKitItem[]
}

export interface StoryflowCatalogListResponse {
  kind: StoryflowCatalogKind
  pack: { id: string; name: string; version: string } | null
  categories: StoryflowVisualPackCategory[] | StoryflowSoundFxKitCategory[]
  items: Array<Record<string, unknown>>
}

/** Stable audio-path key for export mixing when a clip uses `source: 'catalog'`. */
export function storyflowSoundFxCatalogAssetKey(catalogId: string): string {
  return `storyflow-catalog-sfx:${catalogId.trim()}`
}