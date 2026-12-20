<script setup lang="ts">
import { frameMetrics } from '@shared/frame'
import { AlertCircle, FilePlus, Film, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from '@/lib/riboIcons'
import AppEmptyState from './studio/AppEmptyState.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { usePlayback } from '../composables/usePlayback'
import { drawOverlay, ensureFonts } from '../lib/drawOverlay'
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

const root = ref<HTMLElement | null>(null)
const player = ref<HTMLElement | null>(null)
const controlsEl = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const scale = ref(0.3)
const fontsReady = ref(false)
const fullscreen = ref(false)
let resizeObserver: ResizeObserver | null = null

const hasVideo = computed(() => store.clips.some((clip) => Boolean(clip.objectUrl)))
const metrics = computed(() =>
  frameMetrics(
    store.style.video.width,
    store.style.video.height,
    store.style.banner.visible === false ? 0 : store.style.banner.height,
  ),
)
const stageStyle = computed(() => ({
  width: `${metrics.value.width}px`,
  height: `${metrics.value.height}px`,
  transform: `scale(${scale.value})`,
  transformOrigin: 'top left',
}))
const scaleBoxStyle = computed(() => ({
  width: `${metrics.value.width * scale.value}px`,
  height: `${metrics.value.height * scale.value}px`,
}))
const videoBoxStyle = computed(() => {
  if (!hasVideo.value) {
    return {
      top: '0px',
      height: `${metrics.value.height}px`,
      background: '#000000',
    }
  }
  return {
    top: `${metrics.value.bannerHeight}px`,
    height: `${metrics.value.videoHeight}px`,
    background: store.style.video.scaleMode === 'crop' ? '#000000' : store.style.video.backgroundColor,
  }
})
const objectFit = computed(() => (store.style.video.scaleMode === 'crop' ? 'cover' : 'contain'))
const frameAspectStyle = computed(() => ({
  aspectRatio: `${metrics.value.width} / ${metrics.value.height}`,
}))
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

function measure() {
  const box = player.value ?? root.value
  if (!box || box.clientWidth < 20 || box.clientHeight < 20) return
  if (fullscreen.value) {
    const chrome = controlsEl.value?.offsetHeight ?? 68
    const availableH = Math.max(40, box.clientHeight - chrome)
    scale.value = Math.min(box.clientWidth / metrics.value.width, availableH / metrics.value.height)
    return
  }
  scale.value = Math.min(box.clientWidth / metrics.value.width, box.clientHeight / metrics.value.height)
}

function toggleFullscreen() {
  const node = player.value
  if (!node) return
  if (document.fullscreenElement) {
    void document.exitFullscreen()
    return
  }
  void node.requestFullscreen()
}

function onFullscreenChange() {
  fullscreen.value = document.fullscreenElement === player.value
  measure()
  requestAnimationFrame(measure)
}

function paint() {
  const target = canvas.value
  if (!target || !fontsReady.value) return
  const context = target.getContext('2d')
  if (!context) return
  target.width = metrics.value.width
  target.height = metrics.value.height
  if (!hasVideo.value) {
    context.clearRect(0, 0, target.width, target.height)
    return
  }
  const clip = activeClip.value
  const index = activeIndex.value
  drawOverlay(context, {
    width: metrics.value.width,
    height: metrics.value.height,
    bannerHeight: metrics.value.bannerHeight,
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
}

onMounted(async () => {
  await ensureFonts()
  fontsReady.value = true
  measure()
  paint()
  resizeObserver = new ResizeObserver(() => measure())
  if (root.value) resizeObserver.observe(root.value)
  if (player.value) resizeObserver.observe(player.value)
  if (controlsEl.value) resizeObserver.observe(controlsEl.value)
  document.addEventListener('fullscreenchange', onFullscreenChange)
  await nextTick()
  measure()
  if (segments.value.length > 0) void seek(0)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  if (document.fullscreenElement === player.value) void document.exitFullscreen()
})

watch(metrics, () => {
  measure()
  paint()
})
watch(
  () => [
    store.spans,
    store.style.banner,
    store.style.ranking,
    store.style.caption,
    activeIndex.value,
    clipLocalTime.value,
    playhead.value,
    store.clips.map((clip) => `${clip.title}\n${clip.rankColor ?? ''}\n${clip.titleColor ?? ''}\n${clip.playAtEnd ? '1' : '0'}\n${clip.objectUrl ? '1' : '0'}`).join('\n'),
  ],
  () => paint(),
  { deep: true },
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
      <div :style="scaleBoxStyle">
        <div class="preview-well relative cursor-pointer" :style="stageStyle" :title="t('ranking.preview.playOrPause')" @click="toggle">
          <div class="absolute left-0 z-0 w-full overflow-hidden" :style="videoBoxStyle">
            <AppEmptyState
              v-if="placeholderKind"
              fill
              surface="dark"
              class="absolute inset-0 z-0 px-4 sm:px-6"
              :title="placeholderTitle"
              :text="placeholderDescription"
            >
              <template #icon>
                <Film v-if="placeholderKind === 'addVideo'" :size="16" />
                <FilePlus v-else-if="placeholderKind === 'needsUpload'" :size="16" />
                <AlertCircle v-else :size="16" />
              </template>
            </AppEmptyState>
            <video
              ref="back"
              class="absolute inset-0 h-full w-full origin-center scale-110 object-cover blur-2xl"
              :class="store.style.video.scaleMode === 'blur' ? '' : 'hidden'"
              muted
              playsinline
            ></video>
            <video
              ref="videoA"
              class="absolute inset-0 h-full w-full"
              :class="hasVideo ? '' : 'hidden'"
              :style="{ objectFit, opacity: slotOpacity('a'), zIndex: slotZ('a') }"
              playsinline
              @error="onVideoError"
            ></video>
            <video
              ref="videoB"
              class="absolute inset-0 h-full w-full"
              :class="hasVideo ? '' : 'hidden'"
              :style="{ objectFit, opacity: slotOpacity('b'), zIndex: slotZ('b') }"
              playsinline
              @error="onVideoError"
            ></video>
          </div>
          <canvas ref="canvas" class="pointer-events-none absolute inset-0 z-10 h-full w-full"></canvas>
        </div>
      </div>
      </div>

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
