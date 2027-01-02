<script setup lang="ts">
import { STORYFLOW_MAX_PLAYBACK_RATE, STORYFLOW_MIN_PLAYBACK_RATE } from '@shared/storyflowSoundFx'
import { computed } from 'vue'
import SliderField from '../../../components/SliderField.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()

const clip = computed(() => store.selectedSoundFxClip)

const elementOptions = computed(() => {
  const options = [{ value: '', label: t('storyflow.soundFx.linkNone') }]
  for (const scene of store.doc.scenes) {
    for (const el of scene.elements) {
      options.push({ value: el.id, label: `${scene.name} · ${el.kind}` })
    }
  }
  return options
})

const volumePercent = computed({
  get: () => (clip.value ? Math.round(clip.value.volume * 100) : 100),
  set: (value: number) => {
    if (!clip.value) return
    store.updateSoundFxClipSettings(clip.value.id, { volume: value / 100 })
  },
})

const playbackPercent = computed({
  get: () => (clip.value ? Math.round(clip.value.playbackRate * 100) : 100),
  set: (value: number) => {
    if (!clip.value) return
    store.updateSoundFxClipSettings(clip.value.id, { playbackRate: value / 100 })
  },
})

const linkedElementId = computed({
  get: () => clip.value?.linkedElementId ?? '',
  set: (value: string) => {
    if (!clip.value) return
    const patch = value
      ? { linkedElementId: value, linkedTrigger: clip.value.linkedTrigger ?? ('entrance' as const) }
      : { linkedElementId: undefined, linkedTrigger: undefined }
    store.updateSoundFxClipSettings(clip.value.id, patch)
  },
})

function patchNumber(field: 'startOffsetSec' | 'fadeInSec' | 'fadeOutSec', value: number): void {
  if (!clip.value) return
  store.updateSoundFxClipSettings(clip.value.id, { [field]: value })
}

function patchTrim(field: 'startSec' | 'endSec', value: number | null): void {
  if (!clip.value) return
  const trim = { ...clip.value.trim, [field]: value }
  store.updateSoundFxClipSettings(clip.value.id, { trim })
}
</script>

<template>
  <div v-if="clip" class="space-y-4 p-4 text-sm">
    <span class="section-label block">{{ t('storyflow.soundFx.inspectorTitle') }}</span>
    <p class="text-zinc-400">{{ clip.label }}</p>

    <SliderField v-model="volumePercent" :label="t('storyflow.soundFx.volume')" :min="0" :max="150" :step="1" suffix="%" />

    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.soundFx.startOffset') }}</span>
      <StudioNumberField
        class="w-full"
        :model-value="clip.startOffsetSec"
        :min="0"
        :step="0.05"
        @update:model-value="patchNumber('startOffsetSec', $event)"
      />
    </label>

    <div class="grid grid-cols-2 gap-3">
      <label class="block">
        <span class="section-label mb-1 block">{{ t('storyflow.voiceover.trimStart') }}</span>
        <StudioNumberField
          class="w-full"
          :model-value="clip.trim.startSec"
          :min="0"
          :step="0.05"
          @update:model-value="patchTrim('startSec', $event)"
        />
      </label>
      <label class="block">
        <span class="section-label mb-1 block">{{ t('storyflow.voiceover.trimEnd') }}</span>
        <StudioNumberField
          class="w-full"
          :model-value="clip.trim.endSec ?? 0"
          :min="clip.trim.startSec"
          :step="0.05"
          @update:model-value="patchTrim('endSec', $event)"
        />
      </label>
    </div>

    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.soundFx.fadeIn') }}</span>
      <StudioNumberField
        class="w-full"
        :model-value="clip.fadeInSec"
        :min="0"
        :step="0.05"
        @update:model-value="patchNumber('fadeInSec', $event)"
      />
    </label>
    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.soundFx.fadeOut') }}</span>
      <StudioNumberField
        class="w-full"
        :model-value="clip.fadeOutSec"
        :min="0"
        :step="0.05"
        @update:model-value="patchNumber('fadeOutSec', $event)"
      />
    </label>

    <SliderField
      v-model="playbackPercent"
      :label="t('storyflow.soundFx.playbackRate')"
      :min="Math.round(STORYFLOW_MIN_PLAYBACK_RATE * 100)"
      :max="Math.round(STORYFLOW_MAX_PLAYBACK_RATE * 100)"
      :step="1"
      suffix="%"
    />

    <label class="block">
      <span class="section-label mb-1 block">{{ t('storyflow.soundFx.linkElement') }}</span>
      <StudioSelect
        :model-value="linkedElementId"
        :options="elementOptions"
        trigger-class="field w-full"
        @update:model-value="linkedElementId = String($event)"
      />
    </label>

    <label v-if="clip.linkedElementId" class="flex items-center justify-between gap-3">
      <span>{{ t('storyflow.soundFx.linkTrigger') }}</span>
      <StudioSelect
        :model-value="clip.linkedTrigger ?? 'entrance'"
        :options="[
          { value: 'entrance', label: t('storyflow.soundFx.triggerEntrance') },
          { value: 'exit', label: t('storyflow.soundFx.triggerExit') },
        ]"
        trigger-class="field"
        @update:model-value="
          store.updateSoundFxClipSettings(clip.id, { linkedTrigger: $event as 'entrance' | 'exit' })
        "
      />
    </label>
  </div>
</template>