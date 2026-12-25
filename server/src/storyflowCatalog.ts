import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import {
  isStoryflowCatalogKind,
  pickStoryflowVisualItemAsset,
  storyflowCatalogItemFilePath,
  storyflowSoundFxCatalogAssetKey,
  storyflowVisualItemRelativePath,
  type StoryflowCatalogKind,
  type StoryflowCatalogVisualFormat,
  type StoryflowPhotyCharactersManifest,
  type StoryflowPhotyVisualManifest,
  type StoryflowSoundFxKitManifest,
} from '../../shared/storyflowCatalog'
import {
  parseStoryflowSoundFxKitManifest,
  parseStoryflowVisualPackManifest,
} from '../../shared/storyflowCatalogParse'
import type { StoryflowDocument } from '../../shared/storyflowProject'
import { soundFxClipAudioKey } from '../../shared/storyflowSoundFx'
import { moduleDir } from './moduleDir'

const storyflowCatalogRoot = path.resolve(moduleDir(import.meta.url), '../assets/storyflow')

const visualPackCache = new Map<'characters' | 'objects', StoryflowPhotyVisualManifest | null>()
let soundFxKitCache: StoryflowSoundFxKitManifest | null | undefined

export function storyflowCatalogPackRoot(kind: StoryflowCatalogKind): string {
  return path.join(storyflowCatalogRoot, kind)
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
  kind: 'characters' | 'objects',
): Promise<StoryflowPhotyVisualManifest | null> {
  if (visualPackCache.has(kind)) return visualPackCache.get(kind) ?? null
  const packRoot = storyflowCatalogPackRoot(kind)
  const manifestPath = path.join(packRoot, 'manifest.json')
  let manifest: StoryflowPhotyVisualManifest | null = null
  try {
    manifest = parseStoryflowVisualPackManifest(kind, await readJsonFile(manifestPath))
  } catch {
    manifest = null
  }
  visualPackCache.set(kind, manifest)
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

function parseVisualFormatQuery(value: unknown): StoryflowCatalogVisualFormat | 'auto' {
  if (value === 'png') return 'png'
  if (value === 'svg') return 'svg'
  return 'auto'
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

function mapPhotyVisualListItem(kind: 'characters' | 'objects', item: StoryflowPhotyVisualManifest['items'][number]) {
  const base: Record<string, unknown> = {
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
  if (item.svg) base.svgUrl = storyflowCatalogItemFilePath(kind, item.id, 'svg')
  if (item.png) base.pngUrl = storyflowCatalogItemFilePath(kind, item.id, 'png')
  if ('accentAttribute' in item) {
    const row = item as StoryflowPhotyCharactersManifest['items'][number]
    base.accentAttribute = row.accentAttribute
    base.characterId = row.characterId
    base.characterName = row.characterName
    base.pose = row.pose
  }
  return base
}

export async function storyflowCatalogListResponse(kind: StoryflowCatalogKind) {
  if (kind === 'soundFx') {
    const kit = await loadStoryflowSoundFxKit()
    if (!kit) {
      return { kind, pack: null, categories: [], items: [] }
    }
    const items = kit.items.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      category: item.category,
      tags: item.tags,
      durationSec: item.durationSec,
      mimeType: item.mimeType,
      align: item.align,
      levelHintDb: item.levelHintDb,
      license: item.license,
    }))
    return {
      kind,
      pack: { id: kit.id, name: kit.name, version: kit.version },
      categories: kit.categories,
      items,
    }
  }
  const pack = await loadStoryflowVisualPack(kind)
  if (!pack) return { kind, pack: null, categories: [], items: [] }
  const items = pack.items.map((item) => mapPhotyVisualListItem(kind, item))
  const payload: Record<string, unknown> = {
    kind,
    pack: { id: pack.pack, name: pack.name, version: pack.version },
    categories: [],
    items,
  }
  if (pack.license) payload.license = pack.license
  if (pack.style) payload.style = pack.style
  if (kind === 'characters' && pack.category === 'characters' && pack.characters?.length) {
    payload.characters = pack.characters
  }
  return payload
}

export { storyflowSoundFxCatalogAssetKey, parseVisualFormatQuery }