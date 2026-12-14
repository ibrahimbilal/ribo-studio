<script setup lang="ts">
import { Trash2 } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()

const music = computed(() => store.doc.backgroundMusic!)
const asset = computed(() => store.audioAssetForId(music.value.assetId))
</script>

<template>
  <section class="space-y-4 p-4 text-sm">
    <p class="font-medium text-zinc-200">{{ asset?.name ?? music.label }}</p>
    <label class="block">
      <span class="section-label mb-1 flex items-center justify-between gap-2">
        <span>{{ t('storyflow.music.volume') }}</span>
        <span class="text-xs font-normal tabular-nums text-zinc-500">{{ Math.round(music.volume * 100) }}%</span>
      </span>
      <input
        class="w-full"
        type="range"
        min="0"
        max="2"
        step="0.05"
        :value="music.volume"
        @input="store.updateBackgroundMusicSettings({ volume: Number(($event.target as HTMLInputElement).value) })"
      />
    </label>
    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.music.start') }}</span>
      <input
        class="field w-full"
        type="number"
        min="0"
        step="0.1"
        :value="music.startSec"
        @input="store.updateBackgroundMusicSettings({ startSec: Number(($event.target as HTMLInputElement).value) })"
      />
    </label>
    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.music.fadeIn') }}</span>
      <input
        class="field w-full"
        type="number"
        min="0"
        max="30"
        step="0.1"
        :value="music.fadeInSec"
        @input="store.updateBackgroundMusicSettings({ fadeInSec: Number(($event.target as HTMLInputElement).value) })"
      />
    </label>
    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.music.fadeOut') }}</span>
      <input
        class="field w-full"
        type="number"
        min="0"
        max="30"
        step="0.1"
        :value="music.fadeOutSec"
        @input="store.updateBackgroundMusicSettings({ fadeOutSec: Number(($event.target as HTMLInputElement).value) })"
      />
    </label>
    <button type="button" class="btn-secondary text-red-300" @click="store.clearBackgroundMusic()">
      <Trash2 :size="14" class="inline" /> {{ t('storyflow.music.remove') }}
    </button>
  </section>
</template>