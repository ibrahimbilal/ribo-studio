<script setup lang="ts">
import { elementVisualStateAt, type ElementVisualState } from '@shared/storyflowAnimationTimeline'
import { paintStoryflowTextForExport } from '@shared/storyflowTextExportPaint'
import type { StoryflowTextElement } from '@shared/storyflowProject'
import { storyflowTextUsesSplitAnimation } from '@shared/storyflowTextStyle'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  elementVisualStateForTextSettingsPreview,
  elementWithHoverAnimation,
  sceneTimeSecForHoverPreview,
  storyflowTextEditorRestingSceneTimeSec,
  textAnimationPreviewKind,
  textHoverPreviewDurationSec,
} from '../lib/storyflowTextHoverPreview'
import { useStoryflowStore } from '../stores/storyflow'

const props = defineProps<{
  element: StoryflowTextElement
  layoutScale: number
  sceneDurationSec: number
  sceneLocalTimeSec: number
  previewActive: boolean
  /** When false (default export preview), editor paints resting text unless hover/live preview runs. */
  pinSceneTimeToPlayhead?: boolean
  hoverState: ElementVisualState | null
}>()

const store = useStoryflowStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const previewElapsedSec = ref(0)

const pixelWidth = computed(() => Math.max(1, Math.round(props.element.width * props.layoutScale)))
const pixelHeight = computed(() => Math.max(1, Math.round(props.element.height * props.layoutScale)))

const usesSplit = computed(() =>
  props.element.textAnimation ? storyflowTextUsesSplitAnimation(props.element.textAnimation) : false,
)

function livePreviewState(): ElementVisualState | null {
  const live = store.textAnimationLivePreview
  if (!live || live.elementId !== props.element.id) return null
  const kind = textAnimationPreviewKind(props.element.textAnimation?.appliesTo ?? 'entrance')
  return elementVisualStateForTextSettingsPreview(props.element, kind)
}

function canvasPreviewState(): ElementVisualState | null {
  return props.hoverState ?? livePreviewState()
}

const editHoldVisualState = (): ElementVisualState => ({
  lifecycle: 'hold',
  activeSlot: 'none',
  presetId: null,
  durationSec: 0,
  easing: 'ease',
  localSec: 0,
  opacityMultiplier: props.element.opacity,
  hidden: false,
  entranceComplete: true,
})

function usePlayheadTimeline(): boolean {
  if (canvasPreviewState()) return false
  return props.pinSceneTimeToPlayhead !== false
}

function resolveVisualState(): ElementVisualState {
  const canvasPreview = canvasPreviewState()
  if (canvasPreview) return canvasPreview
  if (!usePlayheadTimeline()) {
    return editHoldVisualState()
  }
  return elementVisualStateAt(props.sceneLocalTimeSec, props.sceneDurationSec, props.element)
}

function paintSceneTimeSec(): number {
  const preview = canvasPreviewState()
  if (!preview && !usePlayheadTimeline()) {
    return storyflowTextEditorRestingSceneTimeSec(props.element)
  }
  if (!preview || !usesSplit.value) return props.sceneLocalTimeSec
  let paintElement = props.element
  if (props.hoverState) {
    paintElement = elementWithHoverAnimation(props.element, props.hoverState)
  }
  return sceneTimeSecForHoverPreview(paintElement, preview, previewElapsedSec.value)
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
  let paintElement = props.element
  if (props.hoverState && usesSplit.value) {
    paintElement = elementWithHoverAnimation(props.element, props.hoverState)
  }
  paintStoryflowTextForExport(ctx, paintElement, visualState, {
    width: w,
    height: h,
    layoutScale: props.layoutScale,
    sceneTimeSec: paintSceneTimeSec(),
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

let rafId = 0
let previewStartMs = 0
let settingsPreviewMaxSec = 0

function stopPreviewLoop(): void {
  if (rafId) cancelAnimationFrame(rafId)
  rafId = 0
  previewElapsedSec.value = 0
}

function tick(now: number): void {
  previewElapsedSec.value = (now - previewStartMs) / 1000
  paint()
  const hover = props.hoverState
  const live = store.textAnimationLivePreview
  if (hover && usesSplit.value) {
    rafId = requestAnimationFrame(tick)
    return
  }
  if (live?.elementId === props.element.id && usesSplit.value) {
    if (previewElapsedSec.value >= settingsPreviewMaxSec) {
      store.clearTextAnimationLivePreview()
      stopPreviewLoop()
      paint()
      return
    }
    rafId = requestAnimationFrame(tick)
    return
  }
  stopPreviewLoop()
}

function startPreviewLoopIfNeeded(): void {
  stopPreviewLoop()
  const preview = canvasPreviewState()
  if (!preview || !usesSplit.value) {
    paint()
    return
  }
  settingsPreviewMaxSec = textHoverPreviewDurationSec(props.element, preview)
  previewStartMs = performance.now()
  rafId = requestAnimationFrame(tick)
}

watch(
  () => [
    props.element,
    props.layoutScale,
    props.sceneDurationSec,
    props.sceneLocalTimeSec,
    props.previewActive,
    props.hoverState,
    store.textAnimationLivePreview,
  ],
  () => startPreviewLoopIfNeeded(),
  { deep: true },
)

onMounted(() => startPreviewLoopIfNeeded())

onBeforeUnmount(() => stopPreviewLoop())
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