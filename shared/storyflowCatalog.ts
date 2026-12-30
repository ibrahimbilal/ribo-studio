/** Manifest shapes for StoryFlow server-side asset packs (characters, animals, sound FX). */

export const STORYFLOW_CATALOG_KINDS = ['characters', 'animals', 'soundFx'] as const
/** @deprecated Use `animals`. Kept for backward-compatible catalog routes and client fetch until the client rename lands. */
export const STORYFLOW_CATALOG_KIND_OBJECTS_ALIAS = 'objects' as const

export type StoryflowCatalogKind =
  | (typeof STORYFLOW_CATALOG_KINDS)[number]
  | typeof STORYFLOW_CATALOG_KIND_OBJECTS_ALIAS

/** @deprecated Use `StoryflowCatalogKind`. */
export type StoryflowCatalogRouteKind = StoryflowCatalogKind

export function isStoryflowCatalogRouteKind(value: string): value is StoryflowCatalogKind {
  return isStoryflowCatalogKind(value)
}

export function isStoryflowCatalogKind(value: string): value is StoryflowCatalogKind {
  return (
    (STORYFLOW_CATALOG_KINDS as readonly string[]).includes(value) ||
    value === STORYFLOW_CATALOG_KIND_OBJECTS_ALIAS
  )
}

/** Canonical on-disk / primary API catalog kind for a route kind. */
export function canonicalStoryflowVisualCatalogKind(
  kind: StoryflowCatalogKind,
): 'characters' | 'animals' {
  if (kind === STORYFLOW_CATALOG_KIND_OBJECTS_ALIAS || kind === 'animals') return 'animals'
  return 'characters'
}

/** Path segment for catalog file URLs (`/api/storyflow/catalog/<segment>/...`). */
export function storyflowCatalogUrlSegmentForRouteKind(
  kind: StoryflowCatalogKind,
): 'characters' | 'animals' | 'objects' {
  if (kind === STORYFLOW_CATALOG_KIND_OBJECTS_ALIAS) return 'objects'
  if (kind === 'animals') return 'animals'
  return 'characters'
}

export type StoryflowCatalogVisualFormat = 'svg' | 'png'

/** Photy manifests may use a SPDX-style string or a structured license object. */
export type StoryflowCatalogLicense = string | StoryflowVisualPackLicense

/** Photy manifests may use a style token string or a structured style object. */
export type StoryflowCatalogStyle = string | Record<string, unknown>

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

/** Character catalog style tab (e.g. Humaaans, Open Peeps). */
export interface StoryflowCharactersCatalogGroup {
  id: string
  name: string
  description?: string
  license?: StoryflowCatalogLicense
  source?: string
  count: number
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
  license?: StoryflowCatalogLicense
  settings?: StoryflowPhotyVisualItemSettings
}

/** Photy `animals/manifest.json` item row. */
export interface StoryflowPhotyAnimalCatalogItem extends StoryflowPhotyVisualItemBase {
  accentAttribute?: string
  animalId?: string
  animalName?: string
  pose?: string
  group?: string
  groupName?: string
  /** When true, item is kept for file URLs but omitted from catalog list responses. */
  legacy?: boolean
}

/** @deprecated Use `StoryflowPhotyAnimalCatalogItem`. */
export type StoryflowPhotyObjectCatalogItem = StoryflowPhotyAnimalCatalogItem

/** Photy `characters/manifest.json` item row. */
export interface StoryflowPhotyCharacterCatalogItem extends StoryflowPhotyVisualItemBase {
  accentAttribute?: string
  characterId?: string
  characterName?: string
  pose?: string
  group?: string
  groupName?: string
  /** When true, item is kept for file URLs but omitted from catalog list responses. */
  legacy?: boolean
}

export interface StoryflowPhotyCharactersManifest {
  pack: string
  name: string
  category: 'characters'
  version: string
  license?: StoryflowCatalogLicense
  style?: StoryflowCatalogStyle
  characters?: StoryflowPhotyCharacterDefinition[]
  groups?: StoryflowCharactersCatalogGroup[]
  items: StoryflowPhotyCharacterCatalogItem[]
}

export interface StoryflowPhotyAnimalsManifest {
  pack: string
  name: string
  category: 'animals'
  version: string
  license?: StoryflowCatalogLicense
  style?: StoryflowCatalogStyle
  groups?: StoryflowCharactersCatalogGroup[]
  items: StoryflowPhotyAnimalCatalogItem[]
}

/** @deprecated Use `StoryflowPhotyAnimalsManifest`. */
export type StoryflowPhotyObjectsManifest = StoryflowPhotyAnimalsManifest

export type StoryflowPhotyVisualManifest = StoryflowPhotyCharactersManifest | StoryflowPhotyAnimalsManifest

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

export interface StoryflowCatalogVisualListItem {
  id: string
  name: string
  category: string
  tags?: string[]
  width: number
  height: number
  defaultAccent?: string
  license?: StoryflowCatalogLicense
  settings?: StoryflowPhotyVisualItemSettings
  svgUrl?: string
  pngUrl?: string
  accentAttribute?: string
  characterId?: string
  characterName?: string
  animalId?: string
  animalName?: string
  pose?: string
  group?: string
  groupName?: string
}

export interface StoryflowCatalogSoundFxListItem {
  id: string
  name: string
  description?: string
  category: string
  tags?: string[]
  durationSec: number
  mimeType: string
  fileSize: number
  sampleRate: number
  channels: number
  align: StoryflowSoundFxAlign
  peakDbfs?: number
  peakOffsetSec?: number
  levelHintDb?: number
  license?: StoryflowSoundFxKitLicense
  fileUrl: string
  audioUrl: string
}

export type StoryflowCatalogListResponse =
  | {
      kind: 'soundFx'
      pack: StoryflowCatalogPackSummary | null
      defaultVolume?: number
      defaultGainDb?: number
      categories: StoryflowSoundFxKitCategory[]
      items: StoryflowCatalogSoundFxListItem[]
    }
  | {
      kind: 'characters' | 'animals' | typeof STORYFLOW_CATALOG_KIND_OBJECTS_ALIAS
      pack: StoryflowCatalogPackSummary | null
      license?: StoryflowCatalogLicense
      style?: StoryflowCatalogStyle
      characters?: StoryflowPhotyCharacterDefinition[]
      groups?: StoryflowCharactersCatalogGroup[]
      categories: []
      items: StoryflowCatalogVisualListItem[]
    }

export type StoryflowCatalogFileFormatQuery =
  | { kind: 'auto' }
  | { kind: 'format'; format: StoryflowCatalogVisualFormat }
  | { kind: 'invalid' }

/** Stable audio-path key for export mixing when a clip uses `source: 'catalog'`. */
export function storyflowSoundFxCatalogAssetKey(catalogId: string): string {
  return `storyflow-catalog-sfx:${catalogId.trim()}`
}

const ANIMALS_CATALOG_FILE_SEGMENT = 'animals'

export function storyflowCatalogItemFilePath(
  kind: 'characters' | 'animals' | typeof STORYFLOW_CATALOG_KIND_OBJECTS_ALIAS,
  itemId: string,
  format: StoryflowCatalogVisualFormat,
): string {
  const id = encodeURIComponent(itemId.trim())
  const segment = kind === 'characters' ? 'characters' : ANIMALS_CATALOG_FILE_SEGMENT
  return `/api/storyflow/catalog/${segment}/${id}/file?format=${format}`
}

export function storyflowCatalogSoundFxFilePath(itemId: string): string {
  return `/api/storyflow/catalog/soundFx/${encodeURIComponent(itemId.trim())}/file`
}

export function parseCatalogVisualFormatQuery(value: unknown): StoryflowCatalogFileFormatQuery {
  if (value === undefined || value === null || value === '') return { kind: 'auto' }
  if (typeof value !== 'string') return { kind: 'invalid' }
  const normalized = value.trim().toLowerCase()
  if (normalized === 'svg') return { kind: 'format', format: 'svg' }
  if (normalized === 'png') return { kind: 'format', format: 'png' }
  return { kind: 'invalid' }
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