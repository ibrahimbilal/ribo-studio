<script setup lang="ts">
import { Trash2 } from '@lucide/vue'
import { computed, ref } from 'vue'
import {
  MAX_SCENE_DURATION_SEC,
  MIN_SCENE_DURATION_SEC,
  SCENE_DURATION_STEP_SEC,
  sceneBackgroundColor,
} from '@shared/storyflowProject'
import { STORYFLOW_TRANSITION_KINDS } from '@shared/storyflowTransition'
import ColorField from '../../../components/ColorField.vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()
const backgroundUploading = ref(false)

const imageAccept = 'image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg'

const sceneBackground = computed({
  get: () => sceneBackgroundColor(store.scene),
  set: (value: string) => store.setActiveSceneBackgroundColor(value),
})

async function onBackgroundFiles(files: File[]): Promise<void> {
  if (!files.length || backgroundUploading.value) return
  backgroundUploading.value = true
  try {
    for (const file of files) await store.uploadBackgroundAsset(file)
  } finally {
    backgroundUploading.value = false
  }
}
</script>

<template>
  <div class="space-y-4 p-4 text-sm">
    <section class="space-y-3">
      <span class="section-label block">{{ t('storyflow.scenes.background') }}</span>
      <ColorField
        v-model="sceneBackground"
        :label="t('storyflow.scenes.backgroundColor')"
        :show-swatches="false"
      />
      <div class="space-y-2">
        <span class="block text-xs text-zinc-500">{{ t('storyflow.scenes.backgroundImage') }}</span>
        <ul v-if="store.projectBackgroundAssets.length" class="grid grid-cols-3 gap-2">
          <li v-for="asset in store.projectBackgroundAssets" :key="asset.id">
            <button
              class="flex w-full overflow-hidden rounded-md border transition-colors"
              :class="
                store.scene.backgroundAssetId === asset.id
                  ? 'border-amber-500/80 ring-1 ring-amber-500/40'
                  : 'border-zinc-700 hover:border-zinc-500'
              "
              type="button"
              :title="asset.name"
              @click="store.setActiveSceneBackgroundAsset(asset.id)"
            >
              <img
                v-if="store.assetUrls[asset.id]"
                :src="store.assetUrls[asset.id]"
                :alt="asset.name"
                class="aspect-video w-full bg-zinc-950 object-cover"
              />
            </button>
          </li>
        </ul>
        <FileDropZone
          compact
          multiple
          :accept="imageAccept"
          :label="t('storyflow.scenes.backgroundUpload')"
          :hint="t('storyflow.assets.backgroundFormats')"
          :disabled="backgroundUploading"
          :busy-label="t('storyflow.assets.uploading')"
          @files="onBackgroundFiles"
        />
        <button
          v-if="store.scene.backgroundAssetId"
          type="button"
          class="btn btn-danger w-full cursor-pointer"
          @click="store.clearActiveSceneBackground()"
        >
          <Trash2 :size="14" class="inline" aria-hidden="true" />
          {{ t('storyflow.scenes.backgroundClear') }}
        </button>
      </div>
    </section>

    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.scenes.duration') }}</span>
      <input
        class="field w-full"
        type="number"
        :min="MIN_SCENE_DURATION_SEC"
        :max="MAX_SCENE_DURATION_SEC"
        :step="SCENE_DURATION_STEP_SEC"
        :value="store.scene.durationSec"
        @input="store.setActiveSceneDuration(Number(($event.target as HTMLInputElement).value))"
      />
    </label>
    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.scenes.transition') }}</span>
      <select
        class="field w-full"
        :value="store.scene.transition ?? 'cut'"
        @change="
          store.patchSceneTransition(store.doc.activeSceneId, {
            transition: ($event.target as HTMLSelectElement).value as (typeof STORYFLOW_TRANSITION_KINDS)[number],
          })
        "
      >
        <option v-for="kind in STORYFLOW_TRANSITION_KINDS" :key="kind" :value="kind">
          {{ t(`storyflow.scenes.transition_${kind}`) }}
        </option>
      </select>
    </label>
    <label v-if="store.scene.transition && store.scene.transition !== 'cut'" class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.scenes.transitionDuration') }}</span>
      <input
        class="field w-full"
        type="number"
        min="0.1"
        max="3"
        step="0.1"
        :value="store.scene.transitionDurationSec ?? 0.5"
        @input="
          store.patchSceneTransition(store.doc.activeSceneId, {
            transitionDurationSec: Number(($event.target as HTMLInputElement).value),
          })
        "
      />
    </label>
  </div>
</template>