<script setup lang="ts">
import {
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  Check,
  Crop,
  Expand,
  Redo2,
  RefreshCw,
  RotateCcw,
  Scan,
  Shrink,
  Undo2,
  ZoomIn,
  ZoomOut,
} from '@/lib/riboIcons'
import { Button } from '@/components/shadcn/button'
import { Slider } from '@/components/shadcn/slider'
import StudioNumberField from '@/components/studio/StudioNumberField.vue'
import { S } from '@/apps/frame-screensaver/lib/screensaverI18n'
import { useI18n } from '@/i18n'
import type { CropAspect } from '@shared/screensaverComposition'
import { computed } from 'vue'

const VIEW_ZOOM_MIN = 0.25
const VIEW_ZOOM_MAX = 4
const VIEW_ZOOM_STEP = 0.05

const props = defineProps<{
  viewLabel: string
  zoom: number
  cropEditing: boolean
  cropAspect: CropAspect
  customAspectW: number
  customAspectH: number
  mediaWidth: number
  mediaHeight: number
}>()

const emit = defineEmits<{
  'update:zoom': [number]
  'update:cropEditing': [boolean]
  'update:customAspectW': [number]
  'update:customAspectH': [number]
  resetView: []
  fitContain: []
  fitCover: []
  centerHorizontal: []
  centerVertical: []
  resetTransform: []
  undo: []
  redo: []
  setCropAspect: [aspect: CropAspect]
  resetCrop: []
  viewZoomChanged: []
}>()

const { t } = useI18n()

const cropAspects = computed(
  () =>
    [
      ['free', t(S('canvas.cropAspects.free'))],
      ['16:9', t(S('canvas.cropAspects.r169'))],
      ['4:3', t(S('canvas.cropAspects.r43'))],
      ['3:2', t(S('canvas.cropAspects.r32'))],
      ['1:1', t(S('canvas.cropAspects.r11'))],
      ['original', t(S('canvas.cropAspects.original'))],
      ['custom', t(S('canvas.cropAspects.custom'))],
    ] as const,
)

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function setZoom(next: number): void {
  emit('update:zoom', clamp(next, VIEW_ZOOM_MIN, VIEW_ZOOM_MAX))
  emit('viewZoomChanged')
}

function onZoomSliderChange(value: number[] | undefined): void {
  const next = value?.[0]
  if (next === undefined || Number.isNaN(next)) return
  setZoom(next)
}
</script>

<template>
  <div class="mb-3 flex max-w-full flex-wrap items-center gap-1">
    <span class="text-xs text-zinc-500">{{ viewLabel }}</span>
    <Button
      variant="ghost"
      class="px-2 py-1"
      type="button"
      :aria-label="t(S('canvas.zoomOut'))"
      :title="t(S('canvas.zoomOut'))"
      @click="setZoom(zoom - 0.1)"
    >
      <ZoomOut :size="16" />
    </Button>
    <Slider
      class="w-24 min-w-24 flex-1 sm:w-28 sm:flex-none"
      :model-value="[zoom]"
      :min="VIEW_ZOOM_MIN"
      :max="VIEW_ZOOM_MAX"
      :step="VIEW_ZOOM_STEP"
      :aria-label="t(S('canvas.viewZoom'))"
      @update:model-value="onZoomSliderChange"
    />
    <Button
      variant="ghost"
      class="px-2 py-1"
      type="button"
      :aria-label="t(S('canvas.zoomIn'))"
      :title="t(S('canvas.zoomIn'))"
      @click="setZoom(zoom + 0.1)"
    >
      <ZoomIn :size="16" />
    </Button>
    <Button
      variant="ghost"
      class="px-2 py-1"
      type="button"
      :aria-label="t(S('canvas.fitView'))"
      :title="t(S('canvas.fitView'))"
      @click="emit('resetView')"
    >
      <Scan :size="16" />
    </Button>
    <Button
      variant="ghost"
      class="px-2 py-1"
      type="button"
      :aria-label="t(S('canvas.resetZoom'))"
      :title="t(S('canvas.resetZoom'))"
      @click="emit('resetView')"
    >
      <RotateCcw :size="16" />
    </Button>
    <Button
      variant="ghost"
      class="px-2 py-1"
      type="button"
      :aria-label="t(S('canvas.fitImage'))"
      :title="t(S('canvas.fitImage'))"
      @click="emit('fitContain')"
    >
      <Shrink :size="16" />
    </Button>
    <Button
      variant="ghost"
      class="px-2 py-1"
      type="button"
      :aria-label="t(S('canvas.fillCanvas'))"
      :title="t(S('canvas.fillCanvas'))"
      @click="emit('fitCover')"
    >
      <Expand :size="16" />
    </Button>
    <Button
      variant="ghost"
      class="px-2 py-1"
      type="button"
      :aria-label="t(S('canvas.centerHorizontal'))"
      :title="t(S('canvas.centerHorizontal'))"
      @click="emit('centerHorizontal')"
    >
      <AlignHorizontalJustifyCenter :size="16" />
    </Button>
    <Button
      variant="ghost"
      class="px-2 py-1"
      type="button"
      :aria-label="t(S('canvas.centerVertical'))"
      :title="t(S('canvas.centerVertical'))"
      @click="emit('centerVertical')"
    >
      <AlignVerticalJustifyCenter :size="16" />
    </Button>
    <Button
      variant="ghost"
      class="px-2 py-1"
      type="button"
      :aria-label="t(S('canvas.reset'))"
      :title="t(S('canvas.reset'))"
      @click="emit('resetTransform')"
    >
      <RefreshCw :size="16" />
    </Button>
    <Button
      class="px-2 py-1"
      :variant="cropEditing ? 'default' : 'ghost'"
      type="button"
      :aria-label="cropEditing ? t(S('canvas.doneCropping')) : t(S('canvas.cropToggle'))"
      :title="cropEditing ? t(S('canvas.doneCropping')) : t(S('canvas.cropToggle'))"
      @click="emit('update:cropEditing', !cropEditing)"
    >
      <Check v-if="cropEditing" :size="16" />
      <Crop v-else :size="16" />
    </Button>
    <slot name="toolbar-trailing" />
    <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.undo'))" :title="t(S('canvas.undo'))" @click="emit('undo')">
      <Undo2 :size="16" />
    </Button>
    <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.redo'))" :title="t(S('canvas.redo'))" @click="emit('redo')">
      <Redo2 :size="16" />
    </Button>
  </div>
  <div v-if="cropEditing" class="mb-2 flex flex-wrap items-center gap-2">
    <Button
      v-for="item in cropAspects"
      :key="item[0]"
      class="text-xs"
      :variant="cropAspect === item[0] ? 'default' : 'ghost'"
      type="button"
      @click="emit('setCropAspect', item[0] as CropAspect)"
    >
      {{ item[1] }}
    </Button>
    <template v-if="cropAspect === 'custom'">
      <StudioNumberField
        :model-value="customAspectW"
        class="w-24"
        :min="1"
        :max="100"
        :aria-label="t(S('canvas.cropAspects.customWidth'))"
        @update:model-value="emit('update:customAspectW', $event); emit('setCropAspect', 'custom')"
      />
      <StudioNumberField
        :model-value="customAspectH"
        class="w-24"
        :min="1"
        :max="100"
        :aria-label="t(S('canvas.cropAspects.customHeight'))"
        @update:model-value="emit('update:customAspectH', $event); emit('setCropAspect', 'custom')"
      />
    </template>
    <Button variant="ghost" size="xs" type="button" @click="emit('resetCrop')">{{ t(S('canvas.cropAspects.reset')) }}</Button>
  </div>
</template>