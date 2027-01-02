<script setup lang="ts">
import { ref } from 'vue'
import FileDropZone from '../../../../components/FileDropZone.vue'
import { useI18n } from '../../../../i18n'
import { STORYFLOW_VIDEO_UPLOAD_ACCEPT } from '../../lib/storyflowAssetUploadAccept'
import { useStoryflowStore } from '../../stores/storyflow'

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()
const uploading = ref(false)

async function onFiles(files: File[]): Promise<void> {
  if (!files.length || uploading.value) return
  uploading.value = true
  try {
    const addToScene = files.length === 1
    for (const file of files) await store.uploadAsset(file, { addToScene })
    emit('close')
  } finally {
    uploading.value = false
  }
}
</script>

<template>
  <FileDropZone
    :accept="STORYFLOW_VIDEO_UPLOAD_ACCEPT"
    :disabled="uploading"
    :label="t('storyflow.assets.dropVideos')"
    :hint="t('storyflow.assets.videoFormats')"
    multiple
    @files="onFiles"
  />
</template>