<script setup lang="ts">
import { elementVisualStateAt, type ElementVisualState } from '@shared/storyflowAnimationTimeline'
import type {
  StoryflowCharacterElement,
  StoryflowEffectElement,
  StoryflowObjectElement,
} from '@shared/storyflowElements'
import type { StoryflowCatalogVisualListItem } from '@shared/storyflowCatalog'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { subscribeStoryflowCloudSpritesReady } from '../lib/storyflowCloudPaint'
import { paintStoryflowEffect } from '../lib/storyflowEffectPaint'
import {
  loadCatalogVisualImage,
  loadStoryflowCharacterVisual,
  paintMissingStoryflowCharacter,
  paintStoryflowCharacterObject,
  resolveObjectCatalogItem,
} from '../lib/storyflowCatalogVisual'
import { fetchStoryflowCatalog } from '../lib/storyflowCatalogApi'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const { t } = useI18n()

const props = defineProps<{
  kind: 'effect' | 'character' | 'object'
  effect?: StoryflowEffectElement
  character?: StoryflowCharacterElement
  object?: StoryflowObjectElement
  layoutScale: number
  sceneDurationSec: number
  sceneLocalTimeSec: number
  previewActive: boolean
  hoverState: ElementVisualState | null
}>()

const store = useStoryflowStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const catalogItems = ref<StoryflowCatalogVisualListItem[]>([])
const catalogLoaded = ref(false)

function element():
  | StoryflowEffectElement
  | StoryflowCharacterElement
  | StoryflowObjectElement
  | undefined {
  if (props.kind === 'effect') return props.effect
  if (props.kind === 'character') return props.character
  return props.object
}

function visualState(): ElementVisualState | null {
  if (props.hoverState) return props.hoverState
  if (!props.previewActive) return null
  const el = element()
  if (!el) return null
  return elementVisualStateAt(props.sceneLocalTimeSec, props.sceneDurationSec, el)
}

async function ensureCatalog(kind: 'characters' | 'objects'): Promise<void> {
  if (catalogLoaded.value) return
  const payload = await fetchStoryflowCatalog(kind)
  if (payload.kind === kind) catalogItems.value = payload.items
  catalogLoaded.value = true
}

async function resolveImage(): Promise<CanvasImageSource | null> {
  const el = element()
  if (!el || props.kind === 'effect') return null
  const mediaEl = el as StoryflowCharacterElement | StoryflowObjectElement
  if (mediaEl.assetId && store.assetUrls[mediaEl.assetId]) {
    const img = new Image()
    img.src = store.assetUrls[mediaEl.assetId]!
    await img.decode().catch(() => undefined)
    return img
  }
  if (props.kind === 'character' && props.character?.catalogId) {
    await ensureCatalog('characters')
    return loadStoryflowCharacterVisual(props.character, catalogItems.value)
  }
  if (props.kind === 'object' && props.object?.catalogId) {
    await ensureCatalog('objects')
    const item = resolveObjectCatalogItem(catalogItems.value, props.object.catalogId)
    if (!item) return null
    return loadCatalogVisualImage('object', props.object, item)
  }
  return null
}

async function paint(): Promise<void> {
  const canvas = canvasRef.value
  const el = element()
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

  if (props.kind === 'effect' && props.effect) {
    paintStoryflowEffect(ctx, props.effect, cssW, cssH, props.sceneLocalTimeSec, { canvasBlend: false })
    return
  }

  const image = await resolveImage()
  if (props.kind === 'character' && props.character) {
    if (!image) {
      if (props.character.catalogId?.trim() && !props.character.assetId?.trim()) {
        paintMissingStoryflowCharacter(
          ctx,
          props.character,
          cssW,
          cssH,
          props.layoutScale,
          t('storyflow.characters.missingCatalog'),
        )
      }
      return
    }
    paintStoryflowCharacterObject(ctx, 'character', props.character, image, cssW, cssH, props.layoutScale)
    return
  }
  if (!image) return
  if (props.kind === 'object' && props.object) {
    paintStoryflowCharacterObject(ctx, 'object', props.object, image, cssW, cssH, props.layoutScale)
  }
}

let unsubscribeCloudReady: (() => void) | null = null

onMounted(() => {
  unsubscribeCloudReady = subscribeStoryflowCloudSpritesReady(() => void paint())
  void paint()
})

onBeforeUnmount(() => {
  unsubscribeCloudReady?.()
})
watch(
  () => [
    props.effect,
    props.character,
    props.object,
    props.sceneLocalTimeSec,
    props.previewActive,
    props.hoverState,
    props.layoutScale,
    store.assetUrls,
  ],
  () => void paint(),
  { deep: true },
)
</script>

<template>
  <canvas ref="canvasRef" class="pointer-events-none h-full w-full" aria-hidden="true" />
</template>