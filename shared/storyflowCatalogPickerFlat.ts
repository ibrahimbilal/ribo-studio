import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import { catalogItemInPicker } from './storyflowCatalogStyleGroups'

export type CatalogPickerKind = 'character' | 'animal'

export function catalogPickerSearchTokens(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

export function catalogPickerEntityKey(row: StoryflowCatalogVisualListItem, kind: CatalogPickerKind): string {
  if (kind === 'character') {
    const characterId = row.characterId?.trim()
    if (characterId) return `character:${characterId}`
    const characterName = row.characterName?.trim()
    if (characterName) return `character-name:${characterName.toLowerCase()}`
  } else {
    const animalId = row.animalId?.trim()
    if (animalId) return `animal:${animalId}`
    const animalName = row.animalName?.trim()
    if (animalName) return `animal-name:${animalName.toLowerCase()}`
  }
  return `row:${row.id}`
}

export function catalogPickerDisplayName(row: StoryflowCatalogVisualListItem, kind: CatalogPickerKind): string {
  if (kind === 'character') {
    return row.characterName?.trim() || row.name
  }
  return row.animalName?.trim() || row.name
}

function poseMatchesToken(pose: string, token: string, poseLabel: (pose: string) => string): boolean {
  if (pose.toLowerCase().includes(token)) return true
  return poseLabel(pose).toLowerCase().includes(token)
}

function rowMatchesToken(
  row: StoryflowCatalogVisualListItem,
  token: string,
  poseLabel: (pose: string) => string,
  kind: CatalogPickerKind,
): boolean {
  const displayName = catalogPickerDisplayName(row, kind)
  if (displayName.toLowerCase().includes(token)) return true
  if (row.name.toLowerCase().includes(token)) return true
  const groupName = row.groupName?.trim()
  if (groupName && groupName.toLowerCase().includes(token)) return true
  const groupId = row.group?.trim()
  if (groupId && groupId.toLowerCase().includes(token)) return true
  const pose = row.pose?.trim()
  if (pose && poseMatchesToken(pose, token, poseLabel)) return true
  return false
}

export function catalogPickerRowMatchesSearch(
  row: StoryflowCatalogVisualListItem,
  tokens: string[],
  poseLabel: (pose: string) => string,
  kind: CatalogPickerKind,
): boolean {
  if (!tokens.length) return true
  return tokens.every((token) => rowMatchesToken(row, token, poseLabel, kind))
}

/** Flat picker rows for the active style group, in catalog order, after search. */
export function filterCatalogPickerRows(
  items: readonly StoryflowCatalogVisualListItem[],
  search: string,
  poseLabel: (pose: string) => string,
  kind: CatalogPickerKind,
): StoryflowCatalogVisualListItem[] {
  const tokens = catalogPickerSearchTokens(search)
  return items
    .filter(catalogItemInPicker)
    .filter((row) => catalogPickerRowMatchesSearch(row, tokens, poseLabel, kind))
}

export function catalogPickerShowsPoseInLabel(
  row: StoryflowCatalogVisualListItem,
  pool: readonly StoryflowCatalogVisualListItem[],
  kind: CatalogPickerKind,
): boolean {
  const pose = row.pose?.trim()
  if (!pose) return false
  const key = catalogPickerEntityKey(row, kind)
  let siblings = 0
  for (const candidate of pool) {
    if (catalogPickerEntityKey(candidate, kind) === key) siblings += 1
  }
  return siblings > 1
}

export function catalogPickerTileLabel(
  row: StoryflowCatalogVisualListItem,
  pool: readonly StoryflowCatalogVisualListItem[],
  poseLabel: (pose: string) => string,
  kind: CatalogPickerKind,
): string {
  const name = catalogPickerDisplayName(row, kind)
  if (!catalogPickerShowsPoseInLabel(row, pool, kind)) return name
  const pose = row.pose?.trim()!
  return `${name} · ${poseLabel(pose)}`
}