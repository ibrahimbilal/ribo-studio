/** Manifest shapes for StoryFlow server-side asset packs (characters, objects, sound FX). */

export const STORYFLOW_CATALOG_KINDS = ['characters', 'objects', 'soundFx'] as const
export type StoryflowCatalogKind = (typeof STORYFLOW_CATALOG_KINDS)[number]

export function isStoryflowCatalogKind(value: string): value is StoryflowCatalogKind {
  return (STORYFLOW_CATALOG_KINDS as readonly string[]).includes(value)
}

export type StoryflowCatalogVisualFormat = 'svg' | 'png'

export interface StoryflowVisualPackLicense {
  spdx?: string
  label?: string
  attributionRequired?: boolean
  monetizable?: boolean
  sourceSite?: string
  sourceUrl?: string
  notes?: string
  [key: string]: unknown
}

/** Photy `characters` pack entry in top-level `characters` array. */
export interface StoryflowPhotyCharacterDefinition {
  id: string
  name: string
  defaultAccent: string
  poses: string[]
}

export interface StoryflowPhotyVisualItemSettings {
  [key: string]: unknown
}

export interface StoryflowPhotyVisualItemBase {
  id: string
  name: string
  category: string
  tags?: string[]
  svg?: string
  png?: string
  width: number
  height: number
  defaultAccent?: string
  license?: StoryflowVisualPackLicense
  settings?: StoryflowPhotyVisualItemSettings
}

/** Photy `characters/manifest.json` item row. */
export interface StoryflowPhotyCharacterCatalogItem extends StoryflowPhotyVisualItemBase {
  accentAttribute?: string
  characterId?: string
  characterName?: string
  pose?: string
}

/** Photy `objects/manifest.json` item row. */
export type StoryflowPhotyObjectCatalogItem = StoryflowPhotyVisualItemBase

export interface StoryflowPhotyCharactersManifest {
  pack: string
  name: string
  category: 'characters'
  version: string
  license?: StoryflowVisualPackLicense
  style?: Record<string, unknown>
  characters?: StoryflowPhotyCharacterDefinition[]
  items: StoryflowPhotyCharacterCatalogItem[]
}

export interface StoryflowPhotyObjectsManifest {
  pack: string
  name: string
  category: 'objects'
  version: string
  license?: StoryflowVisualPackLicense
  style?: Record<string, unknown>
  items: StoryflowPhotyObjectCatalogItem[]
}

export type StoryflowPhotyVisualManifest = StoryflowPhotyCharactersManifest | StoryflowPhotyObjectsManifest

/** @deprecated Legacy visual pack types — use Photy manifest types above. */
export interface StoryflowVisualPackCategory {
  id: string
  label: string
  description?: string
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

export interface StoryflowCatalogPackSummary {
  id: string
  name: string
  version: string
}

export interface StoryflowCatalogListResponse {
  kind: StoryflowCatalogKind
  pack: StoryflowCatalogPackSummary | null
  license?: StoryflowVisualPackLicense
  style?: Record<string, unknown>
  characters?: StoryflowPhotyCharacterDefinition[]
  categories: StoryflowSoundFxKitCategory[]
  items: Array<Record<string, unknown>>
}

/** Stable audio-path key for export mixing when a clip uses `source: 'catalog'`. */
export function storyflowSoundFxCatalogAssetKey(catalogId: string): string {
  return `storyflow-catalog-sfx:${catalogId.trim()}`
}

export function storyflowCatalogItemFilePath(
  kind: 'characters' | 'objects',
  itemId: string,
  format: StoryflowCatalogVisualFormat,
): string {
  const id = encodeURIComponent(itemId.trim())
  return `/api/storyflow/catalog/${kind}/${id}/file?format=${format}`
}

export function pickStoryflowVisualItemAsset(
  item: Pick<StoryflowPhotyVisualItemBase, 'svg' | 'png'>,
  format?: StoryflowCatalogVisualFormat | 'auto',
): StoryflowCatalogVisualFormat | null {
  const want = format ?? 'auto'
  if (want === 'svg') return item.svg ? 'svg' : null
  if (want === 'png') return item.png ? 'png' : null
  if (item.svg) return 'svg'
  if (item.png) return 'png'
  return null
}

export function storyflowVisualItemRelativePath(
  item: Pick<StoryflowPhotyVisualItemBase, 'svg' | 'png'>,
  format?: StoryflowCatalogVisualFormat | 'auto',
): string | null {
  const picked = pickStoryflowVisualItemAsset(item, format)
  if (picked === 'svg') return item.svg ?? null
  if (picked === 'png') return item.png ?? null
  return null
}