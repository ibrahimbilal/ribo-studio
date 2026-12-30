import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import { catalogPickerTileLabel, filterCatalogPickerRows, type CatalogPickerKind } from './storyflowCatalogPickerFlat'
import { catalogCharacterPoseLabelFallback } from './storyflowCharacterCatalogSearch'

export { catalogCharacterPoseLabelFallback as catalogAnimalPoseLabelFallback }

const ANIMAL_PICKER_KIND: CatalogPickerKind = 'animal'

export function filterAnimalCatalogPickerRows(
  items: readonly StoryflowCatalogVisualListItem[],
  search: string,
  poseLabel: (pose: string) => string,
): StoryflowCatalogVisualListItem[] {
  return filterCatalogPickerRows(items, search, poseLabel, ANIMAL_PICKER_KIND)
}

export function animalCatalogPickerTileLabel(
  row: StoryflowCatalogVisualListItem,
  pool: readonly StoryflowCatalogVisualListItem[],
  poseLabel: (pose: string) => string,
): string {
  return catalogPickerTileLabel(row, pool, poseLabel, ANIMAL_PICKER_KIND)
}

export function animalPreviewUrl(row: StoryflowCatalogVisualListItem): string {
  return row.pngUrl ?? row.svgUrl ?? ''
}