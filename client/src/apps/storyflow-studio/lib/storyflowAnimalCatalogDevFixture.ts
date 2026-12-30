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

/** Dev fixture rows: real animal names per group (graphics stay bundled object assets). */
const DEV_FIXTURE_ANIMAL_ROWS: ReadonlyArray<{
  group: (typeof STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK)[number]
  animalId: string
  animalName: string
  pose: string
}> = [
  { group: 'farm', animalId: 'cow', animalName: 'Cow', pose: 'walking' },
  { group: 'farm', animalId: 'cow', animalName: 'Cow', pose: 'resting' },
  { group: 'farm', animalId: 'pig', animalName: 'Pig', pose: 'walking' },
  { group: 'pets', animalId: 'dog', animalName: 'Dog', pose: 'resting' },
  { group: 'pets', animalId: 'cat', animalName: 'Cat', pose: 'walking' },
  { group: 'wild', animalId: 'lion', animalName: 'Lion', pose: 'walking' },
  { group: 'wild', animalId: 'fox', animalName: 'Fox', pose: 'resting' },
  { group: 'sea', animalId: 'dolphin', animalName: 'Dolphin', pose: 'swimming' },
  { group: 'sea', animalId: 'fish', animalName: 'Fish', pose: 'swimming' },
  { group: 'birds', animalId: 'eagle', animalName: 'Eagle', pose: 'flying' },
  { group: 'birds', animalId: 'owl', animalName: 'Owl', pose: 'resting' },
  { group: 'insects', animalId: 'bee', animalName: 'Bee', pose: 'flying' },
]

/** Dev-only: spread catalog rows across animal style groups for tab UI QA (`?storyflowAnimalGroupTabs=1`). */
export function applyDevAnimalStyleGroupTabFixture(
  items: StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  if (!import.meta.env.DEV || typeof window === 'undefined') return items
  if (new URLSearchParams(window.location.search).get('storyflowAnimalGroupTabs') !== '1') {
    return items
  }
  return items.map((item, index) => {
    const spec = DEV_FIXTURE_ANIMAL_ROWS[index % DEV_FIXTURE_ANIMAL_ROWS.length]!
    return {
      ...item,
      name: spec.animalName,
      group: spec.group,
      groupName: DEV_GROUP_LABELS[spec.group],
      animalId: spec.animalId,
      animalName: spec.animalName,
      pose: spec.pose,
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