<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { Clapperboard, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from '@/lib/riboIcons'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '../../../i18n'
import { formatClock } from '../../../lib/format'
import { useImageMotionPlayback } from '../composables/useImageMotionPlayback'
import PreviewSeekSlider from '../../../components/studio/PreviewSeekSlider.vue'
import { useImageMotionStore } from '../stores/imageMotion'

const store = useImageMotionStore()
const { t } = useI18n()
const playback = useImageMotionPlayback()
const root = ref<HTMLElement | null>(null)
const player = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const controlsEl = ref<HTMLElement | null>(null)
const scale = ref(0.28)
const fullscreen = ref(false)
let paintRaf = 0
let resizeObserver: ResizeObserver | null = null

const stageStyle = computed(() => ({
  width: `${store.video.width}px`,
  height: `${store.video.height}px`,
  transform: `scale(${scale.value})`,
  transformOrigin: 'top left',
}))

const scaleBoxStyle = computed(() => ({
  width: `${store.video.width * scale.value}px`,
  height: `${store.video.height * scale.value}px`,
}))

const frameAspectStyle = computed(() => ({
  aspectRatio: `${store.video.width} / ${store.video.height}`,
}))

function measure() {
  const box = player.value ?? root.value
  if (!box || box.clientWidth < 20 || box.clientHeight < 20) return
  if (fullscreen.value) {
    const chrome = controlsEl.value?.offsetHeight ?? 68
    const availableH = Math.max(40, box.clientHeight - chrome)
    scale.value = Math.min(box.clientWidth / store.video.width, availableH / store.video.height)
    return
  }
  scale.value = Math.min(box.clientWidth / store.video.width, box.clientHeight / store.video.height)
}

function loopPaint() {
  playback.paint(canvasRef.value)
  paintRaf = requestAnimationFrame(loopPaint)
}

function toggleFullscreen() {
  if (!player.value) return
  if (document.fullscreenElement === player.value) void document.exitFullscreen()
  else void player.value.requestFullscreen()
}

function onFullscreenChange() {
  fullscreen.value = document.fullscreenElement === player.value
  void nextTick(measure)
}

onMounted(() => {
  void playback.preloadAll()
  paintRaf = requestAnimationFrame(loopPaint)
  measure()
  resizeObserver = new ResizeObserver(() => measure())
  if (root.value) resizeObserver.observe(root.value)
  if (player.value) resizeObserver.observe(player.value)
  if (controlsEl.value) resizeObserver.observe(controlsEl.value)
  document.addEventListener('fullscreenchange', onFullscreenChange)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(paintRaf)
  resizeObserver?.disconnect()
  document.removeEventListener('fullscreenchange', onFullscreenChange)
})

watch(
  () => [store.video.width, store.video.height],
  () => measure(),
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
      <div class="relative" :style="scaleBoxStyle">
        <div class="preview-well relative cursor-pointer" :style="stageStyle" :title="t('imageMotion.preview.playOrPause')" @click="playback.toggle()">
          <canvas ref="canvasRef" class="block" :style="{ width: `${store.video.width}px`, height: `${store.video.height}px` }" />
        </div>
        <AppEmptyState
          v-if="store.segments.length === 0"
          fill
          surface="dark"
          class="pointer-events-none absolute inset-0 z-[1] px-4 sm:px-6"
          :title="t('imageMotion.preview.emptyTitle')"
          :text="t('imageMotion.preview.emptyDescription')"
        >
          <template #icon><Clapperboard :size="16" /></template>
        </AppEmptyState>
      </div>
      </div>
      <div ref="controlsEl" class="absolute bottom-0 left-0 right-0 w-full shrink-0 px-3 pb-3 pt-2">
        <div class="flex items-center gap-1 text-white">
          <Button variant="ghost" size="icon-lg" class="disabled:opacity-40" type="button" :aria-label="playback.playing.value ? t('common.pause') : t('common.play')" :disabled="playback.duration.value <= 0" @click="playback.toggle()">
            <Pause v-if="playback.playing.value" :size="18" />
            <Play v-else :size="18" />
          </Button>
          <Button variant="ghost" size="icon-lg" type="button" :aria-label="playback.muted.value ? t('common.unmute') : t('common.mute')" @click="playback.muted.value = !playback.muted.value">
            <VolumeX v-if="playback.muted.value" :size="18" />
            <Volume2 v-else :size="18" />
          </Button>
          <span class="text-sm tabular-nums">{{ formatClock(playback.playhead.value) }} / {{ formatClock(playback.duration.value) }}</span>
          <Button variant="ghost" size="icon-lg" class="ms-auto" type="button" :aria-label="fullscreen ? t('common.exitFullscreen') : t('common.fullscreen')" @click="toggleFullscreen">
            <Minimize v-if="fullscreen" :size="18" />
            <Maximize v-else :size="18" />
          </Button>
        </div>
        <PreviewSeekSlider
          class="mt-2"
          :model-value="Math.min(playback.playhead.value, playback.duration.value)"
          :max="Math.max(playback.duration.value, 0.01)"
          :disabled="playback.duration.value <= 0"
          :aria-label="t('imageMotion.preview.playbackPosition')"
          @update:model-value="playback.seek"
        />
      </div>
    </div>
  </section>
</template>
