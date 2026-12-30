import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import { catalogCharacterPoseLabelFallback } from './storyflowCharacterCatalogSearch'

export { catalogCharacterPoseLabelFallback as catalogAnimalPoseLabelFallback }

export type AnimalCatalogGroup = {
  rows: StoryflowCatalogVisualListItem[]
}

export type AnimalPoseTile = { pose: string; row?: StoryflowCatalogVisualListItem }

export function animalCatalogGroupKey(row: StoryflowCatalogVisualListItem): string {
  const animalId = row.animalId?.trim()
  if (animalId) return animalId
  const animalName = row.animalName?.trim()
  if (animalName) return `name:${animalName.toLowerCase()}`
  return row.id
}

export function catalogRowForAnimalPose(
  group: AnimalCatalogGroup,
  pose: string,
): StoryflowCatalogVisualListItem | undefined {
  const want = pose.trim()
  return group.rows.find((row) => (row.pose?.trim() || 'neutral') === want)
}

/** Poses come only from catalog rows — never from a fixed manifest pose list. */
export function animalPosesForGroup(group: AnimalCatalogGroup): string[] {
  const seen = new Set<string>()
  const poses: string[] = []
  for (const row of group.rows) {
    const pose = row.pose?.trim() || 'neutral'
    if (seen.has(pose)) continue
    seen.add(pose)
    poses.push(pose)
  }
  return poses
}

function animalDisplayName(group: AnimalCatalogGroup): string {
  return group.rows[0]?.animalName ?? group.rows[0]?.name ?? ''
}

function animalNameMatchesSearch(group: AnimalCatalogGroup, q: string): boolean {
  const name = animalDisplayName(group)
  if (name.toLowerCase().includes(q)) return true
  return group.rows.some((row) => {
    const rowName = row.animalName ?? row.name
    return rowName.toLowerCase().includes(q)
  })
}

function groupNameMatchesSearch(group: AnimalCatalogGroup, q: string): boolean {
  return group.rows.some((row) => {
    const groupName = row.groupName?.trim()
    if (groupName && groupName.toLowerCase().includes(q)) return true
    const groupId = row.group?.trim()
    return Boolean(groupId && groupId.toLowerCase().includes(q))
  })
}

export function animalSearchTokens(q: string): string[] {
  return q.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function poseMatchesToken(pose: string, token: string, poseLabel: (pose: string) => string): boolean {
  if (pose.toLowerCase().includes(token)) return true
  return poseLabel(pose).toLowerCase().includes(token)
}

function tokenMatchesAnimalGroup(
  group: AnimalCatalogGroup,
  token: string,
  poseLabel: (pose: string) => string,
): boolean {
  if (animalNameMatchesSearch(group, token)) return true
  if (groupNameMatchesSearch(group, token)) return true
  if (animalPosesForGroup(group).some((pose) => poseMatchesToken(pose, token, poseLabel))) return true
  return group.rows.some((row) => row.pose?.toLowerCase().includes(token))
}

export function animalGroupMatchesSearch(
  group: AnimalCatalogGroup,
  tokens: string[],
  poseLabel: (pose: string) => string,
): boolean {
  if (!tokens.length) return true
  return tokens.every((token) => tokenMatchesAnimalGroup(group, token, poseLabel))
}

function animalPoseTokensFromSearch(
  group: AnimalCatalogGroup,
  tokens: string[],
  poseLabel: (pose: string) => string,
): Set<string> {
  const hits = new Set<string>()
  for (const token of tokens) {
    for (const pose of animalPosesForGroup(group)) {
      if (poseMatchesToken(pose, token, poseLabel)) hits.add(pose)
    }
  }
  return hits
}

export function animalPoseTiles(group: AnimalCatalogGroup): AnimalPoseTile[] {
  const poses = animalPosesForGroup(group)
  if (poses.length > 0) {
    return poses.map((pose) => ({ pose, row: catalogRowForAnimalPose(group, pose) }))
  }
  return group.rows.map((row) => ({
    pose: row.pose?.trim() || 'neutral',
    row,
  }))
}

export function animalPoseTilesForSearch(
  group: AnimalCatalogGroup,
  tokens: string[],
  poseLabel: (pose: string) => string,
): AnimalPoseTile[] {
  const all = animalPoseTiles(group)
  if (!tokens.length) return all
  const poseHits = animalPoseTokensFromSearch(group, tokens, poseLabel)
  if (!poseHits.size) return all
  return all.filter((tile) => poseHits.has(tile.pose))
}

export function groupAnimalCatalogRows(
  items: StoryflowCatalogVisualListItem[],
  search: string,
  poseLabel: (pose: string) => string,
): { group: AnimalCatalogGroup; tiles: AnimalPoseTile[] }[] {
  const tokens = animalSearchTokens(search)
  const byAnimal = new Map<string, AnimalCatalogGroup>()
  for (const row of items) {
    const key = animalCatalogGroupKey(row)
    const bucket = byAnimal.get(key) ?? { rows: [] }
    bucket.rows.push(row)
    byAnimal.set(key, bucket)
  }
  return [...byAnimal.values()]
    .filter((group) => animalGroupMatchesSearch(group, tokens, poseLabel))
    .map((group) => ({ group, tiles: animalPoseTilesForSearch(group, tokens, poseLabel) }))
    .filter((entry) => entry.tiles.length > 0)
}

export function animalPreviewUrl(row: StoryflowCatalogVisualListItem): string {
  return row.pngUrl ?? row.svgUrl ?? ''
}