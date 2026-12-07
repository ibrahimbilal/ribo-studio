<script setup lang="ts">
import { Square, Type } from '@lucide/vue'
import { ref } from 'vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()
const uploading = ref(false)

async function onFiles(files: File[]): Promise<void> {
  if (!files.length) return
  uploading.value = true
  try {
    for (const file of files) await store.uploadAsset(file)
  } finally {
    uploading.value = false
  }
}
</script>

<template>
  <div class="space-y-3 border-b border-zinc-800 p-4">
    <span class="section-label block">{{ t('storyflow.assets.section') }}</span>
    <FileDropZone
      accept="image/png,image/svg+xml,.png,.svg"
      :disabled="uploading"
      :label="t('storyflow.assets.drop')"
      :hint="t('storyflow.assets.formats')"
      multiple
      @files="onFiles"
    />
    <div class="flex flex-wrap gap-2">
      <button class="btn btn-ghost cursor-pointer text-xs" type="button" @click="store.addText()">
        <Type class="mr-1 inline size-3.5" />
        {{ t('storyflow.assets.addText') }}
      </button>
      <button class="btn btn-ghost cursor-pointer text-xs" type="button" @click="store.addShape('rect')">
        <Square class="mr-1 inline size-3.5" />
        {{ t('storyflow.assets.addRect') }}
      </button>
      <button class="btn btn-ghost cursor-pointer text-xs" type="button" @click="store.addShape('ellipse')">
        <Square class="mr-1 inline size-3.5 rounded-full" />
        {{ t('storyflow.assets.addEllipse') }}
      </button>
    </div>
    <ul v-if="store.projectAssets.length" class="grid grid-cols-2 gap-2">
      <li v-for="asset in store.projectAssets" :key="asset.id">
        <button
          class="flex w-full flex-col overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/50 text-left hover:border-zinc-600"
          type="button"
          @click="store.addImageFromAsset(asset)"
        >
          <img
            v-if="store.assetUrls[asset.id]"
            :src="store.assetUrls[asset.id]"
            :alt="asset.name"
            class="aspect-video w-full bg-white object-contain"
          />
          <span class="truncate px-2 py-1 text-xs text-zinc-400">{{ asset.name }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>