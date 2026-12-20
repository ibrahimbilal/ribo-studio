<script setup lang="ts">
import { Trash2 } from '@/lib/riboIcons'
import { computed, ref } from 'vue'
import {
  MAX_SCENE_DURATION_SEC,
  MIN_SCENE_DURATION_SEC,
  SCENE_DURATION_STEP_SEC,
  sceneBackgroundColor,
} from '@shared/storyflowProject'
import { STORYFLOW_TRANSITION_KINDS } from '@shared/storyflowTransition'
import { Button } from '@/components/shadcn/button'
import ColorField from '../../../components/ColorField.vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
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

const sceneTransitionOptions = computed(() =>
  STORYFLOW_TRANSITION_KINDS.map((kind) => ({
    value: kind,
    label: t(`storyflow.scenes.transition_${kind}`),
  })),
)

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
            <Button
              variant="ghost"
              class="h-auto min-h-0 w-full overflow-hidden rounded-md border p-0 transition-colors"
              :class="
                store.scene.backgroundAssetId === asset.id
                  ? 'border-brand ring-1 ring-brand/40'
                  : 'border-line hover:border-line-strong'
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
            </Button>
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
        <Button
          v-if="store.scene.backgroundAssetId"
          type="button"
          variant="destructive"
          class="w-full px-2 !bg-transparent"
          @click="store.clearActiveSceneBackground()"
        >
          <Trash2 :size="14" class="inline" aria-hidden="true" />
          {{ t('storyflow.scenes.backgroundClear') }}
        </Button>
      </div>
    </section>

    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.scenes.duration') }}</span>
      <StudioNumberField
        class="w-full"
        :model-value="store.scene.durationSec"
        :min="MIN_SCENE_DURATION_SEC"
        :max="MAX_SCENE_DURATION_SEC"
        :step="SCENE_DURATION_STEP_SEC"
        :aria-label="t('storyflow.scenes.duration')"
        @update:model-value="store.setActiveSceneDuration($event)"
      />
    </label>
    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.scenes.transition') }}</span>
      <StudioSelect
        :model-value="store.scene.transition ?? 'cut'"
        :options="sceneTransitionOptions"
        trigger-class="field w-full"
        :aria-label="t('storyflow.scenes.transition')"
        @update:model-value="
          store.patchSceneTransition(store.doc.activeSceneId, {
            transition: $event as (typeof STORYFLOW_TRANSITION_KINDS)[number],
          })
        "
      />
    </label>
    <label v-if="store.scene.transition && store.scene.transition !== 'cut'" class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.scenes.transitionDuration') }}</span>
      <StudioNumberField
        class="w-full"
        :model-value="store.scene.transitionDurationSec ?? 0.5"
        :min="0.1"
        :max="3"
        :step="0.1"
        :aria-label="t('storyflow.scenes.transitionDuration')"
        @update:model-value="
          store.patchSceneTransition(store.doc.activeSceneId, {
            transitionDurationSec: $event,
          })
        "
      />
    </label>
  </div>
</template>