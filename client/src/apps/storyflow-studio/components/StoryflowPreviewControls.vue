<script setup lang="ts">
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Square } from '@/lib/riboIcons'
import { computed, ref } from 'vue'
import { formatClock } from '../../../lib/format'
import { useI18n } from '../../../i18n'
import PreviewSeekSlider from '../../../components/studio/PreviewSeekSlider.vue'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()
const seeking = ref(false)

const duration = computed(() => store.totalDurationSec)
const timeSec = computed(() => store.playback.timeSec)
const playing = computed(() => store.playback.playing)
const previewMode = computed(() => store.playback.previewMode)
const inPreview = computed(() => previewMode.value !== 'edit')

function onSeekCommit(): void {
  seeking.value = false
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center gap-3 text-ink">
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
    <PreviewSeekSlider
      class="mt-2 w-full"
      :model-value="Math.min(timeSec, duration || timeSec)"
      :max="Math.max(duration, 0.01)"
      :disabled="duration <= 0"
      :aria-label="t('storyflow.timeline.rulerSeek')"
      @seek-start="seeking = true"
      @update:model-value="store.playback.seek"
      @seek-end="onSeekCommit"
    />
  </div>
</template>