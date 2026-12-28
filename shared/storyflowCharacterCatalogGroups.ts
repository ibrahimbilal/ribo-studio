import type {
  StoryflowCatalogCharacterStyleGroup,
  StoryflowCatalogVisualListItem,
} from './storyflowCatalog'

/** Stable tab order when the catalog response omits `groups`. */
export const STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER_FALLBACK = [
  'humaaans',
  'open-peeps',
  'open-doodles',
  'lorelei',
  'notionists',
  'kenney-toon',
] as const

const FALLBACK_GROUP_LABELS: Record<string, string> = {
  humaaans: 'Humaaans',
  'open-peeps': 'Open Peeps',
  'open-doodles': 'Open Doodles',
  lorelei: 'Lorelei',
  notionists: 'Notionists',
  'kenney-toon': 'Kenney Toon',
}

const FALLBACK_ORDER_INDEX = new Map<string, number>(
  STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER_FALLBACK.map((id, index) => [id, index]),
)

export type CharacterCatalogStyleTab = { id: string; label: string }

/** Rows without `group` are legacy starter-pack entries — hidden from the picker, not a tab. */
export function characterCatalogItemInPicker(item: Pick<StoryflowCatalogVisualListItem, 'group'>): boolean {
  return Boolean(item.group?.trim())
}

export function filterCharacterCatalogPickerItems(
  items: readonly StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  return items.filter(characterCatalogItemInPicker)
}

export function resolveCharacterCatalogItemGroup(
  item: Pick<StoryflowCatalogVisualListItem, 'group'>,
): string | null {
  const raw = item.group?.trim()
  return raw || null
}

function titleCaseGroupSegment(segment: string): string {
  if (!segment) return segment
  return segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase()
}

export function characterCatalogGroupLabelFallback(group: string): string {
  const key = group.trim()
  const known = FALLBACK_GROUP_LABELS[key]
  if (known) return known
  return key
    .split(/[-_]+/)
    .filter(Boolean)
    .map(titleCaseGroupSegment)
    .join(' ')
}

export function characterCatalogGroupLabel(
  group: string,
  options: {
    serverGroups?: readonly StoryflowCatalogCharacterStyleGroup[]
    items?: readonly StoryflowCatalogVisualListItem[]
  } = {},
): string {
  const id = group.trim()
  const fromServer = options.serverGroups?.find((row) => row.id === id)?.name?.trim()
  if (fromServer) return fromServer
  const fromItem = options.items?.find((row) => row.group?.trim() === id)?.groupName?.trim()
  if (fromItem) return fromItem
  return characterCatalogGroupLabelFallback(id)
}

export function compareCharacterCatalogStyleGroups(a: string, b: string): number {
  const ai = FALLBACK_ORDER_INDEX.get(a)
  const bi = FALLBACK_ORDER_INDEX.get(b)
  if (ai !== undefined && bi !== undefined) return ai - bi
  if (ai !== undefined) return -1
  if (bi !== undefined) return 1
  return a.localeCompare(b)
}

function distinctPickerGroupIds(items: readonly StoryflowCatalogVisualListItem[]): string[] {
  const distinct = new Set<string>()
  for (const item of items) {
    const group = resolveCharacterCatalogItemGroup(item)
    if (group) distinct.add(group)
  }
  return [...distinct]
}

/** Style-group tabs for the Characters picker (picker rows only). */
export function buildCharacterCatalogStyleTabs(
  items: readonly StoryflowCatalogVisualListItem[],
  serverGroups?: readonly StoryflowCatalogCharacterStyleGroup[],
): CharacterCatalogStyleTab[] {
  const pickerItems = filterCharacterCatalogPickerItems(items)
  const present = new Set(distinctPickerGroupIds(pickerItems))
  if (!present.size) return []

  const tabs: CharacterCatalogStyleTab[] = []
  const used = new Set<string>()

  if (serverGroups?.length) {
    for (const row of serverGroups) {
      const id = row.id.trim()
      if (!id || !present.has(id) || used.has(id)) continue
      used.add(id)
      tabs.push({
        id,
        label: row.name?.trim() || characterCatalogGroupLabel(id, { items: pickerItems }),
      })
    }
  }

  const remaining = [...present].filter((id) => !used.has(id))
  remaining.sort(compareCharacterCatalogStyleGroups)
  for (const id of remaining) {
    tabs.push({
      id,
      label: characterCatalogGroupLabel(id, { serverGroups, items: pickerItems }),
    })
  }

  return tabs
}

export function filterCharacterCatalogItemsByStyleGroup(
  items: readonly StoryflowCatalogVisualListItem[],
  group: string,
): StoryflowCatalogVisualListItem[] {
  const want = group.trim()
  return filterCharacterCatalogPickerItems(items).filter(
    (item) => resolveCharacterCatalogItemGroup(item) === want,
  )
}