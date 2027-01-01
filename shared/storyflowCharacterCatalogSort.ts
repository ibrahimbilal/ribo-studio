import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import { compareCharacterCatalogStyleGroups } from './storyflowCharacterCatalogGroups'
import { compareStoryflowCharacterPoseIds } from './storyflowCharacterCatalogPose'

const POSE_NAME_TAGS = new Set([
  'standing',
  'walking',
  'sitting',
  'pointing',
  'gesturing',
  'arms-crossed',
  'dancing',
])

/** Display label for a People-pack pose id (e.g. `arms-crossed` → `Arms crossed`). */
export function storyflowPeoplePoseDisplayLabel(pose: string): string {
  const key = pose.trim().toLowerCase()
  switch (key) {
    case 'standing':
      return 'Standing'
    case 'walking':
      return 'Walking'
    case 'sitting':
      return 'Sitting'
    case 'pointing':
      return 'Pointing'
    case 'gesturing':
      return 'Gesturing'
    case 'arms-crossed':
      return 'Arms crossed'
    case 'dancing':
      return 'Dancing'
    default:
      return pose.trim()
  }
}

export function compareStoryflowCatalogNaturalStrings(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
}

function pickerCharacterId(row: StoryflowCatalogVisualListItem): string {
  return row.characterId?.trim() || row.id
}

function pickerDisplayName(row: StoryflowCatalogVisualListItem): string {
  return row.characterName?.trim() || row.name.trim()
}

/** Picker/catalog row order: style group, character id, display name, pose. */
export function compareCharacterCatalogListRows(
  a: StoryflowCatalogVisualListItem,
  b: StoryflowCatalogVisualListItem,
): number {
  const ga = a.group?.trim() ?? ''
  const gb = b.group?.trim() ?? ''
  const groupCmp = compareCharacterCatalogStyleGroups(ga, gb)
  if (groupCmp !== 0) return groupCmp

  const charCmp = compareStoryflowCatalogNaturalStrings(pickerCharacterId(a), pickerCharacterId(b))
  if (charCmp !== 0) return charCmp

  const nameCmp = compareStoryflowCatalogNaturalStrings(pickerDisplayName(a), pickerDisplayName(b))
  if (nameCmp !== 0) return nameCmp

  return compareStoryflowCharacterPoseIds(a.pose?.trim() ?? '', b.pose?.trim() ?? '')
}

export function sortCharacterCatalogListItems(
  items: readonly StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  return [...items].sort(compareCharacterCatalogListRows)
}

export function fixOpenPeepsPeopleCatalogItemTags(
  item: { pose?: string; tags?: string[] },
): string[] | undefined {
  const pose = item.pose?.trim()
  if (!pose) return item.tags
  const base = (item.tags ?? []).filter((tag) => !POSE_NAME_TAGS.has(tag.trim().toLowerCase()))
  if (!base.includes(pose)) base.push(pose)
  return base
}