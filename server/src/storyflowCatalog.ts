import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import {
  isStoryflowCatalogKind,
  storyflowSoundFxCatalogAssetKey,
  type StoryflowCatalogKind,
  type StoryflowSoundFxKitManifest,
  type StoryflowVisualPackManifest,
} from '../../shared/storyflowCatalog'
import {
  parseStoryflowSoundFxKitManifest,
  parseStoryflowVisualPackManifest,
} from '../../shared/storyflowCatalogParse'
import type { StoryflowDocument } from '../../shared/storyflowProject'
import { soundFxClipAudioKey } from '../../shared/storyflowSoundFx'
import { moduleDir } from './moduleDir'

const storyflowCatalogRoot = path.resolve(moduleDir(import.meta.url), '../assets/storyflow')

const visualPackCache = new Map<StoryflowCatalogKind, StoryflowVisualPackManifest | null>()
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

export async function loadStoryflowVisualPack(kind: 'characters' | 'objects'): Promise<StoryflowVisualPackManifest | null> {
  if (visualPackCache.has(kind)) return visualPackCache.get(kind) ?? null
  const packRoot = storyflowCatalogPackRoot(kind)
  const manifestPath = path.join(packRoot, 'manifest.json')
  let manifest: StoryflowVisualPackManifest | null = null
  try {
    const parsed = parseStoryflowVisualPackManifest(await readJsonFile(manifestPath))
    manifest = parsed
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

export function listStoryflowCatalogItemFile(
  kind: StoryflowCatalogKind,
  itemId: string,
  poseId?: string,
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
    let relative = item.file
    if (poseId && item.poses?.length) {
      const pose = item.poses.find((row) => row.id === poseId)
      if (pose?.file) relative = pose.file
    }
    const filePath = resolveStoryflowCatalogRelativeFile(storyflowCatalogPackRoot(kind), relative)
    if (!filePath) return null
    try {
      await stat(filePath)
      return { filePath, mimeType: mimeFromPath(filePath) }
    } catch {
      return null
    }
  })()
}

function mimeFromPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  if (ext === '.png') return 'image/png'
  if (ext === '.webp') return 'image/webp'
  if (ext === '.svg') return 'image/svg+xml'
  if (ext === '.wav') return 'audio/wav'
  if (ext === '.mp3') return 'audio/mpeg'
  return 'application/octet-stream'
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

export function storyflowCatalogListPayload(
  kind: StoryflowCatalogKind,
  pack: { id: string; name: string; version: string } | null,
  categories: unknown[],
  items: unknown[],
) {
  return { kind, pack, categories, items }
}

export async function storyflowCatalogListResponse(kind: StoryflowCatalogKind) {
  if (kind === 'soundFx') {
    const kit = await loadStoryflowSoundFxKit()
    if (!kit) {
      return storyflowCatalogListPayload(kind, null, [], [])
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
    return storyflowCatalogListPayload(
      kind,
      { id: kit.id, name: kit.name, version: kit.version },
      kit.categories,
      items,
    )
  }
  const pack = await loadStoryflowVisualPack(kind)
  if (!pack) return storyflowCatalogListPayload(kind, null, [], [])
  const items = pack.items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    category: item.category,
    tags: item.tags,
    poses: item.poses?.map((pose) => ({ id: pose.id, label: pose.label })),
    license: item.license,
  }))
  return storyflowCatalogListPayload(
    kind,
    { id: pack.id, name: pack.name, version: pack.version },
    pack.categories,
    items,
  )
}

export { storyflowSoundFxCatalogAssetKey }