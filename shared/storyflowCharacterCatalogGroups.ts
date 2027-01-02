import type { StoryflowCatalogVisualListItem, StoryflowCharactersCatalogGroup } from './storyflowCatalog'
import {
  buildCatalogStyleTabs,
  catalogItemInPicker,
  catalogStyleGroupLabel,
  catalogStyleGroupLabelFallback,
  compareCatalogStyleGroups,
  filterCatalogItemsByStyleGroup,
  filterCatalogPickerItems,
  resolveCatalogItemGroup,
  type CatalogStyleGroupTab,
} from './storyflowCatalogStyleGroups'

/** Stable tab order when the catalog response omits `groups`. */
export const STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER_FALLBACK = [
  'open-peeps-characters',
  'open-peeps',
] as const

/** Open Peeps one-pose People style group (`STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER_FALLBACK[1]`). */
export const STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID =
  STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER_FALLBACK[1]

const CHARACTER_GROUP_CONFIG = {
  fallbackOrder: STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER_FALLBACK,
  fallbackLabels: {
    'open-peeps-characters': 'Characters',
    'open-peeps': 'People',
  },
} as const

export type CharacterCatalogStyleTab = CatalogStyleGroupTab

/** Rows without `group` are legacy starter-pack entries — hidden from the picker, not a tab. */
export const characterCatalogItemInPicker = catalogItemInPicker
export const filterCharacterCatalogPickerItems = filterCatalogPickerItems
export const resolveCharacterCatalogItemGroup = resolveCatalogItemGroup

export function characterCatalogGroupLabelFallback(group: string): string {
  return catalogStyleGroupLabelFallback(group, CHARACTER_GROUP_CONFIG)
}

export function characterCatalogGroupLabel(
  group: string,
  options: {
    serverGroups?: readonly StoryflowCharactersCatalogGroup[]
    items?: readonly StoryflowCatalogVisualListItem[]
  } = {},
): string {
  return catalogStyleGroupLabel(group, CHARACTER_GROUP_CONFIG, options)
}

export function compareCharacterCatalogStyleGroups(a: string, b: string): number {
  return compareCatalogStyleGroups(a, b, CHARACTER_GROUP_CONFIG)
}

/** Style-group tabs for the Characters picker (picker rows only). */
export function buildCharacterCatalogStyleTabs(
  items: readonly StoryflowCatalogVisualListItem[],
  serverGroups?: readonly StoryflowCharactersCatalogGroup[],
): CharacterCatalogStyleTab[] {
  return buildCatalogStyleTabs(items, CHARACTER_GROUP_CONFIG, serverGroups)
}

export function filterCharacterCatalogItemsByStyleGroup(
  items: readonly StoryflowCatalogVisualListItem[],
  group: string,
): StoryflowCatalogVisualListItem[] {
  return filterCatalogItemsByStyleGroup(items, group)
}