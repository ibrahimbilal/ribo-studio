import { nextTick } from 'vue'
import {
  resolveStoryflowCatalogStyleTabListEl,
  scrollActiveCatalogStyleTabIntoView,
} from '@shared/storyflowCatalogStyleTabScroll'

/** Single-row sideways-scrolling style-group tabs (Characters / Animals pickers). */
export const STORYFLOW_CATALOG_STYLE_TABS_LIST_CLASS =
  '!inline-flex !h-auto !w-full max-w-full flex-nowrap items-center justify-start gap-1 overflow-x-auto overflow-y-hidden bg-transparent p-0 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-zinc-600/80'

export const STORYFLOW_CATALOG_STYLE_TABS_TRIGGER_CLASS =
  'shrink-0 grow-0 basis-auto cursor-pointer whitespace-nowrap px-2 text-xs'

/** Narrow asset-add dialog (`sm:max-w-sm`): no horizontal overflow, vertical scroll only. */
export const STORYFLOW_CATALOG_PICKER_ROOT_CLASS = 'min-w-0 max-w-full overflow-x-hidden'

export const STORYFLOW_CATALOG_PICKER_SEARCH_CLASS = 'mb-3 w-full min-w-0 max-w-full'

export const STORYFLOW_CATALOG_PICKER_TILE_SCROLL_CLASS =
  'max-h-64 min-h-0 min-w-0 overflow-x-hidden overflow-y-auto'

export const STORYFLOW_CATALOG_PICKER_GRID_CLASS =
  'grid w-full min-w-0 max-w-full grid-cols-3 gap-2'

export const STORYFLOW_CATALOG_PICKER_TILE_BUTTON_CLASS =
  'h-auto min-h-0 w-full min-w-0 max-w-full overflow-hidden flex flex-col gap-1 px-1 pb-2 text-center text-xs'

export const STORYFLOW_CATALOG_PICKER_TILE_IMAGE_CLASS = 'aspect-square w-full max-w-full object-contain'

export const STORYFLOW_CATALOG_PICKER_TILE_LABEL_CLASS =
  'block w-full min-w-0 max-w-full truncate leading-tight text-zinc-400'

export async function scrollActiveStoryflowCatalogStyleTab(refValue: unknown): Promise<void> {
  await nextTick()
  scrollActiveCatalogStyleTabIntoView(resolveStoryflowCatalogStyleTabListEl(refValue))
}