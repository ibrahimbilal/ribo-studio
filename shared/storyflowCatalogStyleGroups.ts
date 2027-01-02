import type { StoryflowCatalogVisualListItem, StoryflowCharactersCatalogGroup } from './storyflowCatalog'

export type CatalogStyleGroupTab = { id: string; label: string }

export type CatalogStyleGroupsConfig = {
  readonly fallbackOrder: readonly string[]
  readonly fallbackLabels: Readonly<Record<string, string>>
}

function titleCaseGroupSegment(segment: string): string {
  if (!segment) return segment
  return segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase()
}

export function catalogStyleGroupLabelFallback(group: string, config: CatalogStyleGroupsConfig): string {
  const key = group.trim()
  const known = config.fallbackLabels[key]
  if (known) return known
  return key
    .split(/[-_]+/)
    .filter(Boolean)
    .map(titleCaseGroupSegment)
    .join(' ')
}

export function catalogItemInPicker(
  item: Pick<StoryflowCatalogVisualListItem, 'group' | 'legacy'>,
): boolean {
  if (item.legacy === true) return false
  return Boolean(item.group?.trim())
}

export function filterCatalogPickerItems(
  items: readonly StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  return items.filter(catalogItemInPicker)
}

export function resolveCatalogItemGroup(item: Pick<StoryflowCatalogVisualListItem, 'group'>): string | null {
  const raw = item.group?.trim()
  return raw || null
}

export function catalogStyleGroupLabel(
  group: string,
  config: CatalogStyleGroupsConfig,
  options: {
    serverGroups?: readonly StoryflowCharactersCatalogGroup[]
    items?: readonly StoryflowCatalogVisualListItem[]
  } = {},
): string {
  const id = group.trim()
  const fromServer = options.serverGroups?.find((row) => row.id === id)?.name?.trim()
  if (fromServer) return fromServer
  const fromItem = options.items?.find((row) => row.group?.trim() === id)?.groupName?.trim()
  if (fromItem) return fromItem
  return catalogStyleGroupLabelFallback(id, config)
}

export function compareCatalogStyleGroups(
  a: string,
  b: string,
  config: CatalogStyleGroupsConfig,
): number {
  const orderIndex = new Map(config.fallbackOrder.map((id, index) => [id, index]))
  const ai = orderIndex.get(a)
  const bi = orderIndex.get(b)
  if (ai !== undefined && bi !== undefined) return ai - bi
  if (ai !== undefined) return -1
  if (bi !== undefined) return 1
  return a.localeCompare(b)
}

function distinctPickerGroupIds(items: readonly StoryflowCatalogVisualListItem[]): string[] {
  const distinct = new Set<string>()
  for (const item of items) {
    const group = resolveCatalogItemGroup(item)
    if (group) distinct.add(group)
  }
  return [...distinct]
}

export function buildCatalogStyleTabs(
  items: readonly StoryflowCatalogVisualListItem[],
  config: CatalogStyleGroupsConfig,
  serverGroups?: readonly StoryflowCharactersCatalogGroup[],
): CatalogStyleGroupTab[] {
  const pickerItems = filterCatalogPickerItems(items)
  const present = new Set(distinctPickerGroupIds(pickerItems))
  if (!present.size) return []

  const tabs: CatalogStyleGroupTab[] = []
  const used = new Set<string>()

  if (serverGroups?.length) {
    for (const row of serverGroups) {
      const id = row.id.trim()
      if (!id || !present.has(id) || used.has(id)) continue
      used.add(id)
      tabs.push({
        id,
        label: row.name?.trim() || catalogStyleGroupLabel(id, config, { items: pickerItems }),
      })
    }
  }

  const remaining = [...present].filter((id) => !used.has(id))
  remaining.sort((a, b) => compareCatalogStyleGroups(a, b, config))
  for (const id of remaining) {
    tabs.push({
      id,
      label: catalogStyleGroupLabel(id, config, { serverGroups, items: pickerItems }),
    })
  }

  return tabs
}

export function filterCatalogItemsByStyleGroup(
  items: readonly StoryflowCatalogVisualListItem[],
  group: string,
): StoryflowCatalogVisualListItem[] {
  const want = group.trim()
  return filterCatalogPickerItems(items).filter((item) => resolveCatalogItemGroup(item) === want)
}