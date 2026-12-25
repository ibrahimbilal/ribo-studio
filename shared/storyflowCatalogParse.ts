import type {
  StoryflowSoundFxAlign,
  StoryflowSoundFxKitCategory,
  StoryflowSoundFxKitItem,
  StoryflowSoundFxKitManifest,
  StoryflowVisualPackCategory,
  StoryflowVisualPackItem,
  StoryflowVisualPackManifest,
} from './storyflowCatalog'

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function stringOr(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback
}

function parseAlign(value: unknown): StoryflowSoundFxAlign {
  return value === 'peak' || value === 'end' ? value : 'start'
}

export function parseStoryflowVisualPackManifest(raw: unknown): StoryflowVisualPackManifest | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (typeof data.schemaVersion !== 'number') return null
  const id = stringOr(data.id)
  const name = stringOr(data.name, 'Pack')
  const version = stringOr(data.version, '1')
  if (!id) return null
  const categories: StoryflowVisualPackCategory[] = []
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
      })
    }
  }
  const items: StoryflowVisualPackItem[] = []
  if (Array.isArray(data.items)) {
    for (const item of data.items) {
      if (!item || typeof item !== 'object') continue
      const row = item as Record<string, unknown>
      const itemId = stringOr(row.id)
      const file = stringOr(row.file)
      if (!itemId || !file) continue
      const entry: StoryflowVisualPackItem = {
        id: itemId,
        name: stringOr(row.name, itemId),
        category: stringOr(row.category, 'uncategorized'),
        file,
      }
      if (typeof row.description === 'string') entry.description = row.description
      if (Array.isArray(row.tags)) {
        entry.tags = row.tags.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.trim()).filter(Boolean)
      }
      if (row.license && typeof row.license === 'object') entry.license = row.license as StoryflowVisualPackItem['license']
      if (Array.isArray(row.poses)) {
        const poses = []
        for (const pose of row.poses) {
          if (!pose || typeof pose !== 'object') continue
          const p = pose as Record<string, unknown>
          const poseId = stringOr(p.id)
          const poseFile = stringOr(p.file)
          if (!poseId || !poseFile) continue
          poses.push({ id: poseId, label: stringOr(p.label, poseId), file: poseFile })
        }
        if (poses.length > 0) entry.poses = poses
      }
      items.push(entry)
    }
  }
  return { schemaVersion: data.schemaVersion, id, name, version, categories, items }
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
      if (Array.isArray(row.tags)) {
        entry.tags = row.tags.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.trim()).filter(Boolean)
      }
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