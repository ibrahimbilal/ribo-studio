<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { Minus, Music2, Plus, Trash2 } from '@/lib/riboIcons'
import AppEmptyState from '../../../../components/studio/AppEmptyState.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AudioTrackCard from '../../../../components/audio/AudioTrackCard.vue'
import FileDropZone from '../../../../components/FileDropZone.vue'
import { exclusiveAudioPreview } from '../../../../composables/useExclusiveAudioPreview'
import { useI18n } from '../../../../i18n'
import { studioConfirm } from '../../../../lib/studioAlert'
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
import { isBuiltinSoundEffectId } from '@shared/bundledSoundEffects'
import { groupSoundEffectLibraryByCategory } from '@shared/bundledSoundEffects'
import { S } from '../../lib/screensaverI18n'
import { canAddSoundEffectLayer } from '../../lib/soundEffectLayerRuntime'
import { useScreensaverStore } from '../../stores/screensaver'

const store = useScreensaverStore()
const { t } = useI18n()

const entries = ref<SoundEffectLibraryEntry[]>([])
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

const groupedEntries = computed(() => groupSoundEffectLibraryByCategory(entries.value))

const projectAssetIds = computed(
  () => new Set(store.soundEffectItems.map((item) => item.audioFileId).filter((id): id is string => Boolean(id))),
)

const canAddLayer = computed(() => canAddSoundEffectLayer(store.soundEffectItems))

function isInProject(entry: SoundEffectLibraryEntry): boolean {
  return projectAssetIds.value.has(entry.id)
}

function addToProject(entry: SoundEffectLibraryEntry) {
  void store.addSoundEffectFromLibraryEntry(entry)
}

function removeFromProject(entry: SoundEffectLibraryEntry) {
  store.removeSoundEffectByAssetId(entry.id)
}

function entryStatusLabel(entry: SoundEffectLibraryEntry): string {
  return isBuiltinSoundEffectId(entry.id)
    ? t(S('settings.soundEffects.libraryBundledStatus'))
    : t(S('settings.soundEffects.streamCopyReady'))
}

function entryFileTooltip(entry: SoundEffectLibraryEntry): string {
  const meta = soundEffectCardMetaFromLibrary(entry)
  return joinDetailTooltip(soundEffectCardDetailLines(meta, detailLabels.value))
}

async function load() {
  loading.value = true
  try {
    entries.value = await listSoundEffectLibrary()
  } catch {
    entries.value = []
  } finally {
    loading.value = false
  }
}

defineExpose({ reload: load })

async function onUpload(files: File[]) {
  if (files.length === 0) return
  uploadBusy.value = true
  const errors: string[] = []
  try {
    for (const file of files) {
      try {
        await uploadSoundEffectLibrary(file)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Upload failed.'
        errors.push(`${file.name}: ${message}`)
      }
    }
    await load()
    if (errors.length > 0) {
      window.alert(
        errors.length === files.length
          ? errors.join('\n')
          : `${t(S('settings.soundEffects.libraryUploadPartial'))}\n${errors.join('\n')}`,
      )
    }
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
  const ok = await studioConfirm({
    title: t('common.confirm'),
    description: t(S('settings.soundEffects.libraryDeleteConfirm')),
    confirmLabel: t('common.confirm'),
    cancelLabel: t('common.cancel'),
    destructive: true,
  })
  if (!ok) return
  try {
    await archiveSoundEffectLibrary(id)
    entries.value = entries.value.filter((row) => row.id !== id)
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
  audio.src = `/api/screensaver/audio/${encodeURIComponent(entry.id)}`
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
    <p v-if="loading" class="text-xs text-zinc-500">{{ t('common.loading') }}</p>
    <AppEmptyState
      v-else-if="entries.length === 0"
      class="py-2"
      :title="t(S('settings.soundEffects.libraryEmptyListTitle'))"
      :text="t(S('settings.soundEffects.libraryEmptyListDescription'))"
    >
      <template #icon><Music2 :size="16" /></template>
    </AppEmptyState>
    <div v-else class="max-h-94 space-y-4 overflow-y-auto pr-1">
      <section v-for="group in groupedEntries" :key="group.category" class="space-y-2">
        <h4 class="section-label text-zinc-400">{{ group.category }}</h4>
        <ul class="space-y-2">
          <li v-for="entry in group.entries" :key="entry.id">
            <AudioTrackCard
              :title="entry.name"
              :meta-line="soundEffectLibraryMetaLine(entry) || null"
              status="ready"
              :status-label="entryStatusLabel(entry)"
              :status-tooltip="entryStatusLabel(entry)"
              :status-aria-label="entryStatusLabel(entry)"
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
                <div class="flex items-center gap-0.5">
                  <Button
                    v-if="isInProject(entry)"
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    class="icon-action"
                    :aria-label="t(S('settings.soundEffects.libraryRemoveFromProject'))"
                    :title="t(S('settings.soundEffects.libraryRemoveFromProject'))"
                    @click="removeFromProject(entry)"
                  >
                    <Minus :size="16" />
                  </Button>
                  <Button
                    v-else
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    class="icon-action"
                    :aria-label="t(S('settings.soundEffects.libraryAddToProject'))"
                    :title="t(S('settings.soundEffects.libraryAddToProject'))"
                    :disabled="!canAddLayer"
                    @click="addToProject(entry)"
                  >
                    <Plus :size="16" />
                  </Button>
                  <Button
                    v-if="!isBuiltinSoundEffectId(entry.id)"
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    class="icon-action icon-action--danger"
                    :aria-label="t(S('settings.soundEffects.remove'))"
                    :title="t(S('settings.soundEffects.remove'))"
                    @click="removeEntry(entry.id)"
                  >
                    <Trash2 :size="16" />
                  </Button>
                </div>
              </template>
            </AudioTrackCard>
          </li>
        </ul>
      </section>
    </div>
    <FileDropZone
      :label="t(S('settings.soundEffects.libraryUpload'))"
      :drop-label="t(S('settings.audio.dropToUpload'))"
      accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
      :multiple="true"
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