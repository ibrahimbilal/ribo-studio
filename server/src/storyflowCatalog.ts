import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import {
  canonicalStoryflowVisualCatalogKind,
  isStoryflowCatalogKind,
  parseCatalogVisualFormatQuery,
  pickStoryflowVisualItemAsset,
  storyflowCatalogItemFilePath,
  storyflowCatalogSoundFxFilePath,
  storyflowSoundFxCatalogAssetKey,
  storyflowVisualItemRelativePath,
  type StoryflowCatalogKind,
  type StoryflowCatalogListResponse,
  type StoryflowCatalogSoundFxListItem,
  type StoryflowCatalogVisualFormat,
  type StoryflowCatalogVisualListItem,
  type StoryflowCharactersCatalogGroup,
  type StoryflowPhotyAnimalCatalogItem,
  type StoryflowPhotyAnimalsManifest,
  type StoryflowPhotyCharactersManifest,
  type StoryflowPhotyVisualManifest,
  type StoryflowSoundFxKitManifest,
} from '../../shared/storyflowCatalog'
import {
  StoryflowCatalogManifestError,
  deriveStoryflowCharactersFromItems,
  parseStoryflowSoundFxKitManifest,
  parseStoryflowVisualPackManifest,
} from '../../shared/storyflowCatalogParse'
import { buildStoryflowCharacterCatalogPoseCounts } from '../../shared/storyflowCharacterCatalogPose'
import { sortCharacterCatalogListItems } from '../../shared/storyflowCharacterCatalogSort'
import type { StoryflowDocument } from '../../shared/storyflowProject'
import { soundFxClipAudioKey } from '../../shared/storyflowSoundFx'
import { moduleDir } from './moduleDir'

const defaultStoryflowCatalogRoot = path.resolve(moduleDir(import.meta.url), '../assets/storyflow')

let storyflowCatalogRootOverride: string | null = null

function resolveStoryflowCatalogRoot(): string {
  if (storyflowCatalogRootOverride !== null) return storyflowCatalogRootOverride
  const fromEnv = process.env.STORYFLOW_CATALOG_ROOT?.trim()
  if (fromEnv) return path.resolve(fromEnv)
  return defaultStoryflowCatalogRoot
}

/** Point catalog loading at a directory (tests only). Pass `null` to restore production root. */
export function setStoryflowCatalogRootForTests(dir: string | null): void {
  storyflowCatalogRootOverride = dir === null ? null : path.resolve(dir)
  clearStoryflowCatalogCaches()
}

type StoryflowVisualPackKind = 'characters' | 'animals'

const visualPackCache = new Map<StoryflowVisualPackKind, StoryflowPhotyVisualManifest | null>()
let soundFxKitCache: StoryflowSoundFxKitManifest | null | undefined

export function storyflowCatalogPackRoot(kind: StoryflowCatalogKind): string {
  const storyflowCatalogRoot = resolveStoryflowCatalogRoot()
  if (kind === 'soundFx') return path.join(storyflowCatalogRoot, 'soundFx')
  const canonical = canonicalStoryflowVisualCatalogKind(kind)
  return path.join(storyflowCatalogRoot, canonical)
}

export function resolveStoryflowCatalogRelativeFile(packRoot: string, relativeFile: string): string | null {
  const normalized = relativeFile.replace(/\\/g, '/')
  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) return null
  const trimmed = normalized.replace(/^\/+/, '')
  if (!trimmed || trimmed.includes('..') || path.isAbsolute(trimmed)) return null
  const resolved = path.resolve(packRoot, trimmed)
  const rootResolved = path.resolve(packRoot)
  if (resolved !== rootResolved && !resolved.startsWith(`${rootResolved}${path.sep}`)) return null
  return resolved
}

async function readJsonFile(filePath: string): Promise<unknown> {
  const raw = await readFile(filePath, 'utf8')
  return JSON.parse(raw) as unknown
}

export async function loadStoryflowVisualPack(
  kind: Extract<StoryflowCatalogKind, 'characters' | 'animals'>,
): Promise<StoryflowPhotyVisualManifest | null> {
  const canonical = canonicalStoryflowVisualCatalogKind(kind)
  if (visualPackCache.has(canonical)) return visualPackCache.get(canonical) ?? null
  const packRoot = storyflowCatalogPackRoot(kind)
  const manifestPath = path.join(packRoot, 'manifest.json')
  let manifest: StoryflowPhotyVisualManifest | null = null
  try {
    manifest = parseStoryflowVisualPackManifest(kind, await readJsonFile(manifestPath))
  } catch (error) {
    if (error instanceof StoryflowCatalogManifestError) throw error
    manifest = null
  }
  visualPackCache.set(canonical, manifest)
  return manifest
}

export async function loadStoryflowSoundFxKit(): Promise<StoryflowSoundFxKitManifest | null> {
  if (soundFxKitCache !== undefined) return soundFxKitCache
  const packRoot = storyflowCatalogPackRoot('soundFx')
  const kitPath = path.join(packRoot, 'kit.json')
  try {
    soundFxKitCache = parseStoryflowSoundFxKitManifest(await readJsonFile(kitPath))
  } catch {
    soundFxKitCache = null
  }
  return soundFxKitCache
}

export function clearStoryflowCatalogCaches(): void {
  visualPackCache.clear()
  soundFxKitCache = undefined
}

export function mimeTypeForCatalogVisualFormat(format: StoryflowCatalogVisualFormat): string {
  return format === 'svg' ? 'image/svg+xml' : 'image/png'
}

export function resolveCatalogFileFormatQuery(
  kind: StoryflowCatalogKind,
  formatQuery: unknown,
):
  | { ok: true; format: StoryflowCatalogVisualFormat | 'auto' }
  | { ok: false; status: 400; error: string } {
  const hasFormatQuery = formatQuery !== undefined && formatQuery !== null && formatQuery !== ''
  if (kind === 'soundFx') {
    if (hasFormatQuery) {
      return {
        ok: false,
        status: 400,
        error: 'Sound FX catalog files do not accept a format query.',
      }
    }
    return { ok: true, format: 'auto' }
  }
  const parsed = parseCatalogVisualFormatQuery(formatQuery)
  if (parsed.kind === 'invalid') {
    return {
      ok: false,
      status: 400,
      error: 'Unsupported catalog file format. Use svg or png.',
    }
  }
  return {
    ok: true,
    format: parsed.kind === 'format' ? parsed.format : 'auto',
  }
}

export function listStoryflowCatalogItemFile(
  kind: StoryflowCatalogKind,
  itemId: string,
  options: { format?: StoryflowCatalogVisualFormat | 'auto' } = {},
): Promise<{ filePath: string; mimeType: string } | null> {
  if (!isStoryflowCatalogKind(kind)) return Promise.resolve(null)
  if (kind === 'soundFx') {
    return (async () => {
      const kit = await loadStoryflowSoundFxKit()
      const item = kit?.items.find((row) => row.id === itemId)
      if (!item) return null
      const filePath = resolveStoryflowCatalogRelativeFile(storyflowCatalogPackRoot(kind), item.file)
      if (!filePath) return null
      try {
        await stat(filePath)
      } catch {
        return null
      }
      return { filePath, mimeType: item.mimeType }
    })()
  }
  return (async () => {
    const pack = await loadStoryflowVisualPack(kind)
    const item = pack?.items.find((row) => row.id === itemId)
    if (!item) return null
    const picked = pickStoryflowVisualItemAsset(item, options.format ?? 'auto')
    if (!picked) return null
    const relative = storyflowVisualItemRelativePath(item, picked)
    if (!relative) return null
    const filePath = resolveStoryflowCatalogRelativeFile(storyflowCatalogPackRoot(kind), relative)
    if (!filePath) return null
    try {
      await stat(filePath)
      return { filePath, mimeType: mimeTypeForCatalogVisualFormat(picked) }
    } catch {
      return null
    }
  })()
}

export async function resolveStoryflowCatalogAudioForExport(
  doc: StoryflowDocument,
): Promise<{ audioPaths: Record<string, string>; audioDurations: Record<string, number> }> {
  const audioPaths: Record<string, string> = {}
  const audioDurations: Record<string, number> = {}
  const kit = await loadStoryflowSoundFxKit()
  for (const clip of doc.soundFxClips ?? []) {
    if (clip.source !== 'catalog' || !clip.catalogId) continue
    const key = soundFxClipAudioKey(clip)
    if (!key || audioPaths[key]) continue
    const item = kit?.items.find((row) => row.id === clip.catalogId)
    if (!item) continue
    const filePath = resolveStoryflowCatalogRelativeFile(storyflowCatalogPackRoot('soundFx'), item.file)
    if (!filePath) continue
    try {
      await stat(filePath)
    } catch {
      continue
    }
    audioPaths[key] = filePath
    audioDurations[key] = item.durationSec
  }
  return { audioPaths, audioDurations }
}

function mapPhotyVisualListItem(
  item: StoryflowPhotyVisualManifest['items'][number],
): StoryflowCatalogVisualListItem {
  const base: StoryflowCatalogVisualListItem = {
    id: item.id,
    name: item.name,
    category: item.category,
    tags: item.tags,
    width: item.width,
    height: item.height,
    defaultAccent: item.defaultAccent,
    license: item.license,
    settings: item.settings,
  }
  if (item.svg) base.svgUrl = storyflowCatalogItemFilePath('animals', item.id, 'svg')
  if (item.png) base.pngUrl = storyflowCatalogItemFilePath('animals', item.id, 'png')
  return base
}

function mapPhotyCharacterListItem(
  item: StoryflowPhotyCharactersManifest['items'][number],
): StoryflowCatalogVisualListItem {
  const base = mapPhotyVisualListItem(item)
  if (item.svg) base.svgUrl = storyflowCatalogItemFilePath('characters', item.id, 'svg')
  if (item.png) base.pngUrl = storyflowCatalogItemFilePath('characters', item.id, 'png')
  base.accentAttribute = item.accentAttribute
  base.characterId = item.characterId
  base.characterName = item.characterName
  base.pose = item.pose
  if (item.group) base.group = item.group
  if (item.groupName) base.groupName = item.groupName
  if (item.legacy) base.legacy = true
  return base
}

function mapPhotyAnimalListItem(item: StoryflowPhotyAnimalCatalogItem): StoryflowCatalogVisualListItem {
  const base = mapPhotyVisualListItem(item)
  if (item.accentAttribute) base.accentAttribute = item.accentAttribute
  if (item.animalId) base.animalId = item.animalId
  if (item.animalName) base.animalName = item.animalName
  if (item.pose) base.pose = item.pose
  if (item.group) base.group = item.group
  if (item.groupName) base.groupName = item.groupName
  if (item.legacy) base.legacy = true
  return base
}

/** Non-legacy items only (picker pools and group counts). */
export function storyflowCharacterCatalogListItems(
  pack: StoryflowPhotyCharactersManifest,
): StoryflowPhotyCharactersManifest['items'] {
  return pack.items.filter((item) => !item.legacy)
}

function storyflowAnimalCatalogPickerItems(
  pack: StoryflowPhotyAnimalsManifest,
): StoryflowPhotyAnimalCatalogItem[] {
  return pack.items.filter((item) => !item.legacy)
}

function buildCharactersCatalogGroups(
  pack: { groups?: StoryflowCharactersCatalogGroup[] },
  listItems: Array<{ group?: string }>,
): StoryflowCharactersCatalogGroup[] | undefined {
  if (!pack.groups?.length) return undefined
  const countByGroup = new Map<string, number>()
  for (const item of listItems) {
    const groupId = item.group?.trim()
    if (!groupId) continue
    countByGroup.set(groupId, (countByGroup.get(groupId) ?? 0) + 1)
  }
  return pack.groups.map((group) => ({
    ...group,
    count: countByGroup.get(group.id) ?? group.count,
  }))
}

function mapSoundFxListItem(item: StoryflowSoundFxKitManifest['items'][number]): StoryflowCatalogSoundFxListItem {
  const fileUrl = storyflowCatalogSoundFxFilePath(item.id)
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    category: item.category,
    tags: item.tags,
    durationSec: item.durationSec,
    mimeType: item.mimeType,
    fileSize: item.fileSize,
    sampleRate: item.sampleRate,
    channels: item.channels,
    align: item.align,
    peakDbfs: item.peakDbfs,
    peakOffsetSec: item.peakOffsetSec,
    levelHintDb: item.levelHintDb,
    license: item.license,
    fileUrl,
    audioUrl: fileUrl,
  }
}

export async function storyflowCatalogListResponse(kind: StoryflowCatalogKind): Promise<StoryflowCatalogListResponse> {
  if (kind === 'soundFx') {
    const kit = await loadStoryflowSoundFxKit()
    if (!kit) {
      return { kind, pack: null, categories: [], items: [] }
    }
    return {
      kind,
      pack: { id: kit.id, name: kit.name, version: kit.version },
      defaultVolume: kit.defaultVolume,
      defaultGainDb: kit.defaultGainDb,
      categories: kit.categories,
      items: kit.items.map((item) => mapSoundFxListItem(item)),
    }
  }
  const pack = await loadStoryflowVisualPack(kind)
  if (!pack) return { kind, pack: null, categories: [], items: [] }
  const characterPack = pack.category === 'characters' ? pack : null
  const animalPack = pack.category === 'animals' ? (pack as StoryflowPhotyAnimalsManifest) : null
  const pickerCharacterItems = characterPack ? storyflowCharacterCatalogListItems(characterPack) : null
  const pickerAnimalItems = animalPack ? storyflowAnimalCatalogPickerItems(animalPack) : null
  const allVisualItems = characterPack?.items ?? animalPack?.items ?? pack.items
  const response: Extract<StoryflowCatalogListResponse, { kind: 'characters' | 'animals' }> = {
    kind,
    pack: { id: pack.pack, name: pack.name, version: pack.version },
    categories: [],
    items: allVisualItems.map((item) =>
      characterPack
        ? mapPhotyCharacterListItem(item as StoryflowPhotyCharactersManifest['items'][number])
        : mapPhotyAnimalListItem(item as StoryflowPhotyAnimalCatalogItem),
    ),
  }
  if (pack.license !== undefined) response.license = pack.license
  if (pack.style !== undefined) response.style = pack.style
  if (characterPack) {
    response.items = sortCharacterCatalogListItems(response.items)
    if (characterPack.characters?.length) response.characters = characterPack.characters
    else if (pickerCharacterItems!.length > 0) {
      response.characters = deriveStoryflowCharactersFromItems(pickerCharacterItems!)
    }
    const groups = buildCharactersCatalogGroups(characterPack, pickerCharacterItems!)
    if (groups?.length) response.groups = groups
    const poses = buildStoryflowCharacterCatalogPoseCounts(response.items)
    if (poses.length > 0) response.poses = poses
  }
  if (animalPack?.groups?.length && pickerAnimalItems) {
    const groups = buildCharactersCatalogGroups(animalPack, pickerAnimalItems)
    if (groups?.length) response.groups = groups
  }
  return response
}

export { storyflowSoundFxCatalogAssetKey }