import type {
  StoryflowCatalogVisualListItem,
  StoryflowPhotyCharacterDefinition,
} from './storyflowCatalog'

export type CharacterCatalogGroup = {
  def?: StoryflowPhotyCharacterDefinition
  rows: StoryflowCatalogVisualListItem[]
}

export type CharacterPoseTile = { pose: string; row?: StoryflowCatalogVisualListItem }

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

export function characterCatalogGroupKey(row: StoryflowCatalogVisualListItem): string {
  const characterId = row.characterId?.trim()
  if (characterId) return characterId
  const characterName = row.characterName?.trim()
  if (characterName) return `name:${characterName.toLowerCase()}`
  return row.id
}

export function catalogRowForPose(
  group: CharacterCatalogGroup,
  pose: string,
): StoryflowCatalogVisualListItem | undefined {
  const want = pose.trim()
  return group.rows.find((row) => (row.pose?.trim() || 'neutral') === want)
}

/** Distinct pose ids from manifest defs and catalog rows (catalog poses are free-form strings). */
export function characterPosesForGroup(group: CharacterCatalogGroup): string[] {
  const seen = new Set<string>()
  const poses: string[] = []
  const add = (value: string | undefined) => {
    const pose = value?.trim() || 'neutral'
    if (seen.has(pose)) return
    seen.add(pose)
    poses.push(pose)
  }
  for (const pose of group.def?.poses ?? []) add(pose)
  for (const row of group.rows) add(row.pose)
  return poses
}

function characterNameMatchesSearch(group: CharacterCatalogGroup, q: string): boolean {
  const name = group.def?.name ?? group.rows[0]?.characterName ?? group.rows[0]?.name ?? ''
  if (name.toLowerCase().includes(q)) return true
  return group.rows.some((row) => row.name.toLowerCase().includes(q))
}

export function characterSearchTokens(q: string): string[] {
  return q.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function poseMatchesToken(pose: string, token: string, poseLabel: (pose: string) => string): boolean {
  if (pose.toLowerCase().includes(token)) return true
  return poseLabel(pose).toLowerCase().includes(token)
}

function tokenMatchesCharacterGroup(
  group: CharacterCatalogGroup,
  token: string,
  poseLabel: (pose: string) => string,
): boolean {
  if (characterNameMatchesSearch(group, token)) return true
  if (characterPosesForGroup(group).some((pose) => poseMatchesToken(pose, token, poseLabel))) return true
  return group.rows.some((row) => row.pose?.toLowerCase().includes(token))
}

export function characterGroupMatchesSearch(
  group: CharacterCatalogGroup,
  tokens: string[],
  poseLabel: (pose: string) => string,
): boolean {
  if (!tokens.length) return true
  return tokens.every((token) => tokenMatchesCharacterGroup(group, token, poseLabel))
}

function characterPoseTokensFromSearch(
  group: CharacterCatalogGroup,
  tokens: string[],
  poseLabel: (pose: string) => string,
): Set<string> {
  const hits = new Set<string>()
  const poses = characterPosesForGroup(group)
  for (const token of tokens) {
    for (const pose of poses) {
      if (poseMatchesToken(pose, token, poseLabel)) hits.add(pose)
    }
  }
  return hits
}

export function characterPoseTiles(group: CharacterCatalogGroup): CharacterPoseTile[] {
  const poses = characterPosesForGroup(group)
  if (poses.length > 0) {
    return poses.map((pose) => ({ pose, row: catalogRowForPose(group, pose) }))
  }
  return group.rows.map((row) => ({
    pose: row.pose?.trim() || 'neutral',
    row,
  }))
}

export function characterPoseTilesForSearch(
  group: CharacterCatalogGroup,
  tokens: string[],
  poseLabel: (pose: string) => string,
): CharacterPoseTile[] {
  const all = characterPoseTiles(group)
  if (!tokens.length) return all
  const poseHits = characterPoseTokensFromSearch(group, tokens, poseLabel)
  if (!poseHits.size) return all
  return all.filter((tile) => poseHits.has(tile.pose))
}

export function groupCharacterCatalogRows(
  items: StoryflowCatalogVisualListItem[],
  characterDefs: StoryflowPhotyCharacterDefinition[],
  search: string,
  poseLabel: (pose: string) => string,
): { group: CharacterCatalogGroup; tiles: CharacterPoseTile[] }[] {
  const tokens = characterSearchTokens(search)
  const byCharacter = new Map<string, CharacterCatalogGroup>()
  for (const row of items) {
    const key = characterCatalogGroupKey(row)
    const bucket = byCharacter.get(key) ?? { rows: [] }
    const defId = row.characterId?.trim()
    const def = defId ? characterDefs.find((item) => item.id === defId) : undefined
    if (def) bucket.def = def
    bucket.rows.push(row)
    byCharacter.set(key, bucket)
  }
  return [...byCharacter.values()]
    .filter((group) => characterGroupMatchesSearch(group, tokens, poseLabel))
    .map((group) => ({ group, tiles: characterPoseTilesForSearch(group, tokens, poseLabel) }))
    .filter((entry) => entry.tiles.length > 0)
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