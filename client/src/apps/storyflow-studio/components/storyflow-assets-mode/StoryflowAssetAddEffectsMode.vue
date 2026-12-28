<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Button } from '@/components/shadcn/button'
import { subscribeStoryflowCloudSpritesReady } from '../../lib/storyflowCloudPaint'
import { useI18n } from '../../../../i18n'
import { STORYFLOW_EFFECT_ADD_KINDS, type StoryflowEffectAddKind } from '../../lib/storyflowEffectKinds'
import { paintStoryflowEffectPreview } from '../../lib/storyflowEffectPaint'
import { useStoryflowStore } from '../../stores/storyflow'

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()
const cloudPreviewPass = ref(0)

let unsubscribeCloudReady: (() => void) | null = null

onMounted(() => {
  unsubscribeCloudReady = subscribeStoryflowCloudSpritesReady(() => {
    cloudPreviewPass.value += 1
  })
})

onBeforeUnmount(() => {
  unsubscribeCloudReady?.()
})

function onPickEffect(effectKind: StoryflowEffectAddKind): void {
  store.addEffect(effectKind)
  emit('close')
}

function effectPreviewCanvas(el: HTMLCanvasElement, kind: StoryflowEffectAddKind): void {
  const w = el.width
  const h = el.height
  const ctx = el.getContext('2d')
  if (!ctx) return
  paintStoryflowEffectPreview(ctx, kind, w, h, 0.85)
}

function mountEffectPreview(canvas: HTMLCanvasElement | null, kind: StoryflowEffectAddKind): void {
  if (!canvas) return
  canvas.width = 140
  canvas.height = 88
  effectPreviewCanvas(canvas, kind)
}
</script>

<template>
  <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.effects.pickHint') }}</p>
  <div class="max-h-72 grid grid-cols-2 gap-2 overflow-y-auto overflow-x-hidden">
    <Button
      v-for="kind in STORYFLOW_EFFECT_ADD_KINDS"
      :key="kind"
      type="button"
      variant="ghost"
      class="h-auto min-h-0 flex flex-col gap-1 py-2 text-xs"
      @click="onPickEffect(kind)"
    >
      <canvas
        :key="`${kind}-${cloudPreviewPass}`"
        :ref="(node) => mountEffectPreview(node as HTMLCanvasElement | null, kind)"
        class="aspect-[5/3] w-full rounded border border-line bg-zinc-900"
        aria-hidden="true"
      />
      <span class="truncate text-left text-sm font-semibold">{{ t(`storyflow.effects.kind.${kind}`) }}</span>
    </Button>
  </div>
</template>