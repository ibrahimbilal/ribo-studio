<script setup lang="ts">
import { STORYFLOW_FONT_FAMILIES } from '@shared/storyflowProject'
import { computed } from 'vue'
import ColorField from '../../../components/ColorField.vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import SliderField from '../../../components/SliderField.vue'
import AppEmptyState from '../../../components/ui/AppEmptyState.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowAnimationFields from './StoryflowAnimationFields.vue'

const store = useStoryflowStore()
const { t } = useI18n()
const el = computed(() => store.selectedElement)

const opacityPercent = computed({
  get: () => (el.value ? Math.round(el.value.opacity * 100) : 100),
  set: (value: number) => store.patchSelectedElement({ opacity: value / 100 }),
})

const textColor = computed({
  get: () => (el.value?.kind === 'text' ? el.value.color : '#ffffff'),
  set: (value: string) => store.patchTextSelected({ color: value }),
})

const shapeFill = computed({
  get: () => (el.value?.kind === 'shape' ? el.value.fill : '#ffffff'),
  set: (value: string) => store.patchShapeSelected({ fill: value }),
})

const shapeStroke = computed({
  get: () => (el.value?.kind === 'shape' ? el.value.stroke : '#000000'),
  set: (value: string) => store.patchShapeSelected({ stroke: value }),
})
</script>

<template>
  <div class="text-sm">
    <div class="space-y-4 p-4">
      <span class="section-label block">{{ t('storyflow.inspector.section') }}</span>

      <AppEmptyState v-if="!el" :title="t('storyflow.inspector.section')" :text="t('storyflow.inspector.none')" />

      <template v-else>
        <SliderField
          v-model="opacityPercent"
          :label="t('storyflow.inspector.opacity')"
          :min="0"
          :max="100"
          :step="1"
          suffix="%"
        />

        <div class="grid grid-cols-2 gap-3">
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.startTime') }}</span>
            <input
              class="field w-full"
              type="number"
              min="0"
              :max="el.endTime"
              step="0.05"
              :value="el.startTime"
              @input="store.updateSelectedElementTiming({ startTime: Number(($event.target as HTMLInputElement).value) })"
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.endTime') }}</span>
            <input
              class="field w-full"
              type="number"
              :min="el.startTime"
              :max="store.scene.durationSec"
              step="0.05"
              :value="el.endTime"
              @input="store.updateSelectedElementTiming({ endTime: Number(($event.target as HTMLInputElement).value) })"
            />
          </label>
        </div>
      </template>
    </div>

    <template v-if="el">
      <SettingsAccordion v-if="el.kind === 'text'" :title="t('storyflow.inspector.textContent')" :open="true">
        <textarea
          class="field w-full min-h-20"
          :aria-label="t('storyflow.inspector.textContent')"
          :value="el.content"
          @input="store.patchTextSelected({ content: ($event.target as HTMLTextAreaElement).value })"
        />
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.fontFamily') }}</span>
          <select
            class="field w-full"
            :value="el.fontFamily"
            @change="store.patchTextSelected({ fontFamily: ($event.target as HTMLSelectElement).value as typeof el.fontFamily })"
          >
            <option v-for="font in STORYFLOW_FONT_FAMILIES" :key="font" :value="font">{{ font }}</option>
          </select>
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.fontSize') }}</span>
          <input
            class="field w-full"
            type="number"
            :value="el.fontSize"
            @input="store.patchTextSelected({ fontSize: Number(($event.target as HTMLInputElement).value) })"
          />
        </label>
        <ColorField v-model="textColor" :label="t('storyflow.inspector.color')" :show-swatches="false" />
      </SettingsAccordion>

      <SettingsAccordion v-else-if="el.kind === 'shape'" :title="t('storyflow.timeline.shapeClip')" :open="true">
        <ColorField v-model="shapeFill" :label="t('storyflow.inspector.fill')" :show-swatches="false" />
        <ColorField v-model="shapeStroke" :label="t('storyflow.inspector.stroke')" :show-swatches="false" />
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.strokeWidth') }}</span>
          <input
            class="field w-full"
            type="number"
            min="0"
            :value="el.strokeWidth"
            @input="store.patchShapeSelected({ strokeWidth: Number(($event.target as HTMLInputElement).value) })"
          />
        </label>
      </SettingsAccordion>

      <StoryflowAnimationFields />
    </template>
  </div>
</template>