<script setup lang="ts">
import { inject, ref } from 'vue'
import FileDropZone from '../../../../components/FileDropZone.vue'
import { useI18n } from '../../../../i18n'
import { STORYFLOW_AUDIO_UPLOAD_ACCEPT } from '../../lib/storyflowAssetUploadAccept'
import { useStoryflowStore } from '../../stores/storyflow'

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()
const focusInspector = inject<(tab: 'music') => void>('storyflowFocusInspector')
const uploading = ref(false)

async function onMusicFiles(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.persistBackgroundMusicBlob(file, file.name, 'imported', file.type)
    if (store.doc.backgroundMusic) {
      focusInspector?.('music')
      emit('close')
    }
  } finally {
    uploading.value = false
  }
}
</script>

<template>
  <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.music.hint') }}</p>
  <FileDropZone
    :accept="STORYFLOW_AUDIO_UPLOAD_ACCEPT"
    :disabled="uploading"
    :label="t('storyflow.assets.dropMusic')"
    :hint="t('storyflow.assets.musicFormats')"
    @files="onMusicFiles"
  />
</template>