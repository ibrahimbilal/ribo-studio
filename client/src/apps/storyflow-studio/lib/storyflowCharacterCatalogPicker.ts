import type { StoryflowCatalogVisualListItem } from '../../../../../shared/storyflowCatalog'
import {
  buildStoryflowCharacterCatalogPoseCounts,
  compareStoryflowCharacterPoseIds,
  filterCatalogItemsByPose,
} from '../../../../../shared/storyflowCharacterCatalogPose'
import { filterCharacterCatalogPickerRows } from '../../../../../shared/storyflowCharacterCatalogSearch'
import { catalogItemInPicker } from '../../../../../shared/storyflowCatalogStyleGroups'

export { buildStoryflowCharacterCatalogPoseCounts, filterCatalogItemsByPose }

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
    poseFilter: string
    search: string
    poseLabel: (pose: string) => string
  },
): StoryflowCatalogVisualListItem[] {
  const posed = filterCatalogItemsByPose(pool, options.poseFilter.trim() || null)
  const sorted = sortCharacterCatalogPickerItems(posed)
  return filterCharacterCatalogPickerRows(sorted, options.search, options.poseLabel)
}