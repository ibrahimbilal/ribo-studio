export const SOUND_EFFECT_LIBRARY_CATEGORIES = [
  'Rain',
  'Fireplace',
  'Nature',
  'Wind',
  'Water',
  'Winter',
  'Ambient',
  'Other',
] as const

export type SoundEffectLibraryCategory = (typeof SOUND_EFFECT_LIBRARY_CATEGORIES)[number]

export interface SoundEffectLibraryEntry {
  id: string
  name: string
  originalFilename: string
  category: SoundEffectLibraryCategory
  tags: string[]
  duration: number
  format: string
  fileSize: number
  bitrate: number
  sampleRate: number
  channels: number
  createdAt: number
  updatedAt: number
  archivedAt?: number | null
}

export interface SoundEffectLibraryPatch {
  name?: string
  category?: string
  tags?: string[]
}

export function normalizeSoundEffectCategory(raw: unknown): SoundEffectLibraryCategory {
  const value = typeof raw === 'string' ? raw.trim() : ''
  return (SOUND_EFFECT_LIBRARY_CATEGORIES as readonly string[]).includes(value)
    ? (value as SoundEffectLibraryCategory)
    : 'Other'
}

export function normalizeSoundEffectTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const tags = new Set<string>()
  for (const tag of raw) {
    if (typeof tag !== 'string') continue
    const trimmed = tag.trim().toLowerCase()
    if (trimmed) tags.add(trimmed.slice(0, 40))
  }
  return [...tags].slice(0, 24)
}

export function soundEffectLibraryMatchesQuery(
  entry: Pick<SoundEffectLibraryEntry, 'name' | 'originalFilename' | 'category' | 'tags'>,
  query: string,
): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  if (entry.name.toLowerCase().includes(q)) return true
  if (entry.originalFilename.toLowerCase().includes(q)) return true
  if (entry.category.toLowerCase().includes(q)) return true
  return entry.tags.some((tag) => tag.includes(q))
}