import { STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK } from '@shared/storyflowAnimalCatalogGroups'
import type {
  StoryflowCatalogVisualListItem,
  StoryflowCharactersCatalogGroup,
} from '@shared/storyflowCatalog'

const DEV_GROUP_LABELS: Record<string, string> = {
  farm: 'Farm',
  pets: 'Pets',
  wild: 'Wild',
  sea: 'Sea',
  birds: 'Birds',
  insects: 'Insects & Critters',
}

/** Dev-only: spread catalog rows across animal style groups for tab UI QA (`?storyflowAnimalGroupTabs=1`). */
export function applyDevAnimalStyleGroupTabFixture(
  items: StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  if (!import.meta.env.DEV || typeof window === 'undefined') return items
  if (new URLSearchParams(window.location.search).get('storyflowAnimalGroupTabs') !== '1') {
    return items
  }
  const groups = [...STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK]
  return items.map((item, index) => {
    const group = groups[index % groups.length]!
    return {
      ...item,
      group,
      groupName: DEV_GROUP_LABELS[group],
      animalId: item.animalId ?? `dev-animal-${index % 8}`,
      animalName: item.animalName ?? item.name,
      pose: item.pose ?? ['walking', 'resting', 'flying', 'swimming'][index % 4],
    }
  })
}

export function devAnimalCatalogGroupsFixture(): StoryflowCharactersCatalogGroup[] {
  return STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK.map((id) => ({
    id,
    name: DEV_GROUP_LABELS[id] ?? id,
    count: 1,
  }))
}