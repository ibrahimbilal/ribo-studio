import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import {
  compareCharacterCatalogStyleGroups,
  STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID,
} from './storyflowCharacterCatalogGroups'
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

function characterCatalogListRowsSameGroup(
  a: StoryflowCatalogVisualListItem,
  b: StoryflowCatalogVisualListItem,
  group: string,
): number {
  if (group === STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID) {
    const poseCmp = compareStoryflowCharacterPoseIds(a.pose?.trim() ?? '', b.pose?.trim() ?? '')
    if (poseCmp !== 0) return poseCmp
    return compareStoryflowCatalogNaturalStrings(pickerDisplayName(a), pickerDisplayName(b))
  }

  const charCmp = compareStoryflowCatalogNaturalStrings(pickerCharacterId(a), pickerCharacterId(b))
  if (charCmp !== 0) return charCmp

  const nameCmp = compareStoryflowCatalogNaturalStrings(pickerDisplayName(a), pickerDisplayName(b))
  if (nameCmp !== 0) return nameCmp

  return compareStoryflowCharacterPoseIds(a.pose?.trim() ?? '', b.pose?.trim() ?? '')
}

/** Picker/catalog row order: style group, then per-group character or pose rules. */
export function compareCharacterCatalogListRows(
  a: StoryflowCatalogVisualListItem,
  b: StoryflowCatalogVisualListItem,
): number {
  const ga = a.group?.trim() ?? ''
  const gb = b.group?.trim() ?? ''
  const groupCmp = compareCharacterCatalogStyleGroups(ga, gb)
  if (groupCmp !== 0) return groupCmp

  return characterCatalogListRowsSameGroup(a, b, ga)
}

export function sortCharacterCatalogListItems(
  items: readonly StoryflowCatalogVisualListItem[],
): StoryflowCatalogVisualListItem[] {
  return [...items].sort(compareCharacterCatalogListRows)
}

/** Golden People (`open-peeps`) display-name order with “All poses” selected. */
export function expectedOpenPeepsPeopleCharacterNames(): string[] {
  const slices: Array<[string, number]> = [
    ['Standing', 17],
    ['Walking', 3],
    ['Sitting', 13],
    ['Pointing', 2],
    ['Arms crossed', 2],
    ['Dancing', 3],
  ]
  const names: string[] = []
  for (const [label, count] of slices) {
    for (let n = 1; n <= count; n += 1) names.push(`${label} ${n}`)
  }
  return names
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