import type { StoryflowCatalogVisualListItem, StoryflowPhotyCharacterDefinition } from './storyflowCatalog'
import {
  catalogItemInPicker,
  filterCatalogItemsByStyleGroup,
  resolveCatalogItemGroup,
} from './storyflowCatalogStyleGroups'

export function catalogInspectorSwapStyleGroup(
  selectedItem: Pick<StoryflowCatalogVisualListItem, 'group'> | null | undefined,
): string | null {
  if (!selectedItem) return null
  return resolveCatalogItemGroup(selectedItem)
}

/** When false, inspector swap UI lists the full catalog (legacy objects / ungrouped rows). */
export function catalogInspectorSwapUsesStyleTabs(
  selectedItem: Pick<StoryflowCatalogVisualListItem, 'group'> | null | undefined,
): boolean {
  return Boolean(catalogInspectorSwapStyleGroup(selectedItem))
}

export function filterCatalogInspectorSwapRows(
  items: readonly StoryflowCatalogVisualListItem[],
  activeStyleGroup: string | null | undefined,
  options: { pickerOnly?: boolean } = {},
): StoryflowCatalogVisualListItem[] {
  const pickerOnly = options.pickerOnly !== false
  const pool = pickerOnly ? items.filter(catalogItemInPicker) : [...items]
  const group = activeStyleGroup?.trim()
  if (!group) return pool
  return filterCatalogItemsByStyleGroup(pool, group)
}

export function defaultCatalogInspectorStyleTab(
  selectedItem: Pick<StoryflowCatalogVisualListItem, 'group'> | null | undefined,
  tabIds: readonly string[],
): string | null {
  const fromItem = catalogInspectorSwapStyleGroup(selectedItem)
  if (fromItem && tabIds.includes(fromItem)) return fromItem
  return tabIds[0] ?? null
}

export type StoryflowCharacterSwitcherEntry = {
  characterId: string
  name: string
  defaultAccent: string
  poses: string[]
}

export function buildCharacterCatalogSwitcherEntries(
  pickerRows: readonly StoryflowCatalogVisualListItem[],
  defs: readonly StoryflowPhotyCharacterDefinition[],
  allPoses: readonly string[],
): StoryflowCharacterSwitcherEntry[] {
  const allowedCharacterIds = new Set(pickerRows.map((row) => row.characterId ?? row.id))
  const entries = new Map<string, StoryflowCharacterSwitcherEntry>()
  for (const def of defs) {
    if (!allowedCharacterIds.has(def.id)) continue
    entries.set(def.id, {
      characterId: def.id,
      name: def.name,
      defaultAccent: def.defaultAccent,
      poses: def.poses?.length ? [...def.poses] : [...allPoses],
    })
  }
  for (const row of pickerRows) {
    const characterId = row.characterId ?? row.id
    if (entries.has(characterId)) continue
    entries.set(characterId, {
      characterId,
      name: row.characterName ?? row.name,
      defaultAccent: row.defaultAccent ?? '#3b82f6',
      poses: row.pose ? [row.pose] : [...allPoses],
    })
  }
  return [...entries.values()].sort((a, b) => a.name.localeCompare(b.name))
}