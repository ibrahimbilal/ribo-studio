<script setup lang="ts">
import { frameMetrics } from '@shared/frame'
import { AlertCircle, FilePlus, Film, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from '@/lib/riboIcons'
import AppEmptyState from './studio/AppEmptyState.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useFittedPreviewFrame } from '../composables/useFittedPreviewFrame'
import { usePlayback } from '../composables/usePlayback'
import { drawOverlay, ensureFonts } from '../lib/drawOverlay'
import { drawPreviewVideo, drawPreviewVideoBlur } from '../lib/drawPreviewVideo'
import { formatClock, overlayRanks } from '../lib/format'
import { useI18n } from '../i18n'
import PreviewSeekSlider from './studio/PreviewSeekSlider.vue'
import { useProjectStore } from '../stores/project'
import { Button } from '@/components/shadcn/button'

const store = useProjectStore()
const { t } = useI18n()
const {
  videoA,
  videoB,
  back,
  playing,
  muted,
  playhead,
  duration,
  activeClip,
  activeIndex,
  clipLocalTime,
  segments,
  toggle,
  toggleMute,
  seek,
  onVideoError,
  slotOpacity,
  slotZ,
} = usePlayback()

const canvas = ref<HTMLCanvasElement | null>(null)
const fontsReady = ref(false)
let overlayCanvas: HTMLCanvasElement | null = null
let paintRaf = 0

const hasVideo = computed(() => store.clips.some((clip) => Boolean(clip.objectUrl)))
const metrics = computed(() =>
  frameMetrics(
    store.style.video.width,
    store.style.video.height,
    store.style.banner.visible === false ? 0 : store.style.banner.height,
  ),
)
const frameWidth = computed(() => metrics.value.width)
const frameHeight = computed(() => metrics.value.height)
const {
  root,
  player,
  controlsEl,
  fullscreen,
  displayStyle,
  frameAspectStyle,
  toggleFullscreen,
} = useFittedPreviewFrame(frameWidth, frameHeight)
const placeholderKind = computed(() => {
  if (!activeClip.value) return 'addVideo' as const
  if (!activeClip.value.objectUrl) return 'needsUpload' as const
  if (activeClip.value.previewBlocked) return 'codecBlocked' as const
  return null
})
const placeholderTitle = computed(() => {
  const kind = placeholderKind.value
  if (kind === 'addVideo') return t('ranking.preview.addVideoTitle')
  if (kind === 'needsUpload') return t('ranking.preview.needsUploadTitle')
  if (kind === 'codecBlocked') return t('ranking.preview.codecBlockedTitle')
  return ''
})
const placeholderDescription = computed(() => {
  const kind = placeholderKind.value
  if (kind === 'addVideo') return t('ranking.preview.addVideoDescription')
  if (kind === 'needsUpload') return t('ranking.preview.needsUploadDescription')
  if (kind === 'codecBlocked') return t('ranking.preview.codecBlockedDescription')
  return ''
})

function overlayContext(width: number, height: number): CanvasRenderingContext2D | null {
  if (!overlayCanvas) overlayCanvas = document.createElement('canvas')
  if (overlayCanvas.width !== width) overlayCanvas.width = width
  if (overlayCanvas.height !== height) overlayCanvas.height = height
  return overlayCanvas.getContext('2d')
}

function paint() {
  const target = canvas.value
  if (!target || !fontsReady.value) return
  const context = target.getContext('2d')
  if (!context) return
  const { width, height, bannerHeight, videoHeight } = metrics.value
  if (target.width !== width) target.width = width
  if (target.height !== height) target.height = height
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.globalAlpha = 1
  context.filter = 'none'
  context.fillStyle = '#000000'
  context.fillRect(0, 0, width, height)
  if (!hasVideo.value) return

  const mode = store.style.video.scaleMode
  context.fillStyle = mode === 'crop' ? '#000000' : store.style.video.backgroundColor
  context.fillRect(0, bannerHeight, width, videoHeight)

  if (mode === 'blur') drawPreviewVideoBlur(context, back.value, 0, bannerHeight, width, videoHeight)

  const layers = (
    [
      { video: videoA.value, slot: 'a' as const },
      { video: videoB.value, slot: 'b' as const },
    ] as const
  )
    .map((layer) => ({ ...layer, opacity: slotOpacity(layer.slot), z: slotZ(layer.slot) }))
    .sort((left, right) => left.z - right.z)

  for (const layer of layers) {
    drawPreviewVideo(context, layer.video, 0, bannerHeight, width, videoHeight, mode === 'crop' ? 'crop' : 'fit', layer.opacity)
  }

  const overlay = overlayContext(width, height)
  if (!overlay || !overlayCanvas) return
  const clip = activeClip.value
  const index = activeIndex.value
  drawOverlay(overlay, {
    width,
    height,
    bannerHeight,
    banner: store.style.banner,
    spans: store.spans,
    ranking: store.style.ranking,
    caption: store.style.caption,
    ranks: overlayRanks(
      store.clips,
      index,
      store.style.ranking.format,
      store.style.ranking.color,
      store.style.caption.enabled && Boolean(clip?.objectUrl),
      store.style.ranking.display,
      store.style.caption.color,
      store.style.ranking.pageStyle,
      store.style.ranking.showPreviousTitles,
      store.style.ranking.sort,
      store.style.ranking.visible,
      store.style.caption.enabled ? store.style.ranking.titleHideAfter : 0,
      clipLocalTime.value,
    ),
  })
  context.drawImage(overlayCanvas, 0, 0)
}

function loopPaint() {
  paint()
  paintRaf = requestAnimationFrame(loopPaint)
}

onMounted(async () => {
  await ensureFonts()
  fontsReady.value = true
  paintRaf = requestAnimationFrame(loopPaint)
  await nextTick()
  if (segments.value.length > 0) void seek(0)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(paintRaf)
})

watch(metrics, () => paint())
watch(
  () => store.style.video.scaleMode,
  () => {
    void seek(playhead.value)
  },
)
</script>

<template>
  <section ref="root" class="relative flex min-h-0 flex-1 items-center justify-center p-4">
    <div class="preview-well-container absolute inset-0 opacity-40 pointer-events-none bg-size-[32px_32px] bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,transparent_25%,var(--background)_100%)]"></div>
    <div
      ref="player"
      class="preview-well relative flex max-h-full flex-col overflow-hidden rounded-lg border border-zinc-700 shadow-2xl shadow-[0_18px_55px_color-mix(in_oklch,var(--background)_75%,transparent),0_0_0_1px_color-mix(in_oklch,var(--foreground)_8%,transparent)]"
      :class="fullscreen ? 'h-full w-full items-center justify-center rounded-none border-0' : 'h-full'"
      :style="fullscreen ? undefined : frameAspectStyle"
    >
      <div class="absolute inset-0 flex items-center justify-center overflow-hidden">
        <div class="relative cursor-pointer" :style="displayStyle" :title="t('ranking.preview.playOrPause')" @click="toggle">
          <canvas ref="canvas" class="block h-full w-full"></canvas>
          <AppEmptyState
            v-if="placeholderKind"
            fill
            surface="dark"
            class="pointer-events-none absolute inset-0 z-[1] px-4 sm:px-6"
            :title="placeholderTitle"
            :text="placeholderDescription"
          >
            <template #icon>
              <Film v-if="placeholderKind === 'addVideo'" :size="16" />
              <FilePlus v-else-if="placeholderKind === 'needsUpload'" :size="16" />
              <AlertCircle v-else :size="16" />
            </template>
          </AppEmptyState>
        </div>
      </div>
      <video ref="back" class="pointer-events-none absolute h-px w-px opacity-0" muted playsinline></video>
      <video ref="videoA" class="pointer-events-none absolute h-px w-px opacity-0" playsinline @error="onVideoError"></video>
      <video ref="videoB" class="pointer-events-none absolute h-px w-px opacity-0" playsinline @error="onVideoError"></video>

      <div ref="controlsEl" class="w-full shrink-0 px-3 pb-3 pt-2 absolute bottom-0 left-0 right-0">
        <div class="flex items-center gap-1 text-white">
          <Button variant="ghost" size="icon-lg" class="text-white hover:bg-white/10 hover:text-white" type="button" :aria-label="playing ? t('common.pause') : t('common.play')" :title="playing ? t('common.pause') : t('common.play')" :disabled="duration <= 0" @click="toggle">
            <Pause v-if="playing" :size="18" />
            <Play v-else :size="18" />
          </Button>
          <Button variant="ghost" size="icon-lg" class="text-white hover:bg-white/10 hover:text-white" type="button" :aria-label="muted ? t('common.unmute') : t('common.mute')" :title="muted ? t('common.unmute') : t('common.mute')" @click="toggleMute">
            <VolumeX v-if="muted" :size="18" />
            <Volume2 v-else :size="18" />
          </Button>
          <span class="text-sm tabular-nums">{{ formatClock(playhead) }} / {{ formatClock(duration) }}</span>
          <Button variant="ghost" size="icon-lg" class="ms-auto text-white hover:bg-white/10 hover:text-white" type="button" :aria-label="fullscreen ? t('common.exitFullscreen') : t('common.fullscreen')" :title="fullscreen ? t('common.exitFullscreen') : t('common.fullscreen')" @click="toggleFullscreen">
            <Minimize v-if="fullscreen" :size="18" />
            <Maximize v-else :size="18" />
          </Button>
        </div>
        <PreviewSeekSlider
          class="mt-2"
          :model-value="Math.min(playhead, duration)"
          :max="Math.max(duration, 0.01)"
          :disabled="duration <= 0"
          :aria-label="t('ranking.preview.playbackPosition')"
          @update:model-value="(value) => void seek(value)"
        />
      </div>
    </div>
  </section>
</template>
