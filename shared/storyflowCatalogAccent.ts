import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'

/** True when the SVG uses Photy `data-accent` tags and can be recolored safely. */
export function storyflowCatalogItemSupportsAccentRecolor(
  item: Pick<StoryflowCatalogVisualListItem, 'accentAttribute'> | null | undefined,
): boolean {
  return Boolean(item?.accentAttribute?.trim())
}

export function storyflowAnimalAccentColorForCatalogItem(
  elementAccent: string | undefined,
  item: Pick<StoryflowCatalogVisualListItem, 'accentAttribute' | 'defaultAccent'> | null | undefined,
): string | null {
  if (!storyflowCatalogItemSupportsAccentRecolor(item)) return null
  const fromElement = elementAccent?.trim()
  if (fromElement) return fromElement
  const fromCatalog = item?.defaultAccent?.trim()
  if (fromCatalog) return fromCatalog
  return '#3b82f6'
}

/** @deprecated Use `storyflowAnimalAccentColorForCatalogItem`. */
export const storyflowObjectAccentColorForCatalogItem = storyflowAnimalAccentColorForCatalogItem