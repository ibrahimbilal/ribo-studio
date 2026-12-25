<script setup lang="ts">
import { elementVisualStateAt, type ElementVisualState } from '@shared/storyflowAnimationTimeline'
import type { StoryflowChartElement, StoryflowIconElement } from '@shared/storyflowProject'
import { onMounted, ref, watch } from 'vue'
import { storyflowIconNeedsRasterPaint } from '@shared/storyflowIconSvg'
import { storyflowBuiltinIconSvg } from '../lib/storyflowBuiltinIcons'
import { ensureStoryflowIconRaster } from '../lib/storyflowIconRasterCache'
import { paintStoryflowChart, paintStoryflowIcon } from '../lib/storyflowVisualPaint'

const props = defineProps<{
  kind: 'icon' | 'chart'
  icon?: StoryflowIconElement
  chart?: StoryflowChartElement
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
  const el = props.kind === 'icon' ? props.icon : props.chart
  if (!el) return null
  return elementVisualStateAt(props.sceneLocalTimeSec, props.sceneDurationSec, el)
}

function paint(): void {
  const canvas = canvasRef.value
  const el = props.kind === 'icon' ? props.icon : props.chart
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
  const state = visualState()
  if (props.kind === 'icon' && props.icon) {
    paintStoryflowIcon(ctx, props.icon, cssW, cssH, props.layoutScale, state)
  } else if (props.kind === 'chart' && props.chart) {
    paintStoryflowChart(ctx, props.chart, cssW, cssH, props.layoutScale, state)
  }
}

async function warmIconRaster(): Promise<void> {
  if (!props.icon) return
  const raw = storyflowBuiltinIconSvg(props.icon.iconId)
  if (!raw || !storyflowIconNeedsRasterPaint(raw)) return
  await ensureStoryflowIconRaster(props.icon.iconId, props.icon.color, props.icon.strokeWidth)
  paint()
}

onMounted(() => {
  void warmIconRaster().then(() => paint())
})
watch(
  () => [props.icon, props.chart, props.sceneLocalTimeSec, props.previewActive, props.hoverState, props.layoutScale],
  () => {
    void warmIconRaster().then(() => paint())
  },
  { deep: true },
)
</script>

<template>
  <canvas ref="canvasRef" class="pointer-events-none h-full w-full" aria-hidden="true" />
</template>