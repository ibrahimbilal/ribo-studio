<script setup lang="ts">
import type { StoryflowElement } from '@shared/storyflowProject'
import { Image as ImageIcon, ShapeCollection, Type, Video } from '@/lib/riboIcons'
import { Button } from '@/components/shadcn/button'
import { computed } from 'vue'

export interface TimelineElementClip {
  sceneId: string
  sceneName: string
  element: StoryflowElement
  globalStart: number
  globalEnd: number
}

export type TimelineClipGestureMode = 'move' | 'resize-start' | 'resize-end'

const props = defineProps<{
  clip: TimelineElementClip
  pixelsPerSec: number
  selected: boolean
  dimmed: boolean
  label: string
  title: string
}>()

const emit = defineEmits<{
  select: []
  'gesture-start': [mode: TimelineClipGestureMode, event: PointerEvent]
  contextmenu: [event: MouseEvent]
}>()

const barStyle = computed(() => {
  const widthPx = Math.max(10, (props.clip.globalEnd - props.clip.globalStart) * props.pixelsPerSec)
  return {
    left: `${props.clip.globalStart * props.pixelsPerSec}px`,
    width: `${widthPx}px`,
  }
})

const toneClass = computed(() =>
  props.clip.element.kind === 'text'
    ? 'border-teal-600/45 bg-teal-500/15 text-teal-900 hover:bg-teal-500/25 dark:border-teal-600/50 dark:bg-teal-600/25 dark:text-teal-50 dark:hover:bg-teal-600/40'
    : 'border-sky-600/45 bg-sky-500/15 text-sky-900 hover:bg-sky-500/25 dark:border-sky-600/50 dark:bg-sky-700/30 dark:text-sky-50 dark:hover:bg-sky-700/45',
)

const ringClass = computed(() =>
  props.selected
    ? props.clip.element.kind === 'text'
      ? 'ring-1 ring-teal-600/50 dark:ring-teal-300'
      : 'ring-1 ring-sky-600/50 dark:ring-sky-300'
    : '',
)

const kindIcon = computed(() => {
  if (props.clip.element.kind === 'text') return Type
  if (props.clip.element.kind === 'image') return ImageIcon
  if (props.clip.element.kind === 'video') return Video
  return ShapeCollection
})

function onGesture(mode: TimelineClipGestureMode, event: PointerEvent): void {
  if (event.button !== 0) return
  event.preventDefault()
  event.stopPropagation()
  emit('gesture-start', mode, event)
}
</script>

<template>
  <div
    class="absolute top-1 bottom-1 flex min-w-[10px] overflow-hidden rounded border text-[10px]"
    :class="[toneClass, ringClass, dimmed ? 'opacity-55 saturate-75' : '']"
    :style="barStyle"
    :title="title"
    @contextmenu.prevent="emit('contextmenu', $event)"
  >
    <Button
      type="button"
      variant="ghost"
      class="z-10 h-auto min-h-0 w-2 shrink-0 cursor-ew-resize rounded-none border-0 p-0 touch-none bg-black/8 hover:bg-black/15 dark:bg-white/10 dark:hover:bg-white/25"
      :aria-label="`${label} trim start`"
      @pointerdown="onGesture('resize-start', $event)"
    />
    <Button
      type="button"
      variant="ghost"
      class="h-auto min-h-0 min-w-0 flex-1 cursor-grab justify-start gap-1 truncate rounded-none border-0 px-1 text-left font-normal active:cursor-grabbing"
      @click.stop="emit('select')"
      @pointerdown="onGesture('move', $event)"
    >
      <component :is="kindIcon" class="size-3 shrink-0 opacity-80" aria-hidden="true" />
      <span class="truncate">{{ label }}</span>
    </Button>
    <Button
      type="button"
      variant="ghost"
      class="z-10 h-auto min-h-0 w-2 shrink-0 cursor-ew-resize rounded-none border-0 p-0 touch-none bg-black/8 hover:bg-black/15 dark:bg-white/10 dark:hover:bg-white/25"
      :aria-label="`${label} trim end`"
      @pointerdown="onGesture('resize-end', $event)"
    />
  </div>
</template>