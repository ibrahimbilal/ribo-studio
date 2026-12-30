<script setup lang="ts">
import { elementVisualStateAt, type ElementVisualState } from '@shared/storyflowAnimationTimeline'
import { paintStoryflowTextForExport } from '@shared/storyflowTextExportPaint'
import type { StoryflowTextElement } from '@shared/storyflowProject'
import { computed, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  element: StoryflowTextElement
  layoutScale: number
  sceneDurationSec: number
  sceneLocalTimeSec: number
  previewActive: boolean
  hoverState: ElementVisualState | null
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

const pixelWidth = computed(() => Math.max(1, Math.round(props.element.width * props.layoutScale)))
const pixelHeight = computed(() => Math.max(1, Math.round(props.element.height * props.layoutScale)))

function resolveVisualState(): ElementVisualState {
  if (props.hoverState) return props.hoverState
  if (!props.previewActive) {
    return {
      lifecycle: 'hold',
      activeSlot: 'none',
      presetId: null,
      durationSec: 0,
      easing: 'ease',
      localSec: 0,
      opacityMultiplier: props.element.opacity,
      hidden: false,
      entranceComplete: true,
    }
  }
  return elementVisualStateAt(props.sceneLocalTimeSec, props.sceneDurationSec, props.element)
}

function paint(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const w = pixelWidth.value
  const h = pixelHeight.value
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  const visualState = resolveVisualState()
  paintStoryflowTextForExport(ctx, props.element, visualState, {
    width: w,
    height: h,
    layoutScale: props.layoutScale,
    sceneTimeSec: props.sceneLocalTimeSec,
    sceneDurationSec: props.sceneDurationSec,
    measure: {
      measureWidth: (text) => {
        configureMeasureFont(ctx)
        return ctx.measureText(text).width
      },
    },
  })
}

function configureMeasureFont(ctx: CanvasRenderingContext2D): void {
  const fontSize = Math.max(1, props.element.fontSize * props.layoutScale)
  ctx.font = `${props.element.fontWeight} ${fontSize}px ${props.element.fontFamily}`
}

watch(
  () => [
    props.element,
    props.layoutScale,
    props.sceneDurationSec,
    props.sceneLocalTimeSec,
    props.previewActive,
    props.hoverState,
  ],
  () => paint(),
  { deep: true },
)

onMounted(() => paint())
</script>

<template>
  <canvas
    ref="canvasRef"
    class="pointer-events-none block h-full w-full"
    :width="pixelWidth"
    :height="pixelHeight"
    aria-hidden="true"
  />
</template>