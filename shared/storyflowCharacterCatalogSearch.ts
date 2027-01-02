import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import {
  catalogPickerTileLabel,
  filterCatalogPickerRows,
  type CatalogPickerKind,
} from './storyflowCatalogPickerFlat'

function titleCasePoseSegment(segment: string): string {
  if (!segment) return segment
  return segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase()
}

/** Title-cased label for free-form catalog pose ids when i18n has no key. */
export function catalogCharacterPoseLabelFallback(pose: string): string {
  const key = pose.trim()
  if (!key) return 'Neutral'
  return key
    .split(/[-_]+/)
    .filter(Boolean)
    .map(titleCasePoseSegment)
    .join(' ')
}

const CHARACTER_PICKER_KIND: CatalogPickerKind = 'character'

export function filterCharacterCatalogPickerRows(
  items: readonly StoryflowCatalogVisualListItem[],
  search: string,
  poseLabel: (pose: string) => string,
): StoryflowCatalogVisualListItem[] {
  return filterCatalogPickerRows(items, search, poseLabel, CHARACTER_PICKER_KIND)
}

export function characterCatalogPickerTileLabel(
  row: StoryflowCatalogVisualListItem,
  pool: readonly StoryflowCatalogVisualListItem[],
  poseLabel: (pose: string) => string,
): string {
  return catalogPickerTileLabel(row, pool, poseLabel, CHARACTER_PICKER_KIND)
}

export function characterPoseFromRow(
  row: StoryflowCatalogVisualListItem,
  pose?: string,
): string {
  if (pose?.trim()) return pose.trim()
  if (row.pose?.trim()) return row.pose.trim()
  return 'neutral'
}

export function characterPreviewUrl(row: StoryflowCatalogVisualListItem): string {
  return row.pngUrl ?? row.svgUrl ?? ''
}