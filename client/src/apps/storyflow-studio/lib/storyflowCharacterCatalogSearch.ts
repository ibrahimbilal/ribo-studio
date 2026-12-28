import {
  STORYFLOW_CHARACTER_POSES,
  type StoryflowCharacterPose,
} from '@shared/storyflowProject'
import type {
  StoryflowCatalogVisualListItem,
  StoryflowPhotyCharacterDefinition,
} from '@shared/storyflowCatalog'

export type CharacterCatalogGroup = {
  def?: StoryflowPhotyCharacterDefinition
  rows: StoryflowCatalogVisualListItem[]
}

export type CharacterPoseTile = { pose: StoryflowCharacterPose; row?: StoryflowCatalogVisualListItem }

export function catalogRowForPose(
  group: CharacterCatalogGroup,
  pose: string,
): StoryflowCatalogVisualListItem | undefined {
  return group.rows.find((row) => row.pose === pose || (!row.pose && pose === 'neutral'))
}

export function characterPosesForGroup(group: CharacterCatalogGroup): StoryflowCharacterPose[] {
  const raw = group.def?.poses?.length ? group.def.poses : [...STORYFLOW_CHARACTER_POSES]
  return raw.filter((pose): pose is StoryflowCharacterPose =>
    (STORYFLOW_CHARACTER_POSES as readonly string[]).includes(pose),
  )
}

function characterNameMatchesSearch(group: CharacterCatalogGroup, q: string): boolean {
  const name = group.def?.name ?? group.rows[0]?.characterName ?? group.rows[0]?.name ?? ''
  if (name.toLowerCase().includes(q)) return true
  return group.rows.some((row) => row.name.toLowerCase().includes(q))
}

export function characterSearchTokens(q: string): string[] {
  return q.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

export function characterPosesMatchingQuery(
  token: string,
  poseLabel: (pose: StoryflowCharacterPose) => string,
): StoryflowCharacterPose[] {
  if (!token) return []
  return STORYFLOW_CHARACTER_POSES.filter((pose) => {
    if (pose.includes(token)) return true
    return poseLabel(pose).toLowerCase().includes(token)
  })
}

function tokenMatchesCharacterGroup(
  group: CharacterCatalogGroup,
  token: string,
  poseLabel: (pose: StoryflowCharacterPose) => string,
): boolean {
  if (characterNameMatchesSearch(group, token)) return true
  const poses = characterPosesForGroup(group)
  if (characterPosesMatchingQuery(token, poseLabel).some((pose) => poses.includes(pose))) return true
  return group.rows.some((row) => row.pose?.toLowerCase().includes(token))
}

export function characterGroupMatchesSearch(
  group: CharacterCatalogGroup,
  tokens: string[],
  poseLabel: (pose: StoryflowCharacterPose) => string,
): boolean {
  if (!tokens.length) return true
  return tokens.every((token) => tokenMatchesCharacterGroup(group, token, poseLabel))
}

function characterPoseTokensFromSearch(
  tokens: string[],
  poseLabel: (pose: StoryflowCharacterPose) => string,
): Set<StoryflowCharacterPose> {
  const hits = new Set<StoryflowCharacterPose>()
  for (const token of tokens) {
    for (const pose of characterPosesMatchingQuery(token, poseLabel)) hits.add(pose)
  }
  return hits
}

function characterPoseTiles(group: CharacterCatalogGroup): CharacterPoseTile[] {
  return characterPosesForGroup(group).map((pose) => ({ pose, row: catalogRowForPose(group, pose) }))
}

export function characterPoseTilesForSearch(
  group: CharacterCatalogGroup,
  tokens: string[],
  poseLabel: (pose: StoryflowCharacterPose) => string,
): CharacterPoseTile[] {
  const all = characterPoseTiles(group)
  if (!tokens.length) return all
  const poseHits = characterPoseTokensFromSearch(tokens, poseLabel)
  if (!poseHits.size) return all
  return all.filter((tile) => poseHits.has(tile.pose))
}

export function groupCharacterCatalogRows(
  items: StoryflowCatalogVisualListItem[],
  characterDefs: StoryflowPhotyCharacterDefinition[],
  search: string,
  poseLabel: (pose: StoryflowCharacterPose) => string,
): { group: CharacterCatalogGroup; tiles: CharacterPoseTile[] }[] {
  const tokens = characterSearchTokens(search)
  const byCharacter = new Map<string, CharacterCatalogGroup>()
  for (const row of items) {
    const key = row.characterId ?? row.id
    const bucket = byCharacter.get(key) ?? { rows: [] }
    const def = characterDefs.find((item) => item.id === key)
    bucket.def = def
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
  pose?: StoryflowCharacterPose,
): StoryflowCharacterPose {
  if (pose) return pose
  if (row.pose && (STORYFLOW_CHARACTER_POSES as readonly string[]).includes(row.pose)) {
    return row.pose as StoryflowCharacterPose
  }
  return 'neutral'
}

export function characterPreviewUrl(row: StoryflowCatalogVisualListItem): string {
  return row.pngUrl ?? row.svgUrl ?? ''
}