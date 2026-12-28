import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'

/** Default style group for Alex & Maya and legacy rows without `group`. */
export const STORYFLOW_CHARACTER_CATALOG_STARTER_GROUP = 'starter'

/** Stable tab order for known CC0 character style packs. */
export const STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER = [
  STORYFLOW_CHARACTER_CATALOG_STARTER_GROUP,
  'humaaans',
  'open-peeps',
  'open-doodles',
  'lorelei',
  'notionists',
  'kenney-toon',
] as const

export type StoryflowCharacterCatalogKnownGroup =
  (typeof STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER)[number]

const GROUP_LABELS: Record<string, string> = {
  [STORYFLOW_CHARACTER_CATALOG_STARTER_GROUP]: 'Alex & Maya',
  humaaans: 'Humaaans',
  'open-peeps': 'Open Peeps',
  'open-doodles': 'Open Doodles',
  lorelei: 'Lorelei',
  notionists: 'Notionists',
  'kenney-toon': 'Kenney Toon',
}

const ORDER_INDEX = new Map<string, number>(
  STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER.map((id, index) => [id, index]),
)

export function resolveCharacterCatalogItemGroup(
  item: Pick<StoryflowCatalogVisualListItem, 'group'>,
): string {
  const raw = item.group?.trim()
  return raw || STORYFLOW_CHARACTER_CATALOG_STARTER_GROUP
}

function titleCaseGroupSegment(segment: string): string {
  if (!segment) return segment
  return segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase()
}

/** Human-readable label for a style `group` id (known packs or title-cased unknown). */
export function characterCatalogGroupLabel(group: string): string {
  const key = group.trim()
  const known = GROUP_LABELS[key]
  if (known) return known
  return key
    .split(/[-_]+/)
    .filter(Boolean)
    .map(titleCaseGroupSegment)
    .join(' ')
}

export function compareCharacterCatalogStyleGroups(a: string, b: string): number {
  const ai = ORDER_INDEX.get(a)
  const bi = ORDER_INDEX.get(b)
  if (ai !== undefined && bi !== undefined) return ai - bi
  if (ai !== undefined) return -1
  if (bi !== undefined) return 1
  return a.localeCompare(b)
}

/** Distinct style groups present in `items`, in stable display order. */
export function orderedCharacterCatalogStyleGroups(
  items: readonly Pick<StoryflowCatalogVisualListItem, 'group'>[],
): string[] {
  const distinct = new Set<string>()
  for (const item of items) {
    distinct.add(resolveCharacterCatalogItemGroup(item))
  }
  return [...distinct].sort(compareCharacterCatalogStyleGroups)
}

export function filterCharacterCatalogItemsByStyleGroup(
  items: readonly StoryflowCatalogVisualListItem[],
  group: string,
): StoryflowCatalogVisualListItem[] {
  const want = group.trim()
  return items.filter((item) => resolveCharacterCatalogItemGroup(item) === want)
}