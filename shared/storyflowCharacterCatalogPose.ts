import type { StoryflowCatalogVisualListItem, StoryflowCharacterCatalogPoseCount } from './storyflowCatalog'
import { catalogItemInPicker } from './storyflowCatalogStyleGroups'

export type { StoryflowCharacterCatalogPoseCount }

/** Stable pose tab order for the character picker (visible items only). */
export const STORYFLOW_CHARACTER_POSE_TAB_ORDER = [
  'standing',
  'walking',
  'sitting',
  'pointing',
  'gesturing',
  'arms-crossed',
  'dancing',
] as const

const POSE_ORDER_INDEX = new Map<string, number>(
  STORYFLOW_CHARACTER_POSE_TAB_ORDER.map((id, index) => [id, index]),
)

export function compareStoryflowCharacterPoseIds(a: string, b: string): number {
  const ai = POSE_ORDER_INDEX.get(a)
  const bi = POSE_ORDER_INDEX.get(b)
  if (ai !== undefined && bi !== undefined) return ai - bi
  if (ai !== undefined) return -1
  if (bi !== undefined) return 1
  return a.localeCompare(b)
}

function pickerVisibleItems(
  items: readonly StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  return items.filter(catalogItemInPicker)
}

/** Pose counts for picker-visible character rows, in stable tab order. */
export function buildStoryflowCharacterCatalogPoseCounts(
  items: readonly StoryflowCatalogVisualListItem[],
): StoryflowCharacterCatalogPoseCount[] {
  const countByPose = new Map<string, number>()
  for (const item of pickerVisibleItems(items)) {
    const pose = item.pose?.trim()
    if (!pose) continue
    countByPose.set(pose, (countByPose.get(pose) ?? 0) + 1)
  }
  const ids = [...countByPose.keys()].sort(compareStoryflowCharacterPoseIds)
  return ids.map((id) => ({ id, count: countByPose.get(id)! }))
}

/** When `pose` is null or empty, returns picker-visible items only; otherwise filters by pose id. */
export function filterCatalogItemsByPose(
  items: readonly StoryflowCatalogVisualListItem[],
  pose: string | null,
): StoryflowCatalogVisualListItem[] {
  const visible = pickerVisibleItems(items)
  const want = pose?.trim()
  if (!want) return visible
  return visible.filter((item) => item.pose?.trim() === want)
}