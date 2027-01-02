import { STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK } from '@shared/storyflowAnimalCatalogGroups'
import type {
  StoryflowCatalogVisualListItem,
  StoryflowCharactersCatalogGroup,
} from '@shared/storyflowCatalog'

const DEV_GROUP_LABELS: Record<(typeof STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK)[number], string> = {
  farm: 'Farm',
  pets: 'Pets',
  wild: 'Wild',
  sea: 'Sea & Water',
  birds: 'Birds',
  small: 'Insects & Small Animals',
}

const DEV_FIXTURE_POSES = [
  'sitting',
  'standing',
  'flying',
  'swimming',
  'perched',
  'lying',
  'running',
] as const

const DEV_FIXTURE_ANIMALS = [
  { group: 'farm', animalId: 'cow', animalName: 'Cow' },
  { group: 'farm', animalId: 'pig', animalName: 'Pig' },
  { group: 'pets', animalId: 'dog', animalName: 'Dog' },
  { group: 'pets', animalId: 'cat', animalName: 'Cat' },
  { group: 'wild', animalId: 'lion', animalName: 'Lion' },
  { group: 'wild', animalId: 'fox', animalName: 'Fox' },
  { group: 'sea', animalId: 'dolphin', animalName: 'Dolphin' },
  { group: 'sea', animalId: 'fish', animalName: 'Fish' },
  { group: 'birds', animalId: 'eagle', animalName: 'Eagle' },
  { group: 'birds', animalId: 'owl', animalName: 'Owl' },
  { group: 'small', animalId: 'bee', animalName: 'Bee' },
  { group: 'small', animalId: 'ant', animalName: 'Ant' },
] as const satisfies ReadonlyArray<{
  group: (typeof STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK)[number]
  animalId: string
  animalName: string
}>

/** Dev-only: mock Openclipart-style animal groups for tab UI QA (`?storyflowAnimalGroupTabs=1`). */
export function applyDevAnimalStyleGroupTabFixture(
  items: StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  if (!import.meta.env.DEV || typeof window === 'undefined') return items
  if (new URLSearchParams(window.location.search).get('storyflowAnimalGroupTabs') !== '1') {
    return items
  }
  return items.map((item, index) => {
    const spec = DEV_FIXTURE_ANIMALS[index % DEV_FIXTURE_ANIMALS.length]!
    const pose = DEV_FIXTURE_POSES[index % DEV_FIXTURE_POSES.length]!
    return {
      ...item,
      name: spec.animalName,
      group: spec.group,
      groupName: DEV_GROUP_LABELS[spec.group],
      animalId: spec.animalId,
      animalName: spec.animalName,
      pose,
      defaultAccent: undefined,
      accentAttribute: undefined,
    }
  })
}

export function devAnimalCatalogGroupsFixture(): StoryflowCharactersCatalogGroup[] {
  return STORYFLOW_ANIMAL_CATALOG_GROUP_ORDER_FALLBACK.map((id) => ({
    id,
    name: DEV_GROUP_LABELS[id],
    count: 1,
  }))
}