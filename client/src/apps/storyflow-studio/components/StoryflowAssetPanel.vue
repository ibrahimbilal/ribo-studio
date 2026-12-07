<script setup lang="ts">
import { STORYFLOW_SHAPE_KINDS, type StoryflowShapeKind } from '@shared/storyflowProject'
import { Shapes, Type } from '@lucide/vue'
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

const shapeKinds = STORYFLOW_SHAPE_KINDS

function onAddShape(event: Event): void {
  const select = event.target as HTMLSelectElement
  const value = select.value as StoryflowShapeKind
  if (!value) return
  store.addShape(value)
  select.value = ''
}
</script>

<template>
  <div class="space-y-3 border-b border-zinc-800 p-4">
    <span class="section-label block">{{ t('storyflow.assets.section') }}</span>
    <FileDropZone
      accept="image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg"
      :disabled="uploading"
      :label="t('storyflow.assets.drop')"
      :hint="t('storyflow.assets.formats')"
      multiple
      @files="onFiles"
    />
    <div class="flex flex-col gap-2">
      <button class="btn btn-ghost w-full cursor-pointer justify-start text-xs" type="button" @click="store.addText()">
        <Type class="mr-1.5 inline size-3.5" />
        {{ t('storyflow.assets.addText') }}
      </button>
      <label class="block">
        <span class="mb-1 flex items-center gap-1.5 text-xs text-zinc-400">
          <Shapes class="size-3.5" />
          {{ t('storyflow.assets.addShape') }}
        </span>
        <select class="field w-full text-xs" @change="onAddShape">
          <option value="" selected disabled>{{ t('storyflow.assets.chooseShape') }}</option>
          <option v-for="kind in shapeKinds" :key="kind" :value="kind">
            {{ t(`storyflow.assets.shape.${kind}`) }}
          </option>
        </select>
      </label>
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