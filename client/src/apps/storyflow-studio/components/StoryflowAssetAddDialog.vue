<script setup lang="ts">
import { STORYFLOW_SHAPE_KINDS, type StoryflowShapeKind } from '@shared/storyflowProject'
import { STORYFLOW_IMPORT_AUDIO_EXTENSIONS } from '@shared/storyflowVoiceover'
import { inject, ref, watch } from 'vue'
import AppDialog from '../../../components/ui/AppDialog.vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import { useI18n } from '../../../i18n'
import { isComingSoonAssetMode, type StoryflowAssetAddMode } from '../lib/storyflowAssetTypes'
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

const imageAccept = 'image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg'
const videoAccept = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v'
const musicAccept = 'audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm'

const dialogTitle = () => {
  const value = mode.value
  if (!value) return ''
  if (value === 'video') return t('storyflow.assets.addVideoTitle')
  if (value === 'shape') return t('storyflow.assets.addShapeTitle')
  if (value === 'music') return t('storyflow.assets.addMusicTitle')
  if (value === 'background') return t('storyflow.assets.addBackgroundTitle')
  if (isComingSoonAssetMode(value)) return t('storyflow.assets.comingSoonTitle')
  return t('storyflow.assets.addImageTitle')
}

watch(open, (isOpen) => {
  if (!isOpen) uploading.value = false
})

function close(): void {
  open.value = false
}

async function onFiles(files: File[]): Promise<void> {
  if (!files.length || uploading.value) return
  uploading.value = true
  try {
    for (const file of files) await store.uploadAsset(file)
    close()
  } finally {
    uploading.value = false
  }
}

function onPickShape(shapeKind: StoryflowShapeKind): void {
  store.addShape(shapeKind)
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
    <template v-else-if="mode === 'background'">
      <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.assets.backgroundHint') }}</p>
      <FileDropZone
        :accept="imageAccept"
        :disabled="uploading"
        :label="t('storyflow.assets.dropBackgrounds')"
        :hint="t('storyflow.assets.backgroundFormats')"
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
        <button
          v-for="kind in shapeKinds"
          :key="kind"
          class="btn btn-ghost flex cursor-pointer flex-col items-center gap-1.5 py-3 text-center"
          type="button"
          @click="onPickShape(kind)"
        >
          <component :is="STORYFLOW_SHAPE_KIND_ICONS[kind]" class="size-6 shrink-0" aria-hidden="true" />
          <span class="font-medium leading-tight">{{ t(`storyflow.assets.shape.${kind}`) }}</span>
        </button>
      </div>
    </template>
    <template v-else-if="mode === 'music'">
      <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.music.hint') }}</p>
      <FileDropZone
        :accept="musicAccept"
        :disabled="uploading"
        :label="t('storyflow.assets.dropMusic')"
        :hint="t('storyflow.assets.musicFormats')"
        :formats="STORYFLOW_IMPORT_AUDIO_EXTENSIONS.join(', ')"
        @files="onMusicFiles"
      />
    </template>
    <template v-else-if="mode && isComingSoonAssetMode(mode)">
      <p class="text-sm text-zinc-400">{{ t('storyflow.assets.comingSoonBody') }}</p>
    </template>
  </AppDialog>
</template>