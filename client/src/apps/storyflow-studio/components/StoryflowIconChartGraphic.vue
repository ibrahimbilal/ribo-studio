<script setup lang="ts">
import { elementVisualStateAt, type ElementVisualState } from '@shared/storyflowAnimationTimeline'
import type { StoryflowIconElement } from '@shared/storyflowProject'
import { onMounted, ref, watch } from 'vue'
import { storyflowIconNeedsRasterPaint } from '@shared/storyflowIconSvg'
import { storyflowBuiltinIconSvg } from '../lib/storyflowBuiltinIcons'
import { ensureStoryflowIconRaster } from '../lib/storyflowIconRasterCache'
import { paintStoryflowIcon } from '../lib/storyflowVisualPaint'

const props = defineProps<{
  icon: StoryflowIconElement
  layoutScale: number
  sceneDurationSec: number
  sceneLocalTimeSec: number
  previewActive: boolean
  hoverState: ElementVisualState | null
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

function visualState(): ElementVisualState | null {
  if (props.hoverState) return props.hoverState
  if (!props.previewActive) return null
  return elementVisualStateAt(props.sceneLocalTimeSec, props.sceneDurationSec, props.icon)
}

function paint(): void {
  const canvas = canvasRef.value
  const el = props.icon
  if (!canvas || !el) return
  const dpr = window.devicePixelRatio || 1
  const cssW = el.width * props.layoutScale
  const cssH = el.height * props.layoutScale
  canvas.width = Math.max(1, Math.round(cssW * dpr))
  canvas.height = Math.max(1, Math.round(cssH * dpr))
  canvas.style.width = `${cssW}px`
  canvas.style.height = `${cssH}px`
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, cssW, cssH)
  paintStoryflowIcon(ctx, el, cssW, cssH, props.layoutScale, visualState())
}

async function warmIconRaster(): Promise<void> {
  const raw = storyflowBuiltinIconSvg(props.icon.iconId)
  if (!raw || !storyflowIconNeedsRasterPaint(raw)) return
  await ensureStoryflowIconRaster(props.icon.iconId, props.icon.color, props.icon.strokeWidth)
  paint()
}

onMounted(() => {
  void warmIconRaster().then(() => paint())
})
watch(
  () => [props.icon, props.sceneLocalTimeSec, props.previewActive, props.hoverState, props.layoutScale],
  () => {
    void warmIconRaster().then(() => paint())
  },
  { deep: true },
)
</script>

<template>
  <canvas ref="canvasRef" class="pointer-events-none h-full w-full" aria-hidden="true" />
</template>