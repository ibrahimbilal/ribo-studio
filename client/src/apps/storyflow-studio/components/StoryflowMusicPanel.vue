<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { Trash2 } from '@/lib/riboIcons'
import SliderField from '../../../components/SliderField.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import { computed } from 'vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()

const music = computed(() => store.doc.backgroundMusic!)
const asset = computed(() => store.audioAssetForId(music.value.assetId))
</script>

<template>
  <section class="space-y-4 p-4 text-sm">
    <p class="font-medium text-zinc-200">{{ asset?.name ?? music.label }}</p>
    <SliderField
      :label="t('storyflow.music.volume')"
      :model-value="music.volume"
      :min="0"
      :max="2"
      :step="0.05"
      @update:model-value="store.updateBackgroundMusicSettings({ volume: $event })"
    />
    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.music.start') }}</span>
      <StudioNumberField
        class="w-full"
        :model-value="music.startSec"
        :min="0"
        :step="0.1"
        :aria-label="t('storyflow.music.start')"
        @update:model-value="store.updateBackgroundMusicSettings({ startSec: $event })"
      />
    </label>
    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.music.fadeIn') }}</span>
      <StudioNumberField
        class="w-full"
        :model-value="music.fadeInSec"
        :min="0"
        :max="30"
        :step="0.1"
        :aria-label="t('storyflow.music.fadeIn')"
        @update:model-value="store.updateBackgroundMusicSettings({ fadeInSec: $event })"
      />
    </label>
    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.music.fadeOut') }}</span>
      <StudioNumberField
        class="w-full"
        :model-value="music.fadeOutSec"
        :min="0"
        :max="30"
        :step="0.1"
        :aria-label="t('storyflow.music.fadeOut')"
        @update:model-value="store.updateBackgroundMusicSettings({ fadeOutSec: $event })"
      />
    </label>
    <Button type="button" variant="destructive" class="mt-2 w-full px-2 !bg-transparent" @click="store.clearBackgroundMusic()">
      <Trash2 :size="14" aria-hidden="true" />
      {{ t('storyflow.music.remove') }}
    </Button>
  </section>
</template>