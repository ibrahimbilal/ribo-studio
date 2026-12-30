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

export async function scrollActiveStoryflowCatalogStyleTab(refValue: unknown): Promise<void> {
  await nextTick()
  scrollActiveCatalogStyleTabIntoView(resolveStoryflowCatalogStyleTabListEl(refValue))
}