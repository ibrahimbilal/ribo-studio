<script setup lang="ts">
import { AudioLines, Pause, Play, Repeat, Volume2, VolumeX } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { formatClock } from '../../../lib/format'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'
import { useScreensaverStore } from '../stores/screensaver'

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

const visible = computed(
  () =>
    store.soundEffectsEnabled &&
    Boolean(store.soundEffectUrl) &&
    Boolean(store.soundEffectAssetId) &&
    store.soundEffectAvailability === 'available',
)

const label = computed(() => store.soundEffectFileName || t(S('previewSoundEffect.fallbackLabel')))

const progress = computed(() => {
  if (duration.value <= 0) return 0
  return Math.min(100, Math.max(0, (timelineTime.value / duration.value) * 100))
})

function applyPlaybackSettings() {
  const audio = audioEl.value
  if (!audio) return
  audio.loop = previewLoop.value
  audio.volume = muted.value ? 0 : Math.max(0, Math.min(1, store.soundEffectVolume / 100))
}

function syncFromElement() {
  const audio = audioEl.value
  if (!audio || seeking.value) return
  if (Number.isFinite(audio.currentTime)) timelineTime.value = audio.currentTime
}

async function togglePlay() {
  const audio = audioEl.value
  if (!audio || !ready.value) return
  if (audio.paused) {
    try {
      await audio.play()
      playing.value = true
    } catch {
      playing.value = false
    }
    return
  }
  audio.pause()
  playing.value = false
}

function toggleMute() {
  muted.value = !muted.value
  applyPlaybackSettings()
}

function toggleLoop() {
  previewLoop.value = !previewLoop.value
  applyPlaybackSettings()
}

function stopPlayback() {
  const audio = audioEl.value
  if (!audio) return
  audio.pause()
  playing.value = false
}

function onSeekInput(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  seeking.value = true
  const next = Number(target.value)
  timelineTime.value = next
  const audio = audioEl.value
  if (!audio) return
  try {
    audio.currentTime = next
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
}

function bindSource() {
  stopPlayback()
  ready.value = false
  duration.value = 0
  timelineTime.value = 0
  const audio = audioEl.value
  const url = store.soundEffectUrl
  if (!audio || !visible.value || !url) {
    if (audio) {
      audio.removeAttribute('src')
      audio.load()
    }
    return
  }
  if (audio.getAttribute('src') !== url) {
    audio.src = url
    audio.load()
  }
  applyPlaybackSettings()
}

watch(
  () =>
    [
      visible.value,
      store.soundEffectsEnabled,
      store.soundEffectUrl,
      store.soundEffectAssetId,
      store.soundEffectAvailability,
    ] as const,
  () => bindSource(),
  { flush: 'post', immediate: true },
)

watch(
  () => [store.soundEffectVolume, muted.value, previewLoop.value] as const,
  () => applyPlaybackSettings(),
)

onBeforeUnmount(() => {
  stopPlayback()
  const audio = audioEl.value
  if (!audio) return
  audio.removeAttribute('src')
  audio.load()
})
</script>

<template>
  <div v-if="visible" class="mt-2 shrink-0 rounded-lg border border-line bg-elevated/90 px-3 py-2">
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