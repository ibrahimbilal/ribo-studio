<script setup lang="ts">
import type { StoryflowImageElement, StoryflowVideoElement } from '@shared/storyflowProject'
import type {
  StoryflowCharacterElement,
  StoryflowIconElement,
  StoryflowAnimalElement,
} from '@shared/storyflowElements'
import { storyflowContentAlignFromCell, type StoryflowContentAlignCell } from '@shared/storyflowLayout'
import AppContentPositionGrid from '../../../components/studio/AppContentPositionGrid.vue'
import { useI18n, type MessageKey } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const props = defineProps<{
  element: StoryflowIconElement | StoryflowImageElement | StoryflowVideoElement | StoryflowCharacterElement | StoryflowAnimalElement
}>()

const store = useStoryflowStore()
const { t } = useI18n()

const CELL_LABEL_KEYS: Record<StoryflowContentAlignCell, MessageKey> = {
  'top-left': 'storyflow.contentPosition.topLeft',
  'top-center': 'storyflow.contentPosition.topCenter',
  'top-right': 'storyflow.contentPosition.topRight',
  'middle-left': 'storyflow.contentPosition.middleLeft',
  center: 'storyflow.contentPosition.center',
  'middle-right': 'storyflow.contentPosition.middleRight',
  'bottom-left': 'storyflow.contentPosition.bottomLeft',
  'bottom-center': 'storyflow.contentPosition.bottomCenter',
  'bottom-right': 'storyflow.contentPosition.bottomRight',
}

function cellAriaLabel(cell: StoryflowContentAlignCell): string {
  return t(CELL_LABEL_KEYS[cell])
}

function onContentAlignCell(cell: StoryflowContentAlignCell): void {
  const { alignH, alignV } = storyflowContentAlignFromCell(cell)
  patchAlign(alignH, alignV)
}

function patchAlign(alignH: typeof props.element.alignH, alignV: typeof props.element.alignV): void {
  if (props.element.kind === 'icon') {
    store.patchIconSelected({ alignH, alignV })
    return
  }
  if (props.element.kind === 'image' || props.element.kind === 'video') {
    store.patchSelectedElement({ alignH, alignV })
    return
  }
  if (props.element.kind === 'character') {
    store.patchCharacterSelected({ alignH, alignV })
    return
  }
  store.patchAnimalSelected({ alignH, alignV })
}
</script>

<template>
  <AppContentPositionGrid
    :label="t('storyflow.inspector.contentPosition')"
    :align-h="element.alignH"
    :align-v="element.alignV"
    :cell-aria-label="cellAriaLabel"
    @cell-select="onContentAlignCell"
  />
</template>