<script setup lang="ts">
import { STORYFLOW_CHART_KINDS, STORYFLOW_SHAPE_KINDS, type StoryflowChartKind, type StoryflowShapeKind } from '@shared/storyflowProject'
import type { StoryflowSoundFxKitCategory } from '@shared/storyflowCatalog'
import { computed, inject, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/shadcn/button'
import { Input } from '@/components/shadcn/input'
import AppDialog from '../../../components/studio/AppDialog.vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import { useI18n } from '../../../i18n'
import { isComingSoonAssetMode, type StoryflowAssetAddMode } from '../lib/storyflowAssetTypes'
import {
  STORYFLOW_ICON_CATEGORY_IDS,
  STORYFLOW_BUILTIN_ICONS,
  type StoryflowIconCategoryId,
} from '../lib/storyflowBuiltinIcons'
import {
  fetchStoryflowSoundFxCatalog,
  storyflowCatalogSfxInsertVolume,
  storyflowSoundFxPlaybackUrl,
  type StoryflowSoundFxCatalogItem,
} from '../lib/storyflowCatalogApi'
import { STORYFLOW_SHAPE_KIND_ICONS } from '../lib/storyflowShapeKindIcons'
import { useStoryflowStore } from '../stores/storyflow'

export type { StoryflowAssetAddMode } from '../lib/storyflowAssetTypes'

const open = defineModel<boolean>('open', { default: false })
const mode = defineModel<StoryflowAssetAddMode | null>('mode', { default: null })

const store = useStoryflowStore()
const { t } = useI18n()
const focusInspector = inject<(tab: 'music') => void>('storyflowFocusInspector')
const uploading = ref(false)

const shapeKinds = STORYFLOW_SHAPE_KINDS
const chartKinds = STORYFLOW_CHART_KINDS

const iconSearch = ref('')
const iconCategory = ref<StoryflowIconCategoryId | 'all'>('tech')
const filteredIcons = computed(() => {
  const q = iconSearch.value.trim().toLowerCase()
  const categoryScope = q ? 'all' : iconCategory.value
  return STORYFLOW_BUILTIN_ICONS.filter((item) => {
    if (categoryScope !== 'all' && item.category !== categoryScope) return false
    if (!q) return true
    return item.id.includes(q) || t(item.labelKey).toLowerCase().includes(q)
  })
})

const sfxCategories = ref<StoryflowSoundFxKitCategory[]>([])
const sfxItems = ref<StoryflowSoundFxCatalogItem[]>([])
const sfxKitDefaultVolume = ref<number | undefined>(undefined)
const sfxCatalogLoaded = ref(false)
const sfxCategory = ref('all')
const sfxSearch = ref('')
const sfxPreviewId = ref<string | null>(null)
let sfxPreviewAudio: HTMLAudioElement | null = null

const filteredSfx = computed(() => {
  const q = sfxSearch.value.trim().toLowerCase()
  return sfxItems.value.filter((item) => {
    if (sfxCategory.value !== 'all' && item.category !== sfxCategory.value) return false
    if (!q) return true
    return item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)
  })
})

const imageAccept = 'image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg'
const videoAccept = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v'
const musicAccept = 'audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm'
const sfxAccept = musicAccept

const dialogTitle = () => {
  const value = mode.value
  if (!value) return ''
  if (value === 'video') return t('storyflow.assets.addVideoTitle')
  if (value === 'shape') return t('storyflow.assets.addShapeTitle')
  if (value === 'music') return t('storyflow.assets.addMusicTitle')
  if (value === 'icons') return t('storyflow.assets.addIconsTitle')
  if (value === 'charts') return t('storyflow.assets.addChartsTitle')
  if (value === 'soundFx') return t('storyflow.assets.addSoundFxTitle')
  if (isComingSoonAssetMode(value)) return t('storyflow.assets.comingSoonTitle')
  return t('storyflow.assets.addImageTitle')
}

watch(open, (isOpen) => {
  if (!isOpen) {
    uploading.value = false
    stopSfxPreview()
  }
  if (isOpen && mode.value === 'soundFx' && !sfxCatalogLoaded.value) void loadSfxCatalog()
})

async function loadSfxCatalog(): Promise<void> {
  const payload = await fetchStoryflowSoundFxCatalog()
  sfxCategories.value = payload.categories
  sfxKitDefaultVolume.value = payload.defaultVolume
  sfxItems.value = payload.items
  sfxCatalogLoaded.value = true
}

function close(): void {
  stopSfxPreview()
  open.value = false
}

async function onFiles(files: File[]): Promise<void> {
  if (!files.length || uploading.value) return
  uploading.value = true
  try {
    const addToScene = files.length === 1
    for (const file of files) await store.uploadAsset(file, { addToScene })
    close()
  } finally {
    uploading.value = false
  }
}

function onPickShape(shapeKind: StoryflowShapeKind): void {
  store.addShape(shapeKind)
  close()
}

function onPickIcon(iconId: string): void {
  store.addIcon(iconId)
  close()
}

function onPickChart(chartKind: StoryflowChartKind): void {
  store.addChart(chartKind)
  close()
}

async function onMusicFiles(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.persistBackgroundMusicBlob(file, file.name, 'imported', file.type)
    if (store.doc.backgroundMusic) {
      focusInspector?.('music')
      close()
    }
  } finally {
    uploading.value = false
  }
}

async function onSfxUpload(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.addSoundFxFromUpload(file)
    close()
  } finally {
    uploading.value = false
  }
}

function stopSfxPreview(): void {
  if (sfxPreviewAudio) {
    sfxPreviewAudio.pause()
    sfxPreviewAudio.removeAttribute('src')
    sfxPreviewAudio = null
  }
  sfxPreviewId.value = null
}

function toggleSfxPreview(item: StoryflowSoundFxCatalogItem): void {
  if (sfxPreviewId.value === item.id) {
    stopSfxPreview()
    return
  }
  stopSfxPreview()
  sfxPreviewId.value = item.id
  const url = storyflowSoundFxPlaybackUrl(item)
  if (!url) return
  sfxPreviewAudio = new Audio(url)
  void sfxPreviewAudio.play().catch(() => {})
  sfxPreviewAudio.onended = () => {
    sfxPreviewId.value = null
    sfxPreviewAudio = null
  }
}

function addCatalogSfx(item: StoryflowSoundFxCatalogItem): void {
  const duration = item.durationSec ?? 1
  const fileUrl = storyflowSoundFxPlaybackUrl(item)
  const volume = storyflowCatalogSfxInsertVolume(item, sfxKitDefaultVolume.value)
  store.addSoundFxFromCatalog(item.id, item.name, duration, fileUrl, volume)
  close()
}

onMounted(() => {
  if (open.value && mode.value === 'soundFx') void loadSfxCatalog()
})
</script>

<template>
  <AppDialog :open="open && Boolean(mode)" :title="dialogTitle()" @cancel="close">
    <template v-if="mode === 'image'">
      <FileDropZone
        :accept="imageAccept"
        :disabled="uploading"
        :label="t('storyflow.assets.dropImages')"
        :hint="t('storyflow.assets.imageFormats')"
        multiple
        @files="onFiles"
      />
    </template>
    <template v-else-if="mode === 'video'">
      <FileDropZone
        :accept="videoAccept"
        :disabled="uploading"
        :label="t('storyflow.assets.dropVideos')"
        :hint="t('storyflow.assets.videoFormats')"
        multiple
        @files="onFiles"
      />
    </template>
    <template v-else-if="mode === 'shape'">
      <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.assets.pickShapeHint') }}</p>
      <div class="grid grid-cols-3 gap-2">
        <Button
          v-for="kind in shapeKinds"
          :key="kind"
          variant="ghost"
          class="h-auto min-h-0 flex flex-col items-center gap-1.5 py-3 text-center"
          type="button"
          @click="onPickShape(kind)"
        >
          <component :is="STORYFLOW_SHAPE_KIND_ICONS[kind]" class="size-6 shrink-0" aria-hidden="true" />
          <span class="font-medium leading-tight">{{ t(`storyflow.assets.shape.${kind}`) }}</span>
        </Button>
      </div>
    </template>
    <template v-else-if="mode === 'music'">
      <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.music.hint') }}</p>
      <FileDropZone
        :accept="musicAccept"
        :disabled="uploading"
        :label="t('storyflow.assets.dropMusic')"
        :hint="t('storyflow.assets.musicFormats')"
        @files="onMusicFiles"
      />
    </template>
    <template v-else-if="mode === 'icons'">
      <Input v-model="iconSearch" class="mb-3" :placeholder="t('storyflow.icons.search')" />
      <div class="mb-3 flex flex-wrap gap-1">
        <Button
          type="button"
          size="sm"
          :variant="iconCategory === 'all' ? 'default' : 'ghost'"
          @click="iconCategory = 'all'"
        >
          {{ t('storyflow.icons.categoryAll') }}
        </Button>
        <Button
          v-for="cat in STORYFLOW_ICON_CATEGORY_IDS"
          :key="cat"
          type="button"
          size="sm"
          :variant="iconCategory === cat ? 'default' : 'ghost'"
          @click="iconCategory = cat"
        >
          {{ t(`storyflow.icons.category.${cat}`) }}
        </Button>
      </div>
      <div class="max-h-72 overflow-y-auto" role="list">
        <div class="grid grid-cols-4 gap-2">
          <Button
            v-for="icon in filteredIcons"
            :key="icon.id"
            type="button"
            variant="ghost"
            class="h-auto min-h-0 flex flex-col items-center gap-1 py-2 text-center text-xs"
            @click="onPickIcon(icon.id)"
          >
            <svg viewBox="0 0 24 24" class="size-8 stroke-current fill-none" stroke-width="2" aria-hidden="true">
              <path v-for="(d, index) in icon.paths" :key="index" :d="d" />
            </svg>
            <span class="truncate leading-tight">{{ t(icon.labelKey) }}</span>
          </Button>
        </div>
        <p v-if="!filteredIcons.length" class="py-6 text-center text-sm text-zinc-500">{{ t('storyflow.icons.empty') }}</p>
      </div>
    </template>
    <template v-else-if="mode === 'charts'">
      <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.charts.pickHint') }}</p>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Button
          v-for="kind in chartKinds"
          :key="kind"
          type="button"
          variant="ghost"
          class="h-auto min-h-0 flex flex-col items-center gap-1 py-3"
          @click="onPickChart(kind)"
        >
          <span class="text-sm font-semibold capitalize">{{ t(`storyflow.charts.kind.${kind}`) }}</span>
        </Button>
      </div>
    </template>
    <template v-else-if="mode === 'soundFx'">
      <FileDropZone
        class="mb-4"
        :accept="sfxAccept"
        :disabled="uploading"
        :label="t('storyflow.soundFx.dropUpload')"
        :hint="t('storyflow.soundFx.uploadFormats')"
        @files="onSfxUpload"
      />
      <Input v-model="sfxSearch" class="mb-2" :placeholder="t('storyflow.soundFx.search')" />
      <div class="mb-2 flex flex-wrap gap-1">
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
      <div class="max-h-56 space-y-1 overflow-y-auto rounded border border-line p-2">
        <p v-if="sfxCatalogLoaded && !filteredSfx.length" class="py-4 text-center text-sm text-zinc-500">
          {{ t('storyflow.soundFx.catalogEmpty') }}
        </p>
        <div
          v-for="item in filteredSfx"
          :key="item.id"
          class="flex items-center gap-2 rounded px-1 py-1 hover:bg-zinc-800/50"
        >
          <Button
            type="button"
            size="sm"
            variant="ghost"
            class="min-w-0 flex-1 justify-start truncate text-left"
            @click="addCatalogSfx(item)"
          >
            {{ item.name }}
          </Button>
          <Button type="button" size="sm" variant="outline" @click="toggleSfxPreview(item)">
            {{ sfxPreviewId === item.id ? t('storyflow.soundFx.stop') : t('storyflow.soundFx.preview') }}
          </Button>
        </div>
      </div>
    </template>
    <template v-else-if="mode && isComingSoonAssetMode(mode)">
      <p class="text-sm text-zinc-400">{{ t('storyflow.assets.comingSoonBody') }}</p>
    </template>
  </AppDialog>
</template>