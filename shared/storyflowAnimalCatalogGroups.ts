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

/** Stable tab order when the animals catalog response omits `groups`. */
export const STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK = [
  'farm',
  'pets',
  'wild',
  'sea',
  'birds',
  'small',
] as const

const ANIMAL_GROUP_CONFIG = {
  fallbackOrder: STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK,
  fallbackLabels: {
    farm: 'Farm',
    pets: 'Pets',
    wild: 'Wild',
    sea: 'Sea & Water',
    birds: 'Birds',
    small: 'Insects & Small Animals',
  },
} as const

export type AnimalCatalogStyleTab = CatalogStyleGroupTab

export const animalCatalogItemInPicker = catalogItemInPicker
export const filterAnimalCatalogPickerItems = filterCatalogPickerItems
export const resolveAnimalCatalogItemGroup = resolveCatalogItemGroup

export function animalCatalogGroupLabelFallback(group: string): string {
  return catalogStyleGroupLabelFallback(group, ANIMAL_GROUP_CONFIG)
}

export function animalCatalogGroupLabel(
  group: string,
  options: {
    serverGroups?: readonly StoryflowCharactersCatalogGroup[]
    items?: readonly StoryflowCatalogVisualListItem[]
  } = {},
): string {
  return catalogStyleGroupLabel(group, ANIMAL_GROUP_CONFIG, options)
}

export function compareAnimalCatalogStyleGroups(a: string, b: string): number {
  return compareCatalogStyleGroups(a, b, ANIMAL_GROUP_CONFIG)
}

export function buildAnimalCatalogStyleTabs(
  items: readonly StoryflowCatalogVisualListItem[],
  serverGroups?: readonly StoryflowCharactersCatalogGroup[],
): AnimalCatalogStyleTab[] {
  return buildCatalogStyleTabs(items, ANIMAL_GROUP_CONFIG, serverGroups)
}

export function filterAnimalCatalogItemsByStyleGroup(
  items: readonly StoryflowCatalogVisualListItem[],
  group: string,
): StoryflowCatalogVisualListItem[] {
  return filterCatalogItemsByStyleGroup(items, group)
}