import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import { catalogItemInPicker } from './storyflowCatalogStyleGroups'

export interface StoryflowCharacterCatalogCharacterGroup {
  characterId: string
  characterName?: string
  items: StoryflowCatalogVisualListItem[]
}

/**
 * Groups picker-visible character catalog rows by `characterId`.
 * Items without `characterId` are grouped under their row `id`.
 */
export function groupCharacterCatalogItemsByCharacterId(
  items: readonly StoryflowCatalogVisualListItem[],
): StoryflowCharacterCatalogCharacterGroup[] {
  const order: string[] = []
  const groups = new Map<string, StoryflowCharacterCatalogCharacterGroup>()
  for (const item of items) {
    if (!catalogItemInPicker(item)) continue
    const characterId = item.characterId?.trim() || item.id
    let group = groups.get(characterId)
    if (!group) {
      group = {
        characterId,
        ...(item.characterName?.trim() ? { characterName: item.characterName.trim() } : {}),
        items: [],
      }
      groups.set(characterId, group)
      order.push(characterId)
    } else if (!group.characterName && item.characterName?.trim()) {
      group.characterName = item.characterName.trim()
    }
    group.items.push(item)
  }
  return order.map((id) => groups.get(id)!)
}