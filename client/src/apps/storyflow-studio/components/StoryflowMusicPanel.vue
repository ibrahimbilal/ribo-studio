<script setup lang="ts">
import { Trash2, Upload } from '@lucide/vue'
import { computed } from 'vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import { STORYFLOW_IMPORT_AUDIO_EXTENSIONS } from '@shared/storyflowVoiceover'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const props = withDefaults(
  defineProps<{
    /** Hide import UI; show settings only (project already has music). */
    settingsOnly?: boolean
  }>(),
  { settingsOnly: false },
)

const store = useStoryflowStore()
const { t } = useI18n()

const music = computed(() => store.doc.backgroundMusic ?? null)
const asset = computed(() => store.audioAssetForId(music.value?.assetId))

async function onImport(files: File[]): Promise<void> {
  const file = files[0]
  if (!file) return
  await store.persistBackgroundMusicBlob(file, file.name, 'imported', file.type)
}
</script>

<template>
  <section class="space-y-4 p-4 text-sm">
    <p v-if="!settingsOnly" class="text-zinc-400">{{ t('storyflow.music.hint') }}</p>
    <FileDropZone
      v-if="!music && !settingsOnly"
      accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm"
      :label="t('storyflow.music.import')"
      :formats="STORYFLOW_IMPORT_AUDIO_EXTENSIONS.join(', ')"
      @files="onImport"
    >
      <div class="flex flex-col items-center gap-1 py-4 text-center text-xs text-zinc-500">
        <Upload class="size-5" />
        <span>{{ t('storyflow.voiceover.importFormats') }}</span>
      </div>
    </FileDropZone>
    <template v-else-if="music">
      <p class="font-medium text-zinc-200">{{ asset?.name ?? music.label }}</p>
      <label class="block">
        <span class="section-label mb-1 block">{{ t('storyflow.music.volume') }}</span>
        <input
          class="field w-full"
          type="number"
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
      <div class="flex gap-2">
        <label class="btn-secondary cursor-pointer">
          <Upload :size="14" class="inline" /> {{ t('storyflow.music.replace') }}
          <input type="file" accept="audio/*" class="hidden" @change="(e) => e.target && onImport([...(e.target as HTMLInputElement).files ?? []])" />
        </label>
        <button type="button" class="btn-secondary text-red-300" @click="store.clearBackgroundMusic()">
          <Trash2 :size="14" class="inline" /> {{ t('storyflow.music.remove') }}
        </button>
      </div>
    </template>
  </section>
</template>