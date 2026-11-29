<script setup lang="ts">
import { AudioLines, Pause, Play, Repeat, Volume2, VolumeX } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { exclusiveAudioPreview } from '../../../composables/useExclusiveAudioPreview'
import { formatClock } from '../../../lib/format'
import { soundEffectCardMetaFromLayer, soundEffectCardMetaLine } from '../lib/soundEffectLibraryCardMeta'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'
import { useScreensaverStore } from '../stores/screensaver'

const props = defineProps<{
  itemId: string
}>()

const store = useScreensaverStore()
const { t } = useI18n()
const audioEl = ref<HTMLAudioElement | null>(null)
const playing = ref(false)
const muted = ref(false)
const previewLoop = ref(true)
const ready = ref(false)
const seeking = ref(false)
const timelineTime = ref(0)
const duration = ref(0)

const item = computed(() => store.soundEffectItems.find((row) => row.id === props.itemId) ?? null)

const layer = computed(() => {
  const row = item.value
  if (!row?.audioFileId) return null
  const runtime = store.soundEffectRuntime[row.id]
  if (runtime?.availability !== 'available' || !runtime.url) return null
  return { item: row, url: runtime.url }
})

const label = computed(() => item.value?.fileName || t(S('previewSoundEffect.fallbackLabel')))

const metaLine = computed(() => {
  if (!layer.value) return ''
  const runtime = store.soundEffectRuntime[layer.value.item.id] ?? null
  const meta = soundEffectCardMetaFromLayer(layer.value.item, runtime, null)
  return meta ? soundEffectCardMetaLine(meta) : ''
})

const progress = computed(() => {
  if (duration.value <= 0) return 0
  return Math.min(100, Math.max(0, (timelineTime.value / duration.value) * 100))
})

function applyPlaybackSettings() {
  const audio = audioEl.value
  const current = layer.value
  if (!audio || !current) return
  audio.loop = previewLoop.value
  audio.volume = muted.value ? 0 : Math.max(0, Math.min(1, current.item.volume / 100))
}

function syncFromElement() {
  const audio = audioEl.value
  if (!audio || seeking.value) return
  if (Number.isFinite(audio.currentTime)) timelineTime.value = audio.currentTime
}

function stopPlayback() {
  const audio = audioEl.value
  if (!audio) return
  audio.pause()
  playing.value = false
  exclusiveAudioPreview.release(stopPlayback)
}

async function togglePlay() {
  const audio = audioEl.value
  if (!audio || !ready.value) return
  if (audio.paused) {
    exclusiveAudioPreview.register(stopPlayback)
    try {
      await audio.play()
      playing.value = true
    } catch {
      playing.value = false
      exclusiveAudioPreview.release(stopPlayback)
    }
    return
  }
  stopPlayback()
}

function toggleMute() {
  muted.value = !muted.value
  applyPlaybackSettings()
}

function toggleLoop() {
  previewLoop.value = !previewLoop.value
  applyPlaybackSettings()
}

function onSeekInput(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  seeking.value = true
  timelineTime.value = Number(target.value)
  const audio = audioEl.value
  if (!audio) return
  try {
    audio.currentTime = timelineTime.value
  } catch {
    // ignore
  }
}

function onSeekCommit() {
  seeking.value = false
  syncFromElement()
}

function onLoadedMetadata() {
  ready.value = true
  const audio = audioEl.value
  if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
    duration.value = audio.duration
  }
  applyPlaybackSettings()
  syncFromElement()
}

function onEnded() {
  if (previewLoop.value) return
  playing.value = false
  timelineTime.value = 0
  exclusiveAudioPreview.release(stopPlayback)
}

function bindSource() {
  const audio = audioEl.value
  const nextUrl = layer.value?.url ?? null
  if (!audio) return

  if (!nextUrl) {
    stopPlayback()
    ready.value = false
    duration.value = 0
    timelineTime.value = 0
    audio.removeAttribute('src')
    audio.load()
    return
  }

  if (audio.getAttribute('src') === nextUrl) {
    applyPlaybackSettings()
    return
  }

  stopPlayback()
  ready.value = false
  duration.value = 0
  timelineTime.value = 0
  audio.src = nextUrl
  audio.load()
  applyPlaybackSettings()
}

watch(
  [() => props.itemId, () => layer.value?.url ?? null],
  () => bindSource(),
  { flush: 'post', immediate: true },
)

watch([() => item.value?.volume, () => muted.value, () => previewLoop.value], () => applyPlaybackSettings())

onBeforeUnmount(() => {
  stopPlayback()
  const audio = audioEl.value
  if (!audio) return
  audio.removeAttribute('src')
  audio.load()
})
</script>

<template>
  <div class="shrink-0 rounded-lg border border-line bg-elevated/90 px-3 py-2">
    <div class="flex min-w-0 items-center gap-3 text-zinc-200">
      <button
        class="cursor-pointer disabled:cursor-default disabled:opacity-40"
        type="button"
        :aria-label="playing ? t(S('previewAudio.pauseAria')) : t(S('previewAudio.playAria'))"
        :title="playing ? t(S('previewAudio.pauseTitle')) : t(S('previewAudio.playTitle'))"
        :disabled="!ready"
        @click="togglePlay"
      >
        <Pause v-if="playing" :size="18" />
        <Play v-else :size="18" />
      </button>
      <button
        class="cursor-pointer"
        type="button"
        :aria-label="muted ? t(S('previewAudio.unmuteAria')) : t(S('previewAudio.muteAria'))"
        :title="muted ? t(S('previewAudio.unmuteTitle')) : t(S('previewAudio.muteTitle'))"
        @click="toggleMute"
      >
        <VolumeX v-if="muted" :size="18" />
        <Volume2 v-else :size="18" />
      </button>
      <button
        class="cursor-pointer rounded p-0.5 disabled:cursor-default disabled:opacity-40"
        type="button"
        :class="previewLoop ? 'text-brand' : 'text-zinc-400 hover:text-zinc-200'"
        :aria-label="previewLoop ? t(S('previewSoundEffect.loopOffAria')) : t(S('previewSoundEffect.loopOnAria'))"
        :title="previewLoop ? t(S('previewSoundEffect.loopOffTitle')) : t(S('previewSoundEffect.loopOnTitle'))"
        :disabled="!ready"
        @click="toggleLoop"
      >
        <Repeat :size="18" />
      </button>
      <AudioLines class="hidden size-4 shrink-0 text-zinc-500 sm:block" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate text-sm text-zinc-300" :title="label">{{ label }}</span>
      <span class="shrink-0 text-sm tabular-nums text-zinc-400">
        {{ formatClock(timelineTime) }} / {{ formatClock(duration) }}
      </span>
    </div>
    <p v-if="metaLine" class="mt-1 text-xs text-zinc-500">{{ metaLine }}</p>
    <div class="relative mt-2">
      <input
        class="preview-seek relative z-0"
        type="range"
        min="0"
        :max="Math.max(duration, 0.01)"
        step="0.01"
        :value="Math.min(timelineTime, duration || timelineTime)"
        :disabled="!ready || duration <= 0"
        :style="{ '--progress': `${progress}%` }"
        :aria-label="t(S('previewSoundEffect.seekAria'))"
        @pointerdown="seeking = true"
        @input="onSeekInput"
        @change="onSeekCommit"
        @pointerup="onSeekCommit"
        @pointercancel="onSeekCommit"
      />
    </div>
    <audio
      ref="audioEl"
      class="hidden"
      preload="metadata"
      @loadedmetadata="onLoadedMetadata"
      @durationchange="onLoadedMetadata"
      @timeupdate="syncFromElement"
      @seeked="onSeekCommit"
      @play="playing = true"
      @pause="playing = false"
      @ended="onEnded"
      @error="ready = false"
    />
  </div>
</template>

<style scoped>
.preview-seek {
  -webkit-appearance: none;
  appearance: none;
  display: block;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: linear-gradient(to right, #f4f4f5 var(--progress, 0%), #3f3f46 var(--progress, 0%));
  cursor: pointer;
}

.preview-seek:disabled {
  cursor: default;
  opacity: 0.45;
}

.preview-seek::-webkit-slider-runnable-track {
  height: 3px;
  background: transparent;
}

.preview-seek::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 10px;
  margin-top: -3.5px;
  border: 0;
  border-radius: 999px;
  background: #f4f4f5;
}

.preview-seek::-moz-range-track {
  height: 3px;
  background: transparent;
  border: 0;
}

.preview-seek::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border: 0;
  border-radius: 999px;
  background: #f4f4f5;
}
</style>