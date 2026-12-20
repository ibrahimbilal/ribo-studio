<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { Shuffle, SixteenthNotes, Trash2 } from '@/lib/riboIcons'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { computed, ref } from 'vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import StudioInput from '../../../components/studio/StudioInput.vue'
import AppAlertDialog from '../../../components/studio/AppAlertDialog.vue'
import { useI18n } from '../../../i18n'
import { useAudioLooperStore } from '../stores/audioLooper'
import LooperCompatibilityPanel from './LooperCompatibilityPanel.vue'
import LooperTrackList from './LooperTrackList.vue'

const store = useAudioLooperStore()
const { t } = useI18n()
const confirmClear = ref(false)

const shuffleLabel = computed(() => (store.shuffled ? t('looper.source.reshuffle') : t('looper.source.shuffle')))

function onFiles(files: File[]): void {
  if (files.length) void store.addFiles(files)
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="shrink-0 space-y-3 border-b border-line p-4">
      <label class="block">
        <span class="section-label mb-1 block">{{ t('common.project') }}</span>
        <StudioInput v-model="store.name" class="w-full min-w-0 font-semibold" maxlength="80" />
      </label>
      <FileDropZone
        compact
        accept="audio/*,.mp3,.wav,.flac,.m4a,.aac,.ogg"
        multiple
        :label="store.hasSource ? t('looper.source.addAudio') : t('looper.source.dropAudio')"
        :drop-label="store.hasSource ? t('looper.source.dropToAdd') : t('looper.source.dropToUpload')"
        :formats="t('looper.source.formats')"
        @files="onFiles"
      />
      <p v-if="store.pickError" class="text-xs text-red-300">{{ store.pickError }}</p>
    </div>

    <div class="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
      <h3 class="section-label">{{ t('looper.source.tracks') }}</h3>
      <div class="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-lg"
          class="text-zinc-300 disabled:opacity-40"
          type="button"
          :disabled="store.trackCount < 2"
          :aria-label="shuffleLabel"
          :title="shuffleLabel"
          @click="store.shuffleTracks()"
        >
          <Shuffle :size="14" />
        </Button>
        <Button
          variant="destructive"
          size="lg"
          class="px-2 !bg-transparent"
          type="button"
          :disabled="!store.hasSource"
          @click="confirmClear = true"
        >
          <Trash2 :size="14" />
          {{ t('common.deleteAll') }}
        </Button>
      </div>
    </div>

    <div class="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-3">
      <AppEmptyState
        v-if="!store.hasSource"
        class="px-2 py-6"
        :title="t('looper.source.emptyTracksTitle')"
        :text="t('looper.source.emptyTracksDescription')"
      >
        <template #icon><SixteenthNotes :size="16" /></template>
      </AppEmptyState>
      <template v-else>
        <LooperTrackList />
        <LooperCompatibilityPanel />
      </template>
    </div>

    <AppAlertDialog
      :open="confirmClear"
      :title="t('looper.source.clearTitle')"
      :cancel-label="t('looper.source.keepTracks')"
      :confirm-label="t('looper.source.removeAll')"
      destructive
      @cancel="confirmClear = false"
      @confirm="store.clearTracks(); confirmClear = false"
    >
      <p class="text-sm text-muted-foreground">{{ t('looper.source.clearBody') }}</p>
    </AppAlertDialog>
  </div>
</template>