<script setup lang="ts">
import { STORYFLOW_FONT_FAMILIES } from '@shared/storyflowProject'
import { computed } from 'vue'
import ColorField from '../../../components/ColorField.vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import SliderField from '../../../components/SliderField.vue'
import StudioTextarea from '../../../components/studio/StudioTextarea.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import { PanelsTopLeft } from '@/lib/riboIcons'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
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

const fontFamilyOptions = computed(() =>
  STORYFLOW_FONT_FAMILIES.map((font) => ({ value: font, label: font })),
)

const shapeStroke = computed({
  get: () => (el.value?.kind === 'shape' ? el.value.stroke : '#000000'),
  set: (value: string) => store.patchShapeSelected({ stroke: value }),
})
</script>

<template>
  <div class="text-sm">
    <div class="space-y-4 p-4">
      <span class="section-label block">{{ t('storyflow.inspector.section') }}</span>

      <AppEmptyState v-if="!el" :title="t('storyflow.inspector.section')" :text="t('storyflow.inspector.none')">
        <template #icon><PanelsTopLeft :size="16" /></template>
      </AppEmptyState>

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
            <StudioNumberField
              class="w-full"
              :model-value="el.startTime"
              :min="0"
              :max="el.endTime"
              :step="0.05"
              :aria-label="t('storyflow.inspector.startTime')"
              @update:model-value="store.updateSelectedElementTiming({ startTime: $event })"
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.endTime') }}</span>
            <StudioNumberField
              class="w-full"
              :model-value="el.endTime"
              :min="el.startTime"
              :max="store.scene.durationSec"
              :step="0.05"
              :aria-label="t('storyflow.inspector.endTime')"
              @update:model-value="store.updateSelectedElementTiming({ endTime: $event })"
            />
          </label>
        </div>
      </template>
    </div>

    <template v-if="el">
      <SettingsAccordion v-if="el.kind === 'text'" :title="t('storyflow.inspector.textContent')" :open="true">
        <StudioTextarea
          class="min-h-20"
          :aria-label="t('storyflow.inspector.textContent')"
          :model-value="el.content"
          @update:model-value="store.patchTextSelected({ content: $event })"
        />
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.fontFamily') }}</span>
          <StudioSelect
            :model-value="el.fontFamily"
            :options="fontFamilyOptions"
            trigger-class="field w-full"
            :aria-label="t('storyflow.inspector.fontFamily')"
            @update:model-value="
              store.patchTextSelected({ fontFamily: $event as typeof el.fontFamily })
            "
          />
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.fontSize') }}</span>
          <StudioNumberField
            class="w-full"
            :model-value="el.fontSize"
            :aria-label="t('storyflow.inspector.fontSize')"
            @update:model-value="store.patchTextSelected({ fontSize: $event })"
          />
        </label>
        <ColorField v-model="textColor" :label="t('storyflow.inspector.color')" :show-swatches="false" />
      </SettingsAccordion>

      <SettingsAccordion v-else-if="el.kind === 'shape'" :title="t('storyflow.timeline.shapeClip')" :open="true">
        <ColorField v-model="shapeFill" :label="t('storyflow.inspector.fill')" :show-swatches="false" />
        <ColorField v-model="shapeStroke" :label="t('storyflow.inspector.stroke')" :show-swatches="false" />
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.strokeWidth') }}</span>
          <StudioNumberField
            class="w-full"
            :model-value="el.strokeWidth"
            :min="0"
            :aria-label="t('storyflow.inspector.strokeWidth')"
            @update:model-value="store.patchShapeSelected({ strokeWidth: $event })"
          />
        </label>
      </SettingsAccordion>

      <StoryflowAnimationFields />
    </template>
  </div>
</template>