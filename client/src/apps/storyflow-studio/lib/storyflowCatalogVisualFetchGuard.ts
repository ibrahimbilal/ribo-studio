import type { StoryflowCatalogVisualListItem } from '../../../../../shared/storyflowCatalog'

/** True when a loaded catalog list includes this id (row id or entity id). */
export function storyflowCharacterCatalogListsId(
  items: readonly StoryflowCatalogVisualListItem[],
  catalogId: string | undefined,
): boolean {
  const id = catalogId?.trim()
  if (!id) return false
  return items.some((row) => row.id === id || row.characterId === id)
}

export function storyflowAnimalCatalogListsId(
  items: readonly StoryflowCatalogVisualListItem[],
  catalogId: string | undefined,
): boolean {
  const id = catalogId?.trim()
  if (!id) return false
  return items.some((row) => row.id === id || row.animalId === id)
}

export function shouldSkipCatalogVisualFetch(
  kind: 'character' | 'animal',
  items: readonly StoryflowCatalogVisualListItem[],
  catalogId: string | undefined,
): boolean {
  if (kind === 'character') return !storyflowCharacterCatalogListsId(items, catalogId)
  return !storyflowAnimalCatalogListsId(items, catalogId)
}