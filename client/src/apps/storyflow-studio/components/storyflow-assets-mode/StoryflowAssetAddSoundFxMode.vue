<script setup lang="ts">
import type { StoryflowSoundFxKitCategory } from '@shared/storyflowCatalog'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/shadcn/button'
import { Input } from '@/components/shadcn/input'
import { Plus } from '@/lib/riboIcons'
import AudioTrackCard from '../../../../components/audio/AudioTrackCard.vue'
import FileDropZone from '../../../../components/FileDropZone.vue'
import { exclusiveAudioPreview } from '../../../../composables/useExclusiveAudioPreview'
import { formatAudioTechnicalMetaLine } from '../../../../lib/audioTechnicalMeta'
import { audioFormatKey } from '../../../../lib/media'
import { useI18n } from '../../../../i18n'
import {
  fetchStoryflowSoundFxCatalog,
  storyflowCatalogSfxInsertVolume,
  storyflowSoundFxPlaybackUrl,
  type StoryflowSoundFxCatalogItem,
} from '../../lib/storyflowCatalogApi'
import { STORYFLOW_AUDIO_UPLOAD_ACCEPT } from '../../lib/storyflowAssetUploadAccept'
import { useStoryflowStore } from '../../stores/storyflow'

const props = defineProps<{ active?: boolean }>()
const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

const uploading = ref(false)
const sfxCategories = ref<StoryflowSoundFxKitCategory[]>([])
const sfxItems = ref<StoryflowSoundFxCatalogItem[]>([])
const sfxKitDefaultVolume = ref<number | undefined>(undefined)
const sfxCatalogLoaded = ref(false)
const sfxCategory = ref('all')
const sfxSearch = ref('')
const sfxPreviewId = ref<string | null>(null)
const sfxPreviewProgress = ref(0)
const sfxPreviewAudioEl = ref<HTMLAudioElement | null>(null)

const filteredSfx = computed(() => {
  const q = sfxSearch.value.trim().toLowerCase()
  return sfxItems.value.filter((item) => {
    if (sfxCategory.value !== 'all' && item.category !== sfxCategory.value) return false
    if (!q) return true
    return item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)
  })
})

async function loadSfxCatalog(): Promise<void> {
  const payload = await fetchStoryflowSoundFxCatalog()
  sfxCategories.value = payload.categories
  sfxKitDefaultVolume.value = payload.defaultVolume
  sfxItems.value = payload.items
  sfxCatalogLoaded.value = true
}

watch(
  () => props.active,
  (isActive) => {
    if (!isActive) stopSfxPreview()
    else if (!sfxCatalogLoaded.value) void loadSfxCatalog()
  },
  { immediate: true },
)

async function onSfxUpload(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.addSoundFxFromUpload(file)
    emit('close')
  } finally {
    uploading.value = false
  }
}

function sfxCatalogMetaLine(item: StoryflowSoundFxCatalogItem): string {
  return formatAudioTechnicalMetaLine({
    fileSize: item.fileSize,
    durationSec: item.durationSec,
    sampleRate: item.sampleRate,
    channels: item.channels,
  })
}

function sfxCatalogFormatName(item: StoryflowSoundFxCatalogItem): string {
  const ext = audioFormatKey('', item.mimeType)
  return ext ? `${item.id}.${ext}` : item.id
}

function syncSfxPreviewProgress(): void {
  const audio = sfxPreviewAudioEl.value
  if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return
  sfxPreviewProgress.value = Math.min(100, (audio.currentTime / audio.duration) * 100)
}

function stopSfxPreview(): void {
  sfxPreviewAudioEl.value?.pause()
  sfxPreviewId.value = null
  sfxPreviewProgress.value = 0
  exclusiveAudioPreview.release(stopSfxPreview)
}

async function toggleSfxPreview(item: StoryflowSoundFxCatalogItem): Promise<void> {
  if (sfxPreviewId.value === item.id) {
    stopSfxPreview()
    return
  }
  stopSfxPreview()
  sfxPreviewId.value = item.id
  exclusiveAudioPreview.register(stopSfxPreview)
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  const url = storyflowSoundFxPlaybackUrl(item)
  if (!url) return
  const audio = sfxPreviewAudioEl.value
  if (!audio) return
  audio.src = url
  try {
    await audio.play()
    syncSfxPreviewProgress()
  } catch {
    stopSfxPreview()
  }
}

function addCatalogSfx(item: StoryflowSoundFxCatalogItem): void {
  const duration = item.durationSec ?? 1
  const fileUrl = storyflowSoundFxPlaybackUrl(item)
  const volume = storyflowCatalogSfxInsertVolume(item, sfxKitDefaultVolume.value)
  store.addSoundFxFromCatalog(item.id, item.name, duration, fileUrl, volume)
  emit('close')
}

onMounted(() => {
  if (props.active && !sfxCatalogLoaded.value) void loadSfxCatalog()
})

onBeforeUnmount(() => {
  stopSfxPreview()
})
</script>

<template>
  <FileDropZone
    class="mb-4"
    :accept="STORYFLOW_AUDIO_UPLOAD_ACCEPT"
    :disabled="uploading"
    :label="t('storyflow.soundFx.dropUpload')"
    :hint="t('storyflow.soundFx.uploadFormats')"
    @files="onSfxUpload"
  />
  <Input v-model="sfxSearch" class="mb-2" :placeholder="t('storyflow.soundFx.search')" />
  <div class="mb-2 flex flex-wrap gap-1 border-b border-line pb-2">
    <Button
      type="button"
      size="sm"
      :variant="sfxCategory === 'all' ? 'default' : 'ghost'"
      @click="sfxCategory = 'all'"
    >
      {{ t('storyflow.soundFx.categoryAll') }}
    </Button>
    <Button
      v-for="cat in sfxCategories"
      :key="cat.id"
      type="button"
      size="sm"
      :variant="sfxCategory === cat.id ? 'default' : 'ghost'"
      @click="sfxCategory = cat.id"
    >
      {{ cat.label }}
    </Button>
  </div>
  <div class="max-h-56 space-y-2 overflow-y-auto pr-1">
    <p v-if="sfxCatalogLoaded && !filteredSfx.length" class="py-4 text-center text-sm text-zinc-500">
      {{ t('storyflow.soundFx.catalogEmpty') }}
    </p>
    <ul v-else class="space-y-2">
      <li v-for="item in filteredSfx" :key="item.id">
        <AudioTrackCard
          :title="item.name"
          :meta-line="sfxCatalogMetaLine(item) || null"
          status="ready"
          :status-label="t('storyflow.soundFx.catalogBundledStatus')"
          :status-tooltip="t('storyflow.soundFx.catalogBundledStatus')"
          :status-aria-label="t('storyflow.soundFx.catalogBundledStatus')"
          :format-file-name="sfxCatalogFormatName(item)"
          :playing="sfxPreviewId === item.id"
          :playback-progress="sfxPreviewId === item.id ? sfxPreviewProgress : null"
          show-play
          :play-label="t('storyflow.soundFx.preview')"
          :pause-label="t('storyflow.soundFx.stop')"
          @toggle-play="toggleSfxPreview(item)"
        >
          <template #trailing>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              class="icon-action"
              :aria-label="t('storyflow.soundFx.addToProject')"
              :title="t('storyflow.soundFx.addToProject')"
              @click="addCatalogSfx(item)"
            >
              <Plus :size="16" />
            </Button>
          </template>
        </AudioTrackCard>
      </li>
    </ul>
    <audio
      ref="sfxPreviewAudioEl"
      class="sr-only"
      preload="metadata"
      @timeupdate="syncSfxPreviewProgress"
      @pause="sfxPreviewId = null"
      @ended="stopSfxPreview"
    />
  </div>
</template>