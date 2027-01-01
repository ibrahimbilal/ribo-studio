import type { StoryflowCatalogVisualListItem } from '../../../../../shared/storyflowCatalog'
import { STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID } from '../../../../../shared/storyflowCharacterCatalogGroups'
import {
  buildStoryflowCharacterCatalogPoseCounts,
  compareStoryflowCharacterPoseIds,
  filterCatalogItemsByPose,
} from '../../../../../shared/storyflowCharacterCatalogPose'
import { sortCharacterCatalogListItems } from '../../../../../shared/storyflowCharacterCatalogSort'
import { filterCharacterCatalogPickerRows } from '../../../../../shared/storyflowCharacterCatalogSearch'
import { catalogItemInPicker } from '../../../../../shared/storyflowCatalogStyleGroups'

export {
  STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID,
  buildStoryflowCharacterCatalogPoseCounts,
  filterCatalogItemsByPose,
}

function pickerCharacterId(row: StoryflowCatalogVisualListItem): string {
  return row.characterId?.trim() || row.id
}

/** Sort flat picker rows: characterId (catalog order), then stable pose order. */
export function compareCharacterCatalogPickerRows(
  a: StoryflowCatalogVisualListItem,
  b: StoryflowCatalogVisualListItem,
): number {
  const charCmp = pickerCharacterId(a).localeCompare(pickerCharacterId(b))
  if (charCmp !== 0) return charCmp
  const poseA = a.pose?.trim() ?? ''
  const poseB = b.pose?.trim() ?? ''
  return compareStoryflowCharacterPoseIds(poseA, poseB)
}

export function sortCharacterCatalogPickerItems(
  items: readonly StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  return items.filter(catalogItemInPicker).sort(compareCharacterCatalogPickerRows)
}

export function sortCharacterCatalogPickerItemsForStyleGroup(
  items: readonly StoryflowCatalogVisualListItem[],
  styleGroup: string,
): StoryflowCatalogVisualListItem[] {
  const visible = items.filter(catalogItemInPicker)
  if (styleGroup.trim() === STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID) {
    return sortCharacterCatalogListItems(visible)
  }
  return visible.sort(compareCharacterCatalogPickerRows)
}

/** Reset pose filter when the active tab does not include that pose. */
export function normalizeCharacterCatalogPoseFilter(
  poseFilter: string,
  pool: readonly StoryflowCatalogVisualListItem[],
): string {
  const want = poseFilter.trim()
  if (!want) return ''
  const available = new Set(buildStoryflowCharacterCatalogPoseCounts(pool).map((row) => row.id))
  return available.has(want) ? want : ''
}

export function buildCharacterCatalogPickerTiles(
  pool: readonly StoryflowCatalogVisualListItem[],
  options: {
    styleGroup: string
    poseFilter: string
    search: string
    poseLabel: (pose: string) => string
  },
): StoryflowCatalogVisualListItem[] {
  const posed = filterCatalogItemsByPose(pool, options.poseFilter.trim() || null)
  const sorted = sortCharacterCatalogPickerItemsForStyleGroup(posed, options.styleGroup)
  return filterCharacterCatalogPickerRows(sorted, options.search, options.poseLabel)
}