<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { useI18n } from '../../../../i18n'
import { STORYFLOW_EFFECT_ADD_KINDS, type StoryflowEffectAddKind } from '../../lib/storyflowEffectKinds'
import { paintStoryflowEffectPreview } from '../../lib/storyflowEffectPaint'
import { useStoryflowStore } from '../../stores/storyflow'

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

function onPickEffect(effectKind: StoryflowEffectAddKind): void {
  store.addEffect(effectKind)
  emit('close')
}

function effectPreviewCanvas(el: HTMLCanvasElement, kind: StoryflowEffectAddKind): void {
  const w = el.width
  const h = el.height
  const ctx = el.getContext('2d')
  if (!ctx) return
  paintStoryflowEffectPreview(ctx, kind, w, h, '#fbbf24', 0.75, 0.6)
}

function mountEffectPreview(canvas: HTMLCanvasElement | null, kind: StoryflowEffectAddKind): void {
  if (!canvas) return
  canvas.width = 96
  canvas.height = 64
  effectPreviewCanvas(canvas, kind)
}
</script>

<template>
  <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.effects.pickHint') }}</p>
  <div class="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto overflow-x-hidden">
    <Button
      v-for="kind in STORYFLOW_EFFECT_ADD_KINDS"
      :key="kind"
      type="button"
      variant="ghost"
      class="h-auto min-h-0 items-start justify-start gap-3 py-3 text-left"
      @click="onPickEffect(kind)"
    >
      <canvas
        :ref="(node) => mountEffectPreview(node as HTMLCanvasElement | null, kind)"
        class="size-24 shrink-0 rounded border border-line bg-zinc-900"
        aria-hidden="true"
      />
      <span>
        <span class="block text-sm font-semibold">{{ t(`storyflow.effects.kind.${kind}`) }}</span>
        <span class="mt-0.5 block text-xs text-zinc-400 whitespace-normal">{{ t(`storyflow.effects.kindDesc.${kind}`) }}</span>
      </span>
    </Button>
  </div>
</template>