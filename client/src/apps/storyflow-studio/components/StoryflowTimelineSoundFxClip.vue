<script setup lang="ts">
import { AudioWaveform, ExternalLink } from '@/lib/riboIcons'
import { Button } from '@/components/shadcn/button'
import { computed } from 'vue'
import type { TimelineClipGestureMode } from './StoryflowTimelineClip.vue'
import type { StoryflowSoundFxClip } from '@shared/storyflowSoundFx'

const props = defineProps<{
  clip: StoryflowSoundFxClip
  globalStartSec: number
  globalEndSec: number
  linked: boolean
  pixelsPerSec: number
  selected?: boolean
}>()

const emit = defineEmits<{
  select: []
  gestureStart: [mode: TimelineClipGestureMode, event: PointerEvent]
  contextmenu: [event: MouseEvent]
}>()

const style = computed(() => {
  const pps = props.pixelsPerSec
  const start = props.globalStartSec * pps
  const width = Math.max(12, (props.globalEndSec - props.globalStartSec) * pps)
  return { left: `${start}px`, width: `${width}px` }
})

function onGesture(mode: TimelineClipGestureMode, event: PointerEvent): void {
  if (event.button !== 0) return
  event.preventDefault()
  event.stopPropagation()
  emit('gestureStart', mode, event)
}
</script>

<template>
  <div
    class="absolute top-1 bottom-1 flex min-w-[12px] overflow-hidden rounded border border-amber-600/50 bg-amber-500/15 text-[10px] text-amber-950 dark:border-amber-500/60 dark:bg-amber-500/20 dark:text-amber-100"
    :class="selected ? 'ring-1 ring-amber-500' : ''"
    :style="style"
    :title="clip.label"
    @contextmenu.prevent="emit('contextmenu', $event)"
  >
    <Button
      type="button"
      variant="ghost"
      class="z-10 h-auto min-h-0 w-2 shrink-0 cursor-ew-resize rounded-none border-0 p-0 touch-none bg-black/8 hover:bg-black/15"
      @pointerdown="onGesture('resize-start', $event)"
    />
    <Button
      type="button"
      variant="ghost"
      class="h-auto min-h-0 min-w-0 flex-1 cursor-grab justify-start gap-1 truncate rounded-none border-0 px-1 text-left font-medium active:cursor-grabbing"
      @click.stop="emit('select')"
      @pointerdown="onGesture('move', $event)"
    >
      <AudioWaveform class="size-3 shrink-0 opacity-80" aria-hidden="true" />
      <ExternalLink v-if="linked" class="size-3 shrink-0 text-amber-700 dark:text-amber-200" aria-hidden="true" />
      <span class="truncate">{{ clip.label }}</span>
    </Button>
    <Button
      type="button"
      variant="ghost"
      class="z-10 h-auto min-h-0 w-2 shrink-0 cursor-ew-resize rounded-none border-0 p-0 touch-none bg-black/8 hover:bg-black/15"
      @pointerdown="onGesture('resize-end', $event)"
    />
  </div>
</template>