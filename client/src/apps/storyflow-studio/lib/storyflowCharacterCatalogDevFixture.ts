import { STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER_FALLBACK } from '@shared/storyflowCharacterCatalogGroups'
import type { StoryflowCatalogVisualListItem } from '@shared/storyflowCatalog'

/** Dev-only: spread catalog rows across style groups for tab UI QA (`?storyflowCharacterGroupTabs=1`). */
export function applyDevCharacterStyleGroupTabFixture(
  items: StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  if (!import.meta.env.DEV || typeof window === 'undefined') return items
  if (new URLSearchParams(window.location.search).get('storyflowCharacterGroupTabs') !== '1') {
    return items
  }
  const groups = [...STORYFLOW_CHARACTER_CATALOG_GROUP_ORDER_FALLBACK]
  return items.map((item, index) => ({
    ...item,
    group: groups[index % groups.length]!,
    groupName: undefined,
  }))
}