import {
  normalizeSoundEffectCategory,
  SOUND_EFFECT_LIBRARY_CATEGORIES,
  type SoundEffectLibraryCategory,
  type SoundEffectLibraryEntry,
} from './soundEffectLibrary'

/** Bundled ambience beds in `client/src/assets/SFX/` (e.g. `default:sfx-light-rain`). */
export const BUILTIN_SOUND_EFFECT_PREFIX = 'default:sfx-'

const BUILTIN_SOUND_EFFECT_ID = /^default:sfx-[a-z0-9-]+$/i

const SOUND_EFFECT_ASSET_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isBuiltinSoundEffectId(id: string): boolean {
  return BUILTIN_SOUND_EFFECT_ID.test(id)
}

/** Uploaded library UUID or a bundled `default:sfx-*` id. */
export function isSoundEffectAssetId(id: string): boolean {
  return SOUND_EFFECT_ASSET_UUID.test(id) || isBuiltinSoundEffectId(id)
}

export function displayNameFromSoundEffectSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function parseBundledSoundEffectFilename(filename: string): {
  id: string
  category: SoundEffectLibraryCategory
  slug: string
  displayName: string
  assetFilename: string
} | null {
  if (!/\.mp3$/i.test(filename)) return null
  const base = filename.replace(/\.mp3$/i, '')
  const sep = base.indexOf('_')
  if (sep <= 0) return null
  const categoryRaw = base.slice(0, sep)
  const slug = base.slice(sep + 1).trim()
  if (!slug) return null
  const category = normalizeSoundEffectCategory(categoryRaw)
  if (category === 'Other' && categoryRaw !== 'Other') return null
  return {
    id: `${BUILTIN_SOUND_EFFECT_PREFIX}${slug}`,
    category,
    slug,
    displayName: displayNameFromSoundEffectSlug(slug),
    assetFilename: filename,
  }
}

export function compareSoundEffectLibraryEntries(a: SoundEffectLibraryEntry, b: SoundEffectLibraryEntry): number {
  const order = new Map(SOUND_EFFECT_LIBRARY_CATEGORIES.map((cat, index) => [cat, index]))
  const catA = order.get(a.category as SoundEffectLibraryCategory) ?? 99
  const catB = order.get(b.category as SoundEffectLibraryCategory) ?? 99
  if (catA !== catB) return catA - catB
  const bundledA = isBuiltinSoundEffectId(a.id) ? 0 : 1
  const bundledB = isBuiltinSoundEffectId(b.id) ? 0 : 1
  if (bundledA !== bundledB) return bundledA - bundledB
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
}

export function groupSoundEffectLibraryByCategory(
  entries: SoundEffectLibraryEntry[],
): { category: SoundEffectLibraryCategory; entries: SoundEffectLibraryEntry[] }[] {
  const order = new Map(SOUND_EFFECT_LIBRARY_CATEGORIES.map((cat, index) => [cat, index]))
  const buckets = new Map<SoundEffectLibraryCategory, SoundEffectLibraryEntry[]>()
  for (const entry of entries) {
    const category = normalizeSoundEffectCategory(entry.category)
    const list = buckets.get(category) ?? []
    list.push(entry)
    buckets.set(category, list)
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => (order.get(a) ?? 99) - (order.get(b) ?? 99))
    .map(([category, rows]) => ({
      category,
      entries: [...rows].sort((a, b) => compareSoundEffectLibraryEntries(a, b)),
    }))
}