<script setup lang="ts">
import {
  storyflowContentAlignFromCell,
  storyflowContentAlignToCell,
  STORYFLOW_CONTENT_ALIGN_GRID,
  type StoryflowContentAlignCell,
  type StoryflowContentAlignH,
  type StoryflowContentAlignV,
} from '@shared/storyflowLayout'
import { Button } from '@/components/shadcn/button'
import {
  SquareArrowDown02,
  SquareArrowDownLeft,
  SquareArrowDownRight,
  SquareArrowLeft02,
  SquareArrowRight02,
  SquareArrowUp02,
  SquareArrowUpLeft,
  SquareArrowUpRight02,
  SquareDot,
} from '@/lib/riboIcons'
import type { Component } from 'vue'
import { computed } from 'vue'

const ICONS: Record<StoryflowContentAlignCell, Component> = {
  'top-left': SquareArrowUpLeft,
  'top-center': SquareArrowUp02,
  'top-right': SquareArrowUpRight02,
  'middle-left': SquareArrowLeft02,
  center: SquareDot,
  'middle-right': SquareArrowRight02,
  'bottom-left': SquareArrowDownLeft,
  'bottom-center': SquareArrowDown02,
  'bottom-right': SquareArrowDownRight,
}

const alignH = defineModel<StoryflowContentAlignH>('alignH', { required: true })
const alignV = defineModel<StoryflowContentAlignV>('alignV', { required: true })

const props = defineProps<{
  label?: string
  cellAriaLabel?: (cell: StoryflowContentAlignCell) => string
}>()

const emit = defineEmits<{
  cellSelect: [StoryflowContentAlignCell]
}>()

const activeCell = computed(() => storyflowContentAlignToCell(alignH.value, alignV.value))

const cells = STORYFLOW_CONTENT_ALIGN_GRID.map((id) => ({
  id,
  icon: ICONS[id],
}))

function selectCell(cell: StoryflowContentAlignCell): void {
  const next = storyflowContentAlignFromCell(cell)
  emit('cellSelect', cell)
  alignH.value = next.alignH
  alignV.value = next.alignV
}

function ariaFor(cell: StoryflowContentAlignCell): string {
  return props.cellAriaLabel?.(cell) ?? cell
}
</script>

<template>
  <div class="block">
    <p v-if="label" class="section-label mb-2">{{ label }}</p>
    <div class="grid max-w-max grid-cols-3 gap-2 mx-auto">
      <Button
        v-for="item in cells"
        :key="item.id"
        type="button"
        size="icon-lg"
        :variant="activeCell === item.id ? 'default' : 'ghost'"
        :aria-label="ariaFor(item.id)"
        :title="ariaFor(item.id)"
        @click="selectCell(item.id)"
      >
        <component :is="item.icon" class="size-4" aria-hidden="true" />
      </Button>
    </div>
  </div>
</template>