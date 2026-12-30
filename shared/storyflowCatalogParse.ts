import {
  canonicalStoryflowVisualCatalogKind,
  type StoryflowCharactersCatalogGroup,
  type StoryflowCatalogKind,
  type StoryflowCatalogLicense,
  type StoryflowCatalogStyle,
  type StoryflowPhotyAnimalCatalogItem,
  type StoryflowPhotyAnimalsManifest,
  type StoryflowPhotyCharacterCatalogItem,
  type StoryflowPhotyCharacterDefinition,
  type StoryflowPhotyCharactersManifest,
  type StoryflowPhotyVisualItemSettings,
  type StoryflowSoundFxAlign,
  type StoryflowSoundFxKitCategory,
  type StoryflowSoundFxKitItem,
  type StoryflowSoundFxKitManifest,
  type StoryflowVisualPackLicense,
} from './storyflowCatalog'

export class StoryflowCatalogManifestError extends Error {
  readonly name = 'StoryflowCatalogManifestError'
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function stringOr(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback
}

function parseTags(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const tags = raw.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.trim()).filter(Boolean)
  return tags.length > 0 ? tags : undefined
}

function parseCatalogLicense(raw: unknown): StoryflowCatalogLicense | undefined {
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw as StoryflowVisualPackLicense
  return undefined
}

function parseCatalogStyle(raw: unknown): StoryflowCatalogStyle | undefined {
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw as Record<string, unknown>
  return undefined
}

function parseSettings(raw: unknown): StoryflowPhotyVisualItemSettings | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  return raw as StoryflowPhotyVisualItemSettings
}

function parseVisualAssetPaths(row: Record<string, unknown>): { svg?: string; png?: string } {
  const svg = stringOr(row.svg)
  const png = stringOr(row.png)
  const legacyFile = stringOr(row.file)
  if (svg || png) {
    return {
      ...(svg ? { svg } : {}),
      ...(png ? { png } : {}),
    }
  }
  if (legacyFile) {
    if (/\.svg$/i.test(legacyFile)) return { svg: legacyFile }
    if (/\.png$/i.test(legacyFile)) return { png: legacyFile }
    return { png: legacyFile }
  }
  return {}
}

function parsePhotyVisualItemBase(row: Record<string, unknown>): StoryflowPhotyAnimalCatalogItem | null {
  const id = stringOr(row.id)
  if (!id) return null
  const assets = parseVisualAssetPaths(row)
  if (!assets.svg && !assets.png) return null
  return {
    id,
    name: stringOr(row.name, id),
    category: stringOr(row.category, 'uncategorized'),
    ...(parseTags(row.tags) ? { tags: parseTags(row.tags) } : {}),
    ...assets,
    width: Math.max(1, Math.round(numberOr(row.width, 512))),
    height: Math.max(1, Math.round(numberOr(row.height, 512))),
    ...(stringOr(row.defaultAccent) ? { defaultAccent: stringOr(row.defaultAccent) } : {}),
    ...(parseCatalogLicense(row.license) ? { license: parseCatalogLicense(row.license) } : {}),
    ...(parseSettings(row.settings) ? { settings: parseSettings(row.settings) } : {}),
  }
}

function parseCharacterDefinition(raw: unknown): StoryflowPhotyCharacterDefinition | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const id = stringOr(row.id)
  if (!id) return null
  const poses: string[] = []
  if (Array.isArray(row.poses)) {
    for (const pose of row.poses) {
      if (typeof pose === 'string' && pose.trim()) poses.push(pose.trim())
      else if (pose && typeof pose === 'object' && typeof (pose as Record<string, unknown>).id === 'string') {
        const poseId = stringOr((pose as Record<string, unknown>).id)
        if (poseId) poses.push(poseId)
      }
    }
  }
  return {
    id,
    name: stringOr(row.name, id),
    defaultAccent: stringOr(row.defaultAccent, '#3b82f6'),
    poses,
  }
}

function parseCharacterCatalogItem(row: Record<string, unknown>): StoryflowPhotyCharacterCatalogItem | null {
  const base = parsePhotyVisualItemBase(row)
  if (!base) return null
  return {
    ...base,
    ...(stringOr(row.accentAttribute) ? { accentAttribute: stringOr(row.accentAttribute) } : {}),
    ...(stringOr(row.characterId) ? { characterId: stringOr(row.characterId) } : {}),
    ...(stringOr(row.characterName) ? { characterName: stringOr(row.characterName) } : {}),
    ...(stringOr(row.pose) ? { pose: stringOr(row.pose) } : {}),
    ...(stringOr(row.group) ? { group: stringOr(row.group) } : {}),
    ...(stringOr(row.groupName) ? { groupName: stringOr(row.groupName) } : {}),
    ...(row.legacy === true ? { legacy: true } : {}),
  }
}

function parseAnimalCatalogItem(row: Record<string, unknown>): StoryflowPhotyAnimalCatalogItem | null {
  const base = parsePhotyVisualItemBase(row)
  if (!base) return null
  return {
    ...base,
    ...(stringOr(row.accentAttribute) ? { accentAttribute: stringOr(row.accentAttribute) } : {}),
    ...(stringOr(row.animalId) ? { animalId: stringOr(row.animalId) } : {}),
    ...(stringOr(row.animalName) ? { animalName: stringOr(row.animalName) } : {}),
    ...(stringOr(row.pose) ? { pose: stringOr(row.pose) } : {}),
    ...(stringOr(row.group) ? { group: stringOr(row.group) } : {}),
    ...(stringOr(row.groupName) ? { groupName: stringOr(row.groupName) } : {}),
    ...(row.legacy === true ? { legacy: true } : {}),
  }
}

function parseCharactersCatalogGroup(raw: unknown): StoryflowCharactersCatalogGroup | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const id = stringOr(row.id)
  if (!id) return null
  const count = Math.max(0, Math.round(numberOr(row.count, 0)))
  const name = stringOr(row.name) || stringOr(row.label) || id
  return {
    id,
    name,
    ...(typeof row.description === 'string' && row.description.trim()
      ? { description: row.description.trim() }
      : {}),
    ...(parseCatalogLicense(row.license) ? { license: parseCatalogLicense(row.license) } : {}),
    ...(stringOr(row.source) ? { source: stringOr(row.source) } : {}),
    count,
  }
}

export function deriveStoryflowCharactersFromItems(
  items: StoryflowPhotyCharacterCatalogItem[],
): StoryflowPhotyCharacterDefinition[] {
  const byCharacterId = new Map<string, StoryflowPhotyCharacterDefinition>()
  for (const item of items) {
    const characterId = stringOr(item.characterId) || item.id
    const pose = stringOr(item.pose)
    const defaultAccent = stringOr(item.defaultAccent, '#3b82f6')
    const characterName = stringOr(item.characterName, characterId)
    const existing = byCharacterId.get(characterId)
    if (!existing) {
      byCharacterId.set(characterId, {
        id: characterId,
        name: characterName,
        defaultAccent,
        poses: pose ? [pose] : [],
      })
      continue
    }
    if (pose && !existing.poses.includes(pose)) existing.poses.push(pose)
    if (!existing.defaultAccent && defaultAccent) existing.defaultAccent = defaultAccent
  }
  return [...byCharacterId.values()]
}

function assertUniqueCharacterItemIds(items: StoryflowPhotyCharacterCatalogItem[]): void {
  const seen = new Set<string>()
  for (const item of items) {
    if (seen.has(item.id)) {
      throw new StoryflowCatalogManifestError(`Storyflow characters manifest: duplicate item id "${item.id}"`)
    }
    seen.add(item.id)
  }
}

function assertUniqueAnimalItemIds(items: StoryflowPhotyAnimalCatalogItem[]): void {
  const seen = new Set<string>()
  for (const item of items) {
    if (seen.has(item.id)) {
      throw new StoryflowCatalogManifestError(`Storyflow animals manifest: duplicate item id "${item.id}"`)
    }
    seen.add(item.id)
  }
}

function parsePhotyPackHeader(data: Record<string, unknown>): {
  pack: string
  name: string
  version: string
  license?: StoryflowCatalogLicense
  style?: StoryflowCatalogStyle
} | null {
  const pack = stringOr(data.pack) || stringOr(data.id)
  const name = stringOr(data.name, 'Pack')
  const version = stringOr(data.version, '1')
  if (!pack) return null
  return {
    pack,
    name,
    version,
    ...(parseCatalogLicense(data.license) ? { license: parseCatalogLicense(data.license) } : {}),
    ...(parseCatalogStyle(data.style) ? { style: parseCatalogStyle(data.style) } : {}),
  }
}

export function parseStoryflowCharactersManifest(raw: unknown): StoryflowPhotyCharactersManifest | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  const header = parsePhotyPackHeader(data)
  if (!header) return null
  const category = stringOr(data.category, 'characters')
  if (category !== 'characters') return null
  const groups: StoryflowCharactersCatalogGroup[] = []
  if (Array.isArray(data.groups)) {
    for (const entry of data.groups) {
      const parsed = parseCharactersCatalogGroup(entry)
      if (parsed) groups.push(parsed)
    }
  }
  const characters: StoryflowPhotyCharacterDefinition[] = []
  if (Array.isArray(data.characters)) {
    for (const entry of data.characters) {
      const parsed = parseCharacterDefinition(entry)
      if (parsed) characters.push(parsed)
    }
  }
  const items: StoryflowPhotyCharacterCatalogItem[] = []
  if (Array.isArray(data.items)) {
    for (const entry of data.items) {
      if (!entry || typeof entry !== 'object') continue
      const parsed = parseCharacterCatalogItem(entry as Record<string, unknown>)
      if (parsed) items.push(parsed)
    }
  }
  assertUniqueCharacterItemIds(items)
  const listableItems = items.filter((item) => !item.legacy)
  const resolvedCharacters =
    characters.length > 0
      ? characters
      : listableItems.length > 0
        ? deriveStoryflowCharactersFromItems(listableItems)
        : []
  return {
    ...header,
    category: 'characters',
    ...(groups.length > 0 ? { groups } : {}),
    ...(resolvedCharacters.length > 0 ? { characters: resolvedCharacters } : {}),
    items,
  }
}

function parseAnimalsManifestCategory(raw: unknown): 'animals' | null {
  const category = stringOr(raw, 'animals')
  if (category === 'animals' || category === 'objects') return 'animals'
  return null
}

export function parseStoryflowAnimalsManifest(raw: unknown): StoryflowPhotyAnimalsManifest | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  const header = parsePhotyPackHeader(data)
  if (!header) return null
  if (parseAnimalsManifestCategory(data.category) !== 'animals') return null
  const groups: StoryflowCharactersCatalogGroup[] = []
  if (Array.isArray(data.groups)) {
    for (const entry of data.groups) {
      const parsed = parseCharactersCatalogGroup(entry)
      if (parsed) groups.push(parsed)
    }
  }
  const items: StoryflowPhotyAnimalCatalogItem[] = []
  if (Array.isArray(data.items)) {
    for (const entry of data.items) {
      if (!entry || typeof entry !== 'object') continue
      const parsed = parseAnimalCatalogItem(entry as Record<string, unknown>)
      if (parsed) items.push(parsed)
    }
  }
  assertUniqueAnimalItemIds(items)
  return {
    ...header,
    category: 'animals',
    ...(groups.length > 0 ? { groups } : {}),
    items,
  }
}

/** @deprecated Use `parseStoryflowAnimalsManifest`. */
export const parseStoryflowObjectsManifest = parseStoryflowAnimalsManifest

export function parseStoryflowVisualPackManifest(
  kind: Extract<StoryflowCatalogKind, 'characters' | 'animals' | 'objects'>,
  raw: unknown,
): StoryflowPhotyCharactersManifest | StoryflowPhotyAnimalsManifest | null {
  const canonical = canonicalStoryflowVisualCatalogKind(kind)
  return canonical === 'characters' ? parseStoryflowCharactersManifest(raw) : parseStoryflowAnimalsManifest(raw)
}

function parseAlign(value: unknown): StoryflowSoundFxAlign {
  return value === 'peak' || value === 'end' ? value : 'start'
}

export function parseStoryflowSoundFxKitManifest(raw: unknown): StoryflowSoundFxKitManifest | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (data.schemaVersion !== 1) return null
  const id = stringOr(data.id)
  const name = stringOr(data.name, 'Sound FX')
  const version = stringOr(data.version, '1')
  const format = stringOr(data.format, 'wav')
  if (!id) return null
  const categories: StoryflowSoundFxKitCategory[] = []
  if (Array.isArray(data.categories)) {
    for (const item of data.categories) {
      if (!item || typeof item !== 'object') continue
      const row = item as Record<string, unknown>
      const catId = stringOr(row.id)
      if (!catId) continue
      categories.push({
        id: catId,
        label: stringOr(row.label, catId),
        ...(typeof row.description === 'string' ? { description: row.description } : {}),
        ...(row.defaultAlign ? { defaultAlign: parseAlign(row.defaultAlign) } : {}),
      })
    }
  }
  const items: StoryflowSoundFxKitItem[] = []
  if (Array.isArray(data.items)) {
    for (const item of data.items) {
      if (!item || typeof item !== 'object') continue
      const row = item as Record<string, unknown>
      const itemId = stringOr(row.id)
      const file = stringOr(row.file)
      const mimeType = stringOr(row.mimeType, 'audio/wav')
      if (!itemId || !file) continue
      const entry: StoryflowSoundFxKitItem = {
        id: itemId,
        name: stringOr(row.name, itemId),
        category: stringOr(row.category, 'uncategorized'),
        file,
        mimeType,
        fileSize: Math.max(0, Math.round(numberOr(row.fileSize, 0))),
        durationSec: Math.max(0, numberOr(row.durationSec, 0)),
        sampleRate: Math.max(1, Math.round(numberOr(row.sampleRate, 48000))),
        channels: Math.max(1, Math.round(numberOr(row.channels, 2))),
        align: parseAlign(row.align),
      }
      if (typeof row.description === 'string') entry.description = row.description
      if (parseTags(row.tags)) entry.tags = parseTags(row.tags)
      if (typeof row.peakDbfs === 'number') entry.peakDbfs = row.peakDbfs
      if (typeof row.peakOffsetSec === 'number') entry.peakOffsetSec = row.peakOffsetSec
      if (typeof row.levelHintDb === 'number') entry.levelHintDb = row.levelHintDb
      if (row.license && typeof row.license === 'object') entry.license = row.license as StoryflowSoundFxKitItem['license']
      items.push(entry)
    }
  }
  return {
    schemaVersion: 1,
    id,
    name,
    version,
    format,
    defaultVolume: Math.min(1.5, Math.max(0, numberOr(data.defaultVolume, 0.45))),
    defaultGainDb: numberOr(data.defaultGainDb, -7),
    categories,
    items,
  }
}