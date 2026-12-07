<script setup lang="ts">
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Square } from '@lucide/vue'
import { computed, ref } from 'vue'
import { formatClock } from '../../../lib/format'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()
const seeking = ref(false)

const duration = computed(() => store.totalDurationSec)
const timeSec = computed(() => store.playback.timeSec)
const playing = computed(() => store.playback.playing)
const previewMode = computed(() => store.playback.previewMode)
const inPreview = computed(() => previewMode.value !== 'edit')

const progress = computed(() => {
  if (duration.value <= 0) return 0
  return Math.min(100, Math.max(0, (timeSec.value / duration.value) * 100))
})

function onSeekInput(event: Event): void {
  store.playback.seek(Number((event.target as HTMLInputElement).value))
}

function onSeekCommit(): void {
  seeking.value = false
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center gap-3 text-zinc-200">
      <button
        class="cursor-pointer disabled:cursor-default disabled:opacity-40"
        type="button"
        :aria-label="playing ? t('storyflow.preview.pause') : t('storyflow.preview.play')"
        :title="playing ? t('storyflow.preview.pause') : t('storyflow.preview.play')"
        :disabled="duration <= 0"
        @click="playing ? store.playback.pause() : store.playback.play()"
      >
        <Pause v-if="playing" :size="18" />
        <Play v-else :size="18" />
      </button>
      <button
        class="cursor-pointer disabled:cursor-default disabled:opacity-40"
        type="button"
        :aria-label="t('storyflow.preview.restart')"
        :title="t('storyflow.preview.restart')"
        :disabled="duration <= 0"
        @click="store.playback.restart()"
      >
        <RotateCcw :size="18" />
      </button>
      <button
        class="cursor-pointer disabled:cursor-default disabled:opacity-40"
        type="button"
        :aria-label="t('storyflow.preview.previousScene')"
        :title="t('storyflow.preview.previousScene')"
        :disabled="store.doc.scenes.findIndex((s) => s.id === store.doc.activeSceneId) <= 0"
        @click="store.seekToPreviousScene()"
      >
        <ChevronLeft :size="18" />
      </button>
      <button
        class="cursor-pointer disabled:cursor-default disabled:opacity-40"
        type="button"
        :aria-label="t('storyflow.preview.nextScene')"
        :title="t('storyflow.preview.nextScene')"
        :disabled="
          store.doc.scenes.findIndex((s) => s.id === store.doc.activeSceneId) >= store.doc.scenes.length - 1
        "
        @click="store.seekToNextScene()"
      >
        <ChevronRight :size="18" />
      </button>
      <button
        v-if="inPreview"
        class="cursor-pointer"
        type="button"
        :aria-label="t('storyflow.preview.exit')"
        :title="t('storyflow.preview.exit')"
        @click="store.playback.exitPreview()"
      >
        <Square :size="18" />
      </button>
      <span class="text-sm tabular-nums text-zinc-400">
        {{ formatClock(timeSec) }} / {{ formatClock(duration) }}
      </span>
    </div>
    <input
      class="preview-seek mt-2 w-full"
      type="range"
      min="0"
      :max="Math.max(duration, 0.01)"
      step="0.01"
      :value="Math.min(timeSec, duration || timeSec)"
      :disabled="duration <= 0"
      :style="{ '--progress': `${progress}%` }"
      :aria-label="t('storyflow.timeline.rulerSeek')"
      @pointerdown="seeking = true"
      @input="onSeekInput"
      @change="onSeekCommit"
      @pointerup="onSeekCommit"
      @pointercancel="onSeekCommit"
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