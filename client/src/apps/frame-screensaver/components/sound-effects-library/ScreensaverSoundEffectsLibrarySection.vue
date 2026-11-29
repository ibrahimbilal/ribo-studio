<script setup lang="ts">
import { Trash2 } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AudioTrackCard from '../../../../components/audio/AudioTrackCard.vue'
import FileDropZone from '../../../../components/FileDropZone.vue'
import { exclusiveAudioPreview } from '../../../../composables/useExclusiveAudioPreview'
import { useI18n } from '../../../../i18n'
import {
  archiveSoundEffectLibrary,
  listSoundEffectLibrary,
  uploadSoundEffectLibrary,
  type SoundEffectLibraryEntry,
} from '../../../../lib/api'
import { countProjectsReferencingSoundEffectLibraryId } from '../../lib/screensaverAudioRefs'
import {
  joinDetailTooltip,
  soundEffectCardDetailLines,
  soundEffectCardMetaFromLibrary,
  soundEffectLibraryMetaLine,
} from '../../lib/soundEffectLibraryCardMeta'
import { S } from '../../lib/screensaverI18n'
import { useScreensaverStore } from '../../stores/screensaver'

const emit = defineEmits<{
  updated: [entries: SoundEffectLibraryEntry[]]
}>()

const store = useScreensaverStore()
const { t } = useI18n()

const entries = ref<SoundEffectLibraryEntry[]>([])
const query = ref('')
const loading = ref(false)
const uploadBusy = ref(false)
const previewId = ref<string | null>(null)
const previewProgress = ref(0)
const audioEl = ref<HTMLAudioElement | null>(null)

const detailLabels = computed(() => ({
  file: t(S('settings.soundEffects.libraryDetailFile')),
  size: t(S('settings.soundEffects.libraryDetailSize')),
  duration: t(S('settings.soundEffects.libraryDetailDuration')),
  format: t(S('settings.soundEffects.libraryDetailFormat')),
  uploaded: t(S('settings.soundEffects.libraryDetailUploaded')),
}))

const filtered = computed(() => {
  const rows = entries.value
  const q = query.value.trim().toLowerCase()
  if (!q) return rows
  return rows.filter(
    (row) => row.name.toLowerCase().includes(q) || row.originalFilename.toLowerCase().includes(q),
  )
})

function entryFileTooltip(entry: SoundEffectLibraryEntry): string {
  const meta = soundEffectCardMetaFromLibrary(entry)
  return joinDetailTooltip(soundEffectCardDetailLines(meta, detailLabels.value))
}

async function load() {
  loading.value = true
  try {
    entries.value = await listSoundEffectLibrary()
    emit('updated', entries.value)
  } catch {
    entries.value = []
    emit('updated', [])
  } finally {
    loading.value = false
  }
}

defineExpose({ reload: load })

async function onUpload(files: File[]) {
  const file = files[0]
  if (!file) return
  uploadBusy.value = true
  try {
    await uploadSoundEffectLibrary(file)
    await load()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload failed.'
    window.alert(message)
  } finally {
    uploadBusy.value = false
  }
}

async function removeEntry(id: string) {
  const refProjects = store.projects.map((item) => ({
    id: item.id,
    soundEffects: item.soundEffects,
    soundEffectAssetId: item.soundEffectAssetId,
  }))
  const refs = countProjectsReferencingSoundEffectLibraryId(refProjects, id)
  if (refs > 0) {
    window.alert(t(S('settings.soundEffects.libraryInUse'), { count: refs }))
    return
  }
  if (!window.confirm(t(S('settings.soundEffects.libraryDeleteConfirm')))) return
  try {
    await archiveSoundEffectLibrary(id)
    entries.value = entries.value.filter((row) => row.id !== id)
    emit('updated', entries.value)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Delete failed.'
    window.alert(message)
  }
}

function stopPreview() {
  audioEl.value?.pause()
  previewId.value = null
  previewProgress.value = 0
  exclusiveAudioPreview.release(stopPreview)
}

function syncPreviewProgress() {
  const audio = audioEl.value
  if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return
  previewProgress.value = Math.min(100, (audio.currentTime / audio.duration) * 100)
}

async function togglePreview(entry: SoundEffectLibraryEntry) {
  if (previewId.value === entry.id) {
    stopPreview()
    return
  }
  stopPreview()
  previewId.value = entry.id
  exclusiveAudioPreview.register(stopPreview)
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  const audio = audioEl.value
  if (!audio) return
  audio.src = `/api/screensaver/audio/${entry.id}`
  try {
    await audio.play()
    syncPreviewProgress()
  } catch {
    stopPreview()
  }
}

onMounted(() => {
  void load()
})

onBeforeUnmount(() => {
  stopPreview()
})
</script>

<template>
  <div class="space-y-3">
    <input
      v-model="query"
      type="search"
      class="field w-full"
      :placeholder="t(S('settings.soundEffects.librarySearch'))"
    />
    <FileDropZone
      :label="t(S('settings.soundEffects.libraryUpload'))"
      :drop-label="t(S('settings.audio.dropToUpload'))"
      accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
      :compact="true"
      :disabled="uploadBusy"
      @files="onUpload"
    />
    <AudioTrackCard
      v-if="uploadBusy"
      :title="t('common.loading')"
      status="loading"
      :status-label="t('common.loading')"
      show-status-row
    />
    <p v-if="loading" class="text-xs text-zinc-500">{{ t('common.loading') }}</p>
    <p v-else-if="filtered.length === 0" class="text-xs text-zinc-500">
      {{ t(S('settings.soundEffects.libraryEmptyList')) }}
    </p>
    <ul v-else class="max-h-64 space-y-2 overflow-y-auto pr-1">
      <li v-for="entry in filtered" :key="entry.id">
        <AudioTrackCard
          :title="entry.originalFilename"
          :meta-line="soundEffectLibraryMetaLine(entry) || null"
          status="ready"
          :status-label="t(S('settings.soundEffects.streamCopyReady'))"
          :status-tooltip="t(S('settings.soundEffects.streamCopyReady'))"
          :status-aria-label="t(S('settings.soundEffects.streamCopyReady'))"
          :format-file-name="entry.originalFilename"
          :title-tooltip="entryFileTooltip(entry)"
          :playing="previewId === entry.id"
          :playback-progress="previewId === entry.id ? previewProgress : null"
          show-play
          :play-label="t(S('settings.soundEffects.previewPlay'))"
          :pause-label="t(S('settings.soundEffects.previewStop'))"
          @toggle-play="togglePreview(entry)"
        >
          <template #trailing>
            <button
              type="button"
              class="icon-action icon-action--danger"
              :aria-label="t(S('settings.soundEffects.remove'))"
              :title="t(S('settings.soundEffects.remove'))"
              @click="removeEntry(entry.id)"
            >
              <Trash2 :size="16" />
            </button>
          </template>
        </AudioTrackCard>
      </li>
    </ul>
    <audio
      ref="audioEl"
      class="sr-only"
      preload="metadata"
      @timeupdate="syncPreviewProgress"
      @pause="previewId = null"
      @ended="stopPreview"
    />
  </div>
</template>