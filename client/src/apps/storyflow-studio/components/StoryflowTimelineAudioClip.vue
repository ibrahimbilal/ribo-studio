<script setup lang="ts">
import type { StoryflowTimelineAudioClip } from '@shared/storyflowAudioTimeline'
import { Mic, Music2 } from '@/lib/riboIcons'
import { Button } from '@/components/shadcn/button'
import { computed } from 'vue'
import type { TimelineClipGestureMode } from './StoryflowTimelineClip.vue'

const props = defineProps<{
  clip: StoryflowTimelineAudioClip
  pixelsPerSec: number
  selected?: boolean
  dimmed?: boolean
  label: string
}>()

const emit = defineEmits<{
  select: []
  gestureStart: [mode: TimelineClipGestureMode, event: PointerEvent]
  contextmenu: [event: MouseEvent]
}>()

const style = computed(() => {
  const pps = props.pixelsPerSec
  const start = props.clip.globalStartSec * pps
  const width = Math.max(12, (props.clip.globalEndSec - props.clip.globalStartSec) * pps)
  return { left: `${start}px`, width: `${width}px` }
})

const toneClass = computed(() => {
  if (props.clip.kind === 'background') {
    return 'border-emerald-600/50 bg-emerald-500/15 text-emerald-900 hover:bg-emerald-500/25 dark:border-emerald-500/60 dark:bg-emerald-500/20 dark:text-emerald-100 dark:hover:bg-emerald-500/30'
  }
  if (props.clip.kind === 'continuous') {
    return 'border-violet-600/50 bg-violet-500/15 text-violet-900 hover:bg-violet-500/25 dark:border-violet-500/60 dark:bg-violet-500/20 dark:text-violet-100 dark:hover:bg-violet-500/30'
  }
  return 'border-sky-600/50 bg-sky-500/15 text-sky-900 hover:bg-sky-500/25 dark:border-sky-500/60 dark:bg-sky-500/20 dark:text-sky-100 dark:hover:bg-sky-500/30'
})

const ringClass = computed(() => {
  if (!props.selected) return ''
  if (props.clip.kind === 'background') return 'ring-1 ring-emerald-600/50 dark:ring-emerald-300'
  if (props.clip.kind === 'continuous') return 'ring-1 ring-violet-600/50 dark:ring-violet-300'
  return 'ring-1 ring-sky-600/50 dark:ring-sky-300'
})

const kindIcon = computed(() => (props.clip.kind === 'background' ? Music2 : Mic))

function onGesture(mode: TimelineClipGestureMode, event: PointerEvent): void {
  if (event.button !== 0) return
  event.preventDefault()
  event.stopPropagation()
  emit('gestureStart', mode, event)
}
</script>

<template>
  <div
    class="absolute top-1 bottom-1 flex min-w-[12px] overflow-hidden rounded border text-[10px]"
    :class="[toneClass, ringClass, dimmed ? 'opacity-45' : '']"
    :style="style"
    :title="label"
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
      class="h-auto min-h-0 min-w-0 flex-1 cursor-grab justify-start gap-1 truncate rounded-none border-0 px-1 text-left font-medium active:cursor-grabbing"
      @click.stop="emit('select')"
      @pointerdown="onGesture('move', $event)"
    >
      <component :is="kindIcon" class="size-3 shrink-0 opacity-80" aria-hidden="true" />
      <span class="truncate font-medium">{{ label }}</span>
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