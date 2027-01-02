<script setup lang="ts">
import { animationPresetById } from '@shared/storyflowAnimationPresets'
import { elementVisualStateAt, type ElementVisualState } from '@shared/storyflowAnimationTimeline'
import { storyflowContentObjectPosition } from '@shared/storyflowLayout'
import { sceneBackgroundColor, type StoryflowElement, type StoryflowTextElement } from '@shared/storyflowProject'
import { storyflowTextUsesSplitAnimation } from '@shared/storyflowTextStyle'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type CSSProperties } from 'vue'
import { Textarea } from '@/components/shadcn/textarea'
import { Sparkles } from '@/lib/riboIcons'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { useI18n } from '../../../i18n'
import { presentationForElement } from '../lib/storyflowAnimationStyle'
import {
  elementVisualStateForTextSettingsPreview,
  textAnimationPreviewKind,
} from '../lib/storyflowTextHoverPreview'
import { storyflowTextAnimationPresentation } from '../lib/storyflowTextPreviewPresentation'
import { useStoryflowContextMenuCoordinator } from '../lib/storyflowContextMenuDismiss'
import { storyflowEffectCssBlendMode } from '../lib/storyflowEffectKinds'
import {
  elementContentBoxSize,
  fitStoryflowPreviewFrame,
} from '../lib/storyflowPreviewAspectFit'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowElementContextMenu from './StoryflowElementContextMenu.vue'
import StoryflowCanvasVideo from './StoryflowCanvasVideo.vue'
import StoryflowShapeGraphic from './StoryflowShapeGraphic.vue'
import StoryflowChartGraphic from './StoryflowChartGraphic.vue'
import StoryflowIconChartGraphic from './StoryflowIconChartGraphic.vue'
import StoryflowExtendedGraphic from './StoryflowExtendedGraphic.vue'
import StoryflowTextGraphic from './StoryflowTextGraphic.vue'
import StoryflowPreviewControls from './StoryflowPreviewControls.vue'

const store = useStoryflowStore()
const { t } = useI18n()
const shell = ref<HTMLElement | null>(null)
const scale = ref(0.4)
const frameSize = ref({ width: 768, height: 432 })
const editingTextId = ref<string | null>(null)
const textEditorRef = ref<InstanceType<typeof Textarea> | null>(null)
const contextMenu = ref({ open: false, x: 0, y: 0 })
const storyflowContextMenus = useStoryflowContextMenuCoordinator()

storyflowContextMenus.onGlobalDismiss(() => {
  contextMenu.value.open = false
})

type Gesture =
  | { kind: 'move'; id: string; startX: number; startY: number; originX: number; originY: number }
  | {
      kind: 'resize'
      id: string
      handle: string
      startX: number
      startY: number
      originX: number
      originY: number
      originW: number
      originH: number
    }
  | { kind: 'rotate'; id: string; cx: number; cy: number; startAngle: number; originRot: number }

let gesture: Gesture | null = null
let resizeObserver: ResizeObserver | null = null

const exportW = computed(() => store.doc.export.width)
const exportH = computed(() => store.doc.export.height)
const elements = computed(() => [...store.scene.elements].sort((a, b) => a.zIndex - b.zIndex))
const sceneBackgroundUrl = computed(() => {
  const id = store.scene.backgroundAssetId
  return id ? (store.assetUrls[id] ?? null) : null
})
const blendSceneBackgroundUrl = computed(() => {
  const id = blendScene.value?.backgroundAssetId
  return id ? (store.assetUrls[id] ?? null) : null
})
const showCanvasEmptyHint = computed(() => !elements.value.length && !sceneBackgroundUrl.value)
const primarySceneBackgroundColor = computed(() => sceneBackgroundColor(store.scene))
const blendSceneBackgroundColor = computed(() =>
  blendScene.value ? sceneBackgroundColor(blendScene.value) : primarySceneBackgroundColor.value,
)
const blendScene = computed(() => {
  const blendId = store.transitionState?.blendSceneId
  if (!blendId) return null
  return store.doc.scenes.find((item) => item.id === blendId) ?? null
})
const blendElements = computed(() =>
  blendScene.value ? [...blendScene.value.elements].sort((a, b) => a.zIndex - b.zIndex) : [],
)
const blendMix = computed(() => store.transitionState?.blendMix ?? 0)
const transitionOverlay = computed(() => store.transitionState)
const previewActive = computed(() => store.playback.previewMode !== 'edit')
const reducedMotion = ref(false)

function handleCursor(handle: string): string {
  if (handle === 'nw' || handle === 'se') return 'nwse-resize'
  if (handle === 'ne' || handle === 'sw') return 'nesw-resize'
  if (handle === 'n' || handle === 's') return 'ns-resize'
  return 'ew-resize'
}

function hoverVisualState(el: StoryflowElement): ElementVisualState | null {
  const hover = store.animationHoverPreview
  if (!hover || hover.elementId !== el.id) return null
  const preset = animationPresetById(hover.presetId)
  if (!preset || preset.kind !== hover.kind) return null
  const slot = hover.kind === 'entrance' ? el.animation.entrance : el.animation.exit
  const durationSec = slot.durationSec || preset.defaultDurationSec
  if (hover.kind === 'entrance') {
    return {
      lifecycle: 'entrance',
      activeSlot: 'entrance',
      presetId: hover.presetId,
      durationSec,
      easing: slot.easing,
      localSec: 0,
      opacityMultiplier: el.opacity,
      hidden: false,
      entranceComplete: false,
    }
  }
  return {
    lifecycle: 'exit',
    activeSlot: 'exit',
    presetId: hover.presetId,
    durationSec,
    easing: slot.easing,
    localSec: 0,
    opacityMultiplier: el.opacity,
    hidden: false,
    entranceComplete: true,
  }
}

function textEditHoldPresentation(el: StoryflowTextElement) {
  return presentationForElement(
    {
      lifecycle: 'hold',
      activeSlot: 'none',
      presetId: null,
      durationSec: 0,
      easing: 'ease',
      localSec: 0,
      opacityMultiplier: el.opacity,
      hidden: false,
      entranceComplete: true,
    },
    false,
    reducedMotion.value,
  )
}

function textLivePreviewState(el: StoryflowTextElement): ElementVisualState | null {
  const live = store.textAnimationLivePreview
  if (!live || live.elementId !== el.id) return null
  const kind = textAnimationPreviewKind(el.textAnimation?.appliesTo ?? 'entrance')
  return elementVisualStateForTextSettingsPreview(el, kind)
}

function textPresentationForLiveState(
  el: StoryflowTextElement,
  state: ElementVisualState,
): ReturnType<typeof presentationForElement> {
  if (el.textAnimation && storyflowTextUsesSplitAnimation(el.textAnimation)) {
    return storyflowTextAnimationPresentation(el, state, reducedMotion.value)
  }
  return presentationForElement(state, true, reducedMotion.value)
}

function textAnimPresentationFor(sceneDuration: number, localTimeSec: number, el: StoryflowTextElement) {
  const hoverState = hoverVisualState(el)
  if (hoverState) {
    if (el.textAnimation && storyflowTextUsesSplitAnimation(el.textAnimation)) {
      return textEditHoldPresentation(el)
    }
    return textPresentationForLiveState(el, hoverState)
  }
  const liveState = textLivePreviewState(el)
  if (liveState) {
    if (el.textAnimation && storyflowTextUsesSplitAnimation(el.textAnimation)) {
      return textEditHoldPresentation(el)
    }
    return textPresentationForLiveState(el, liveState)
  }
  if (!previewActive.value || !store.playbackPlaying) {
    return textEditHoldPresentation(el)
  }
  if (store.playback.isolateElementId && store.playback.isolateElementId !== el.id) {
    return storyflowTextAnimationPresentation(
      el,
      {
        lifecycle: 'hidden',
        activeSlot: 'none',
        presetId: null,
        durationSec: 0,
        easing: 'ease',
        localSec: 0,
        opacityMultiplier: 0,
        hidden: true,
        entranceComplete: false,
      },
      reducedMotion.value,
    )
  }
  const state = elementVisualStateAt(localTimeSec, sceneDuration, el)
  return storyflowTextAnimationPresentation(el, state, reducedMotion.value)
}

function textHoverState(el: StoryflowTextElement): ElementVisualState | null {
  if (!previewActive.value) return hoverVisualState(el)
  return null
}

function animPresentationFor(sceneDuration: number, localTimeSec: number, el: StoryflowElement) {
  if (el.kind === 'text') {
    return textAnimPresentationFor(sceneDuration, localTimeSec, el)
  }
  if (!previewActive.value) {
    const hoverState = hoverVisualState(el)
    if (hoverState) {
      return presentationForElement(hoverState, true, reducedMotion.value)
    }
    return presentationForElement(
      {
        lifecycle: 'hold',
        activeSlot: 'none',
        presetId: null,
        durationSec: 0,
        easing: 'ease',
        localSec: 0,
        opacityMultiplier: el.opacity,
        hidden: false,
        entranceComplete: true,
      },
      false,
      reducedMotion.value,
    )
  }
  if (store.playback.isolateElementId && store.playback.isolateElementId !== el.id) {
    return presentationForElement(
      {
        lifecycle: 'hidden',
        activeSlot: 'none',
        presetId: null,
        durationSec: 0,
        easing: 'ease',
        localSec: 0,
        opacityMultiplier: 0,
        hidden: true,
        entranceComplete: false,
      },
      store.playback.playing,
      reducedMotion.value,
    )
  }
  const state = elementVisualStateAt(localTimeSec, sceneDuration, el)
  return presentationForElement(state, store.playbackPlaying, reducedMotion.value)
}

function animPresentation(el: StoryflowElement) {
  return animPresentationFor(store.scene.durationSec, store.sceneLocalTimeSec, el)
}

function animPresentationKey(el: StoryflowElement): string {
  const hover = store.animationHoverPreview
  const live = store.textAnimationLivePreview
  if (hover && hover.elementId === el.id) return `${el.id}-hover-${hover.nonce}`
  if (live && live.elementId === el.id) return `${el.id}-live-${live.nonce}`
  return `${el.id}-edit`
}

function blendAnimPresentation(el: StoryflowElement) {
  return animPresentationFor(blendScene.value?.durationSec ?? 0, store.blendSceneLocalTimeSec, el)
}

function canEditCanvas(): boolean {
  return !previewActive.value && !store.playbackPlaying
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Delete' && event.key !== 'Backspace') return
  if (!canEditCanvas() || editingTextId.value) return
  if (isTypingTarget(event.target)) return
  if (!store.selectedElementId) return
  event.preventDefault()
  finishTextEdit()
  contextMenu.value.open = false
  store.deleteSelected()
}

function applyPreviewFit(boxWidth: number, boxHeight: number): void {
  const fit = fitStoryflowPreviewFrame(boxWidth, boxHeight, exportW.value, exportH.value)
  if (!fit) return
  frameSize.value = { width: fit.width, height: fit.height }
  scale.value = fit.scale
}

function resize(): void {
  if (!shell.value) return
  const { width, height } = elementContentBoxSize(shell.value)
  applyPreviewFit(width, height)
}

function isFullScreenEffect(el: StoryflowElement): boolean {
  if (el.kind !== 'effect') return false
  const w = exportW.value
  const h = exportH.value
  return el.x <= 1 && el.y <= 1 && el.width >= w - 2 && el.height >= h - 2
}

function elementStyle(el: StoryflowElement): CSSProperties {
  const s = scale.value
  return {
    left: `${el.x * s}px`,
    top: `${el.y * s}px`,
    width: `${el.width * s}px`,
    height: `${el.height * s}px`,
    transform: `rotate(${el.rotation}deg)`,
    opacity: previewActive.value ? 1 : el.opacity,
    zIndex: el.zIndex,
  }
}

function elementLayerStyle(el: StoryflowElement): CSSProperties {
  const style: CSSProperties = {
    ...elementStyle(el),
    cursor:
      el.kind === 'effect'
        ? 'default'
        : canEditCanvas() && editingTextId.value !== el.id
          ? 'move'
          : 'default',
  }
  if (el.kind === 'effect') {
    style.mixBlendMode = storyflowEffectCssBlendMode(el.blendMode) as CSSProperties['mixBlendMode']
  }
  return style
}

function textStyle(el: StoryflowElement & { kind: 'text' }): Record<string, string> {
  return {
    fontFamily: el.fontFamily,
    fontSize: `${el.fontSize * scale.value}px`,
    fontWeight: String(el.fontWeight),
    color: el.color,
    textAlign: el.textAlign,
  }
}

function mediaContentStyle(el: StoryflowElement & { kind: 'image' | 'video' }): Record<string, string> {
  return { objectPosition: storyflowContentObjectPosition(el.alignH, el.alignV) }
}

function onCanvasBackgroundPointerDown(): void {
  if (!canEditCanvas()) return
  finishTextEdit()
  store.selectElement(null)
}

function onElementPointerDown(event: PointerEvent, el: StoryflowElement): void {
  if (!canEditCanvas() || editingTextId.value === el.id) return
  event.stopPropagation()
  store.selectElement(el.id)
  gesture = {
    kind: 'move',
    id: el.id,
    startX: event.clientX,
    startY: event.clientY,
    originX: el.x,
    originY: el.y,
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onElementContextMenu(event: MouseEvent, el: StoryflowElement): void {
  if (!canEditCanvas()) return
  event.preventDefault()
  event.stopPropagation()
  finishTextEdit()
  storyflowContextMenus.markOpening()
  storyflowContextMenus.dismissAll()
  store.selectElement(el.id)
  contextMenu.value = { open: true, x: event.clientX, y: event.clientY }
}

function onTextDblClick(event: MouseEvent, el: StoryflowElement): void {
  if (!canEditCanvas() || el.kind !== 'text') return
  event.stopPropagation()
  gesture = null
  store.selectElement(el.id)
  editingTextId.value = el.id
}

async function focusTextEditor(): Promise<void> {
  await nextTick()
  const root = textEditorRef.value?.$el
  if (!(root instanceof HTMLTextAreaElement)) return
  root.focus()
  root.select()
}

function finishTextEdit(): void {
  editingTextId.value = null
}

function onResizePointerDown(event: PointerEvent, el: StoryflowElement, handle: string): void {
  event.stopPropagation()
  store.selectElement(el.id)
  gesture = {
    kind: 'resize',
    id: el.id,
    handle,
    startX: event.clientX,
    startY: event.clientY,
    originX: el.x,
    originY: el.y,
    originW: el.width,
    originH: el.height,
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onRotatePointerDown(event: PointerEvent, el: StoryflowElement): void {
  event.stopPropagation()
  const parent = (event.currentTarget as HTMLElement).parentElement
  const rect = parent?.getBoundingClientRect()
  if (!rect) return
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const startAngle = Math.atan2(event.clientY - cy, event.clientX - cx)
  gesture = {
    kind: 'rotate',
    id: el.id,
    cx,
    cy,
    startAngle,
    originRot: el.rotation,
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent): void {
  if (!gesture) return
  const s = scale.value
  if (gesture.kind === 'move') {
    const dx = (event.clientX - gesture.startX) / s
    const dy = (event.clientY - gesture.startY) / s
    store.updateElementFromCanvas(gesture.id, {
      x: Math.round(gesture.originX + dx),
      y: Math.round(gesture.originY + dy),
    })
    return
  }
  if (gesture.kind === 'rotate') {
    const angle = Math.atan2(event.clientY - gesture.cy, event.clientX - gesture.cx)
    const deg = gesture.originRot + ((angle - gesture.startAngle) * 180) / Math.PI
    store.updateElementFromCanvas(gesture.id, { rotation: Math.round(deg) })
    return
  }
  const dx = (event.clientX - gesture.startX) / s
  const dy = (event.clientY - gesture.startY) / s
  let x = gesture.originX
  let y = gesture.originY
  let w = gesture.originW
  let h = gesture.originH
  if (gesture.handle.includes('e')) w = gesture.originW + dx
  if (gesture.handle.includes('s')) h = gesture.originH + dy
  if (gesture.handle.includes('w')) {
    w = gesture.originW - dx
    x = gesture.originX + dx
  }
  if (gesture.handle.includes('n')) {
    h = gesture.originH - dy
    y = gesture.originY + dy
  }
  store.updateElementFromCanvas(gesture.id, {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(Math.max(8, w)),
    height: Math.round(Math.max(8, h)),
  })
}

function onPointerUp(): void {
  gesture = null
}

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  resize()
  resizeObserver = new ResizeObserver((entries) => {
    const rect = entries[0]?.contentRect
    if (rect && rect.width >= 8 && rect.height >= 8) {
      applyPreviewFit(rect.width, rect.height)
      return
    }
    resize()
  })
  if (shell.value) resizeObserver.observe(shell.value)
  requestAnimationFrame(() => resize())
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
  window.addEventListener('keydown', onKeyDown)
})

watch(
  () => store.hydrated,
  (ready) => {
    if (ready) requestAnimationFrame(() => resize())
  },
)

watch(editingTextId, (id) => {
  if (id) void focusTextEditor()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
  window.removeEventListener('keydown', onKeyDown)
})

watch(() => store.doc.activeSceneId, () => {
  store.selectElement(null)
  finishTextEdit()
})
watch(() => store.selectedElementId, (id) => {
  if (!id) {
    finishTextEdit()
    contextMenu.value.open = false
  }
})

watch([exportW, exportH], () => {
  requestAnimationFrame(() => resize())
})
</script>

<template>
  <div
    ref="shell"
    class="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4"
    @pointerdown.self="onCanvasBackgroundPointerDown"
  >
    <div
      class="preview-well-container absolute inset-0 opacity-40 pointer-events-none bg-size-[32px_32px] bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,transparent_25%,var(--background)_100%)]"
    />
    <div
      class="preview-well group/preview relative z-[1] shrink-0 max-w-full max-h-full overflow-hidden rounded shadow-[0_18px_55px_color-mix(in_oklch,var(--background)_75%,transparent),0_0_0_1px_color-mix(in_oklch,var(--foreground)_8%,transparent)] transition-[aspect-ratio,width,height] duration-[250ms]"
      :style="{
        width: `${frameSize.width}px`,
        height: `${frameSize.height}px`,
        aspectRatio: `${exportW} / ${exportH}`,
      }"
      @pointerdown.self="onCanvasBackgroundPointerDown"
    >
      <div
        class="relative h-full w-full overflow-hidden"
        :style="{ backgroundColor: primarySceneBackgroundColor }"
      >
      <div
        class="absolute inset-0"
        :class="previewActive ? 'pointer-events-none' : ''"
        :style="{
          backgroundColor: primarySceneBackgroundColor,
          opacity: previewActive ? 1 - blendMix : 1,
        }"
        @pointerdown.self="onCanvasBackgroundPointerDown"
      >
      <img
        v-if="sceneBackgroundUrl"
        :src="sceneBackgroundUrl"
        alt=""
        class="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <AppEmptyState
        v-if="showCanvasEmptyHint"
        fill
        class="pointer-events-none absolute inset-0 z-[1] px-6 sm:px-8"
        :title="t('storyflow.canvas.emptyTitle')"
        :text="t('storyflow.canvas.emptySubtitle')"
      >
        <template #icon><Sparkles :size="16" /></template>
      </AppEmptyState>
      <div
        v-for="el in elements"
        :key="el.id"
        class="absolute touch-none select-none"
        :class="[
          el.id === store.selectedElementId && canEditCanvas() ? 'ring-2 ring-brand' : '',
          el.kind === 'effect' ? 'pointer-events-none' : '',
        ]"
        :style="elementLayerStyle(el)"
        @pointerdown="(e) => (el.kind === 'effect' ? undefined : onElementPointerDown(e, el))"
        @contextmenu="(e) => (el.kind === 'effect' ? undefined : onElementContextMenu(e, el))"
      >
        <div
          class="h-full w-full origin-center"
          :class="animPresentation(el).classNames"
          :style="animPresentation(el).style"
          :key="animPresentationKey(el)"
        >
          <img
            v-if="el.kind === 'image' && store.assetUrls[el.assetId]"
            :src="store.assetUrls[el.assetId]"
            class="pointer-events-none h-full w-full object-contain"
            :style="mediaContentStyle(el)"
            alt=""
          />
          <StoryflowCanvasVideo
            v-else-if="el.kind === 'video' && store.assetUrls[el.assetId]"
            :src="store.assetUrls[el.assetId]"
            :object-position="storyflowContentObjectPosition(el.alignH, el.alignV)"
            :local-time-sec="store.sceneLocalTimeSec"
            :start-time="el.startTime"
            :end-time="el.endTime"
            :source-duration-sec="el.sourceDurationSec"
            :playing="store.playbackPlaying"
          />
          <Textarea
            v-else-if="el.kind === 'text' && editingTextId === el.id"
            ref="textEditorRef"
            class="h-full min-h-0 w-full resize-none border-0 bg-transparent p-1 leading-tight shadow-none outline-none"
            :class="el.textAlign === 'center' ? 'text-center' : el.textAlign === 'right' ? 'text-right' : 'text-left'"
            :style="textStyle(el)"
            :model-value="el.content"
            @update:model-value="store.patchTextSelected({ content: String($event) })"
            @blur="finishTextEdit"
            @keydown.escape.prevent="finishTextEdit"
            @pointerdown.stop
            @dblclick.stop
          />
          <div
            v-else-if="el.kind === 'text'"
            class="h-full w-full"
            @dblclick.stop="(e) => onTextDblClick(e, el)"
          >
            <StoryflowTextGraphic
              :element="el"
              :layout-scale="scale"
              :scene-duration-sec="store.scene.durationSec"
              :scene-local-time-sec="store.sceneLocalTimeSec"
              :preview-active="previewActive"
              :pin-scene-time-to-playhead="previewActive && store.playbackPlaying"
              :hover-state="textHoverState(el)"
            />
          </div>
          <StoryflowShapeGraphic v-else-if="el.kind === 'shape'" :el="el" />
          <StoryflowIconChartGraphic
            v-else-if="el.kind === 'icon'"
            :icon="el"
            :layout-scale="scale"
            :scene-duration-sec="store.scene.durationSec"
            :scene-local-time-sec="store.sceneLocalTimeSec"
            :preview-active="previewActive"
            :hover-state="previewActive ? null : hoverVisualState(el)"
          />
          <StoryflowChartGraphic
            v-else-if="el.kind === 'chart'"
            :chart="el"
            :layout-scale="scale"
            :scene-duration-sec="store.scene.durationSec"
            :scene-local-time-sec="store.sceneLocalTimeSec"
            :preview-active="previewActive"
            :hover-state="previewActive ? null : hoverVisualState(el)"
          />
          <StoryflowExtendedGraphic
            v-else-if="el.kind === 'effect'"
            kind="effect"
            :effect="el"
            :layout-scale="scale"
            :scene-duration-sec="store.scene.durationSec"
            :scene-local-time-sec="store.sceneLocalTimeSec"
            :preview-active="previewActive"
            :hover-state="previewActive ? null : hoverVisualState(el)"
          />
          <StoryflowExtendedGraphic
            v-else-if="el.kind === 'character'"
            kind="character"
            :character="el"
            :layout-scale="scale"
            :scene-duration-sec="store.scene.durationSec"
            :scene-local-time-sec="store.sceneLocalTimeSec"
            :preview-active="previewActive"
            :hover-state="previewActive ? null : hoverVisualState(el)"
          />
          <StoryflowExtendedGraphic
            v-else-if="el.kind === 'animal'"
            kind="animal"
            :animal="el"
            :layout-scale="scale"
            :scene-duration-sec="store.scene.durationSec"
            :scene-local-time-sec="store.sceneLocalTimeSec"
            :preview-active="previewActive"
            :hover-state="previewActive ? null : hoverVisualState(el)"
          />
        </div>
        <template
          v-if="el.id === store.selectedElementId && canEditCanvas() && editingTextId !== el.id && !isFullScreenEffect(el)"
        >
          <span
            v-for="handle in ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']"
            :key="handle"
            class="pointer-events-auto absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-sky-500"
            :class="{
              'left-0 top-0': handle === 'nw',
              'left-1/2 top-0': handle === 'n',
              'left-full top-0': handle === 'ne',
              'left-full top-1/2': handle === 'e',
              'left-full top-full': handle === 'se',
              'left-1/2 top-full': handle === 's',
              'left-0 top-full': handle === 'sw',
              'left-0 top-1/2': handle === 'w',
            }"
            :style="{ cursor: handleCursor(handle) }"
            @pointerdown.stop="(e) => onResizePointerDown(e, el, handle)"
          />
          <span
            class="pointer-events-auto absolute left-1/2 top-0 size-3 -translate-x-1/2 -translate-y-[150%] cursor-grab rounded-full border border-white bg-amber-400 active:cursor-grabbing"
            @pointerdown.stop="(e) => onRotatePointerDown(e, el)"
          />
        </template>
      </div>
      </div>
      <div
        v-if="blendScene && previewActive && blendMix > 0"
        class="pointer-events-none absolute inset-0"
        :style="{ backgroundColor: blendSceneBackgroundColor, opacity: blendMix }"
      >
        <img
          v-if="blendSceneBackgroundUrl"
          :src="blendSceneBackgroundUrl"
          alt=""
          class="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div
          v-for="el in blendElements"
          :key="`blend-${el.id}`"
          class="absolute touch-none select-none"
          :style="elementStyle(el)"
        >
          <div
            class="h-full w-full origin-center"
            :class="blendAnimPresentation(el).classNames"
            :style="blendAnimPresentation(el).style"
          >
            <img
              v-if="el.kind === 'image' && store.assetUrls[el.assetId]"
              :src="store.assetUrls[el.assetId]"
              class="pointer-events-none h-full w-full object-contain"
              :style="mediaContentStyle(el)"
              alt=""
            />
            <StoryflowCanvasVideo
              v-else-if="el.kind === 'video' && store.assetUrls[el.assetId]"
              :src="store.assetUrls[el.assetId]"
              :object-position="storyflowContentObjectPosition(el.alignH, el.alignV)"
              :local-time-sec="store.blendSceneLocalTimeSec"
              :start-time="el.startTime"
              :end-time="el.endTime"
              :source-duration-sec="el.sourceDurationSec"
              :playing="store.playbackPlaying"
            />
            <StoryflowTextGraphic
              v-else-if="el.kind === 'text'"
              :element="el"
              :layout-scale="scale"
              :scene-duration-sec="blendScene?.durationSec ?? 0"
              :scene-local-time-sec="store.blendSceneLocalTimeSec"
              :preview-active="true"
              :hover-state="null"
            />
            <StoryflowShapeGraphic v-else-if="el.kind === 'shape'" :el="el" />
            <StoryflowIconChartGraphic
              v-else-if="el.kind === 'icon'"
              :icon="el"
              :layout-scale="scale"
              :scene-duration-sec="blendScene?.durationSec ?? 0"
              :scene-local-time-sec="store.blendSceneLocalTimeSec"
              :preview-active="true"
              :hover-state="null"
            />
            <StoryflowChartGraphic
              v-else-if="el.kind === 'chart'"
              :chart="el"
              :layout-scale="scale"
              :scene-duration-sec="blendScene?.durationSec ?? 0"
              :scene-local-time-sec="store.blendSceneLocalTimeSec"
              :preview-active="true"
              :hover-state="null"
            />
            <StoryflowExtendedGraphic
              v-else-if="el.kind === 'effect'"
              kind="effect"
              :effect="el"
              :layout-scale="scale"
              :scene-duration-sec="blendScene?.durationSec ?? 0"
              :scene-local-time-sec="store.blendSceneLocalTimeSec"
              :preview-active="true"
              :hover-state="null"
            />
            <StoryflowExtendedGraphic
              v-else-if="el.kind === 'character'"
              kind="character"
              :character="el"
              :layout-scale="scale"
              :scene-duration-sec="blendScene?.durationSec ?? 0"
              :scene-local-time-sec="store.blendSceneLocalTimeSec"
              :preview-active="true"
              :hover-state="null"
            />
            <StoryflowExtendedGraphic
              v-else-if="el.kind === 'animal'"
              kind="animal"
              :animal="el"
              :layout-scale="scale"
              :scene-duration-sec="blendScene?.durationSec ?? 0"
              :scene-local-time-sec="store.blendSceneLocalTimeSec"
              :preview-active="true"
              :hover-state="null"
            />
          </div>
        </div>
      </div>
      <div
        v-if="transitionOverlay?.overlayColor && previewActive && transitionOverlay.overlayOpacity > 0"
        class="pointer-events-none absolute inset-0"
        :style="{
          backgroundColor: transitionOverlay.overlayColor,
          opacity: transitionOverlay.overlayOpacity,
        }"
      />
      </div>

      <div
        class="pointer-events-none absolute inset-x-0 bottom-0 z-20 opacity-0 transition-[opacity,transform] duration-300 ease-out translate-y-full group-hover/preview:pointer-events-auto group-hover/preview:opacity-100 group-hover/preview:translate-y-0 focus-within:pointer-events-auto focus-within:opacity-100 focus-within:translate-y-0"
        :class="reducedMotion ? 'duration-0' : ''"
      >
        <div
          class="pointer-events-auto w-full bg-linear-to-t from-black/70 to-transparent px-3 pt-2 pb-1 [&_.text-ink]:text-zinc-100 [&_span.text-zinc-400]:text-zinc-300"
        >
          <StoryflowPreviewControls />
        </div>
      </div>
    </div>

    <StoryflowElementContextMenu
      :open="contextMenu.open"
      :x="contextMenu.x"
      :y="contextMenu.y"
      @close="contextMenu.open = false"
    />
  </div>
</template>