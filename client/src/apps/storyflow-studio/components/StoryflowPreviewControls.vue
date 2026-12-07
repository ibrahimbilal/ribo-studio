<script setup lang="ts">
import { Pause, Play, RotateCcw, Square } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()

const duration = computed(() => store.scene.durationSec)
const timeSec = computed(() => store.playback.timeSec)
const playing = computed(() => store.playback.playing)
const previewMode = computed(() => store.playback.previewMode)

const timeLabel = computed(() => formatTime(timeSec.value))
const inPreview = computed(() => previewMode.value !== 'edit')

function formatTime(sec: number): string {
  const clamped = Math.max(0, sec)
  const m = Math.floor(clamped / 60)
  const s = Math.floor(clamped % 60)
  const ms = Math.floor((clamped % 1) * 100)
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`
}

function onSeekInput(event: Event): void {
  store.playback.seek(Number((event.target as HTMLInputElement).value))
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <div class="flex items-center gap-1">
      <button
        v-if="!playing"
        class="btn btn-primary btn-icon cursor-pointer"
        type="button"
        :title="t('storyflow.preview.play')"
        @click="store.playback.play()"
      >
        <Play class="size-4" />
      </button>
      <button
        v-else
        class="btn btn-primary btn-icon cursor-pointer"
        type="button"
        :title="t('storyflow.preview.pause')"
        @click="store.playback.pause()"
      >
        <Pause class="size-4" />
      </button>
      <button class="btn btn-ghost btn-icon cursor-pointer" type="button" :title="t('storyflow.preview.restart')" @click="store.playback.restart()">
        <RotateCcw class="size-4" />
      </button>
      <button
        v-if="inPreview"
        class="btn btn-ghost btn-icon cursor-pointer"
        type="button"
        :title="t('storyflow.preview.exit')"
        @click="store.playback.exitPreview()"
      >
        <Square class="size-4" />
      </button>
    </div>
    <span class="font-mono text-xs text-zinc-400">{{ timeLabel }} / {{ formatTime(duration) }}</span>
    <input
      class="min-w-[120px] flex-1"
      type="range"
      min="0"
      :max="duration"
      step="0.05"
      :value="timeSec"
      :disabled="playing"
      @input="onSeekInput"
    />
  </div>
</template>