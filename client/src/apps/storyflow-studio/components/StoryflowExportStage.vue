<script setup lang="ts">
import { elementVisualStateAt } from '@shared/storyflowAnimationTimeline'
import { sceneBackgroundColor, type StoryflowDocument, type StoryflowElement } from '@shared/storyflowProject'
import { sceneTransitionAt } from '@shared/storyflowTransition'
import { previewScaleForBox, storyflowContentObjectPosition } from '@shared/storyflowLayout'
import { storyflowSceneSegments } from '@shared/storyflowTimeline'
import { computed } from 'vue'
import { presentationForElement } from '@shared/storyflowPresentation'
import StoryflowCanvasVideo from './StoryflowCanvasVideo.vue'
import StoryflowShapeGraphic from './StoryflowShapeGraphic.vue'

const props = defineProps<{
  doc: StoryflowDocument
  globalTimeSec: number
  assetUrls: Record<string, string>
  width: number
  height: number
}>()

const segments = computed(() => storyflowSceneSegments(props.doc.scenes))
const transition = computed(() => sceneTransitionAt(props.globalTimeSec, segments.value, props.doc.scenes))

const primaryScene = computed(() => {
  const id = transition.value?.primarySceneId
  return props.doc.scenes.find((item) => item.id === id) ?? props.doc.scenes[0]!
})

const blendScene = computed(() => {
  const id = transition.value?.blendSceneId
  return id ? (props.doc.scenes.find((item) => item.id === id) ?? null) : null
})

function sceneElements(sceneId: string, localTimeSec: number) {
  const scene = props.doc.scenes.find((item) => item.id === sceneId)
  if (!scene) return []
  return [...scene.elements]
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((el) => ({ el, presentation: elementPresentation(localTimeSec, scene.durationSec, el) }))
}

function elementPresentation(localTimeSec: number, durationSec: number, el: StoryflowElement) {
  const state = elementVisualStateAt(localTimeSec, durationSec, el)
  return presentationForElement(state, false, false)
}

const primaryLayers = computed(() => sceneElements(primaryScene.value.id, transition.value?.primaryLocalTimeSec ?? 0))
const blendLayers = computed(() =>
  blendScene.value && transition.value
    ? sceneElements(blendScene.value.id, transition.value.blendLocalTimeSec)
    : [],
)
const blendMix = computed(() => transition.value?.blendMix ?? 0)

function sceneBackgroundUrl(sceneId: string | undefined): string | null {
  if (!sceneId) return null
  const scene = props.doc.scenes.find((item) => item.id === sceneId)
  const assetId = scene?.backgroundAssetId
  return assetId ? (props.assetUrls[assetId] ?? null) : null
}

const primaryBackgroundUrl = computed(() => sceneBackgroundUrl(primaryScene.value.id))
const blendBackgroundUrl = computed(() => sceneBackgroundUrl(blendScene.value?.id))

const designWidth = computed(() => props.doc.export.width)
const designHeight = computed(() => props.doc.export.height)
const layoutScale = computed(() =>
  previewScaleForBox(designWidth.value, designHeight.value, props.width, props.height),
)
const outerStyle = computed(() => ({
  width: `${props.width}px`,
  height: `${props.height}px`,
  backgroundColor: sceneBackgroundColor(primaryScene.value),
}))

const primarySceneBackgroundColor = computed(() => sceneBackgroundColor(primaryScene.value))
const blendSceneBackgroundColor = computed(() =>
  blendScene.value ? sceneBackgroundColor(blendScene.value) : primarySceneBackgroundColor.value,
)

function scalePx(value: number): number {
  return value * layoutScale.value
}

function elementStyle(el: StoryflowElement): Record<string, string> {
  return {
    left: `${scalePx(el.x)}px`,
    top: `${scalePx(el.y)}px`,
    width: `${scalePx(el.width)}px`,
    height: `${scalePx(el.height)}px`,
    transform: `rotate(${el.rotation}deg)`,
    zIndex: String(el.zIndex),
  }
}

function textStyle(el: StoryflowElement & { kind: 'text' }): Record<string, string> {
  return {
    fontFamily: el.fontFamily,
    fontSize: `${scalePx(el.fontSize)}px`,
    fontWeight: String(el.fontWeight),
    color: el.color,
    textAlign: el.textAlign,
  }
}

function mediaContentStyle(el: StoryflowElement & { kind: 'image' | 'video' }): Record<string, string> {
  return { objectPosition: storyflowContentObjectPosition(el.alignH, el.alignV) }
}
</script>

<template>
  <div class="relative overflow-hidden" :style="outerStyle">
    <div
      class="absolute inset-0"
      :style="{ backgroundColor: primarySceneBackgroundColor, opacity: 1 - blendMix }"
    >
      <img
        v-if="primaryBackgroundUrl"
        :src="primaryBackgroundUrl"
        alt=""
        class="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div
        v-for="{ el, presentation: pres } in primaryLayers"
        v-show="!pres.hidden"
        :key="`p-${el.id}`"
        class="absolute"
        :style="elementStyle(el)"
      >
        <div class="h-full w-full origin-center" :class="pres.classNames" :style="pres.style">
          <img
            v-if="el.kind === 'image' && assetUrls[el.assetId]"
            :src="assetUrls[el.assetId]"
            :data-asset-id="el.assetId"
            class="h-full w-full object-contain"
            :style="mediaContentStyle(el)"
            alt=""
          />
          <StoryflowCanvasVideo
            v-else-if="el.kind === 'video' && assetUrls[el.assetId]"
            :src="assetUrls[el.assetId]"
            :object-position="storyflowContentObjectPosition(el.alignH, el.alignV)"
            :local-time-sec="transition?.primaryLocalTimeSec ?? 0"
            :start-time="el.startTime"
            :end-time="el.endTime"
            :source-duration-sec="el.sourceDurationSec"
          />
          <div
            v-else-if="el.kind === 'text'"
            class="flex h-full w-full items-center overflow-hidden px-1"
            :class="el.textAlign === 'center' ? 'justify-center text-center' : el.textAlign === 'right' ? 'justify-end text-right' : ''"
            :style="textStyle(el)"
          >
            {{ el.content }}
          </div>
          <StoryflowShapeGraphic v-else-if="el.kind === 'shape'" :el="el" />
        </div>
      </div>
    </div>
    <div
      v-if="blendScene"
      class="absolute inset-0"
      :style="{ backgroundColor: blendSceneBackgroundColor, opacity: blendMix }"
    >
      <img
        v-if="blendBackgroundUrl"
        :src="blendBackgroundUrl"
        alt=""
        class="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div
        v-for="{ el, presentation: pres } in blendLayers"
        v-show="!pres.hidden"
        :key="`b-${el.id}`"
        class="absolute"
        :style="elementStyle(el)"
      >
        <div class="h-full w-full origin-center" :class="pres.classNames" :style="pres.style">
          <img
            v-if="el.kind === 'image' && assetUrls[el.assetId]"
            :src="assetUrls[el.assetId]"
            :data-asset-id="el.assetId"
            class="h-full w-full object-contain"
            :style="mediaContentStyle(el)"
            alt=""
          />
          <StoryflowCanvasVideo
            v-else-if="el.kind === 'video' && assetUrls[el.assetId]"
            :src="assetUrls[el.assetId]"
            :object-position="storyflowContentObjectPosition(el.alignH, el.alignV)"
            :local-time-sec="transition?.blendLocalTimeSec ?? 0"
            :start-time="el.startTime"
            :end-time="el.endTime"
            :source-duration-sec="el.sourceDurationSec"
          />
          <div
            v-else-if="el.kind === 'text'"
            class="flex h-full w-full items-center overflow-hidden px-1"
            :class="el.textAlign === 'center' ? 'justify-center text-center' : el.textAlign === 'right' ? 'justify-end text-right' : ''"
            :style="textStyle(el)"
          >
            {{ el.content }}
          </div>
          <StoryflowShapeGraphic v-else-if="el.kind === 'shape'" :el="el" />
        </div>
      </div>
    </div>
    <div
      v-if="transition?.overlayColor && transition.overlayOpacity > 0"
      class="pointer-events-none absolute inset-0"
      :style="{ backgroundColor: transition.overlayColor, opacity: transition.overlayOpacity }"
    />
  </div>
</template>