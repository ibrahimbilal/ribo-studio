<script setup lang="ts">
import { computed } from 'vue'
import { STORYFLOW_FONT_FAMILIES } from '@shared/storyflowProject'
import SliderField from '../../../components/SliderField.vue'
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
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
    <span class="section-label mb-3 block">{{ t('storyflow.inspector.section') }}</span>
    <p v-if="!el" class="text-sm text-zinc-500">{{ t('storyflow.inspector.none') }}</p>
    <template v-else>
      <div class="mb-4">
        <SliderField
          v-model="opacityPercent"
          :label="t('storyflow.inspector.opacity')"
          :min="0"
          :max="100"
          :step="1"
          suffix="%"
        />
      </div>
      <div class="mb-4 grid grid-cols-2 gap-3">
        <label class="block">
          <span class="mb-1 block text-xs text-zinc-500">{{ t('storyflow.inspector.startTime') }}</span>
          <input
            class="field w-full text-sm"
            type="number"
            min="0"
            :max="el.endTime"
            step="0.05"
            :value="el.startTime"
            @input="store.updateSelectedElementTiming({ startTime: Number(($event.target as HTMLInputElement).value) })"
          />
        </label>
        <label class="block">
          <span class="mb-1 block text-xs text-zinc-500">{{ t('storyflow.inspector.endTime') }}</span>
          <input
            class="field w-full text-sm"
            type="number"
            :min="el.startTime"
            :max="store.scene.durationSec"
            step="0.05"
            :value="el.endTime"
            @input="store.updateSelectedElementTiming({ endTime: Number(($event.target as HTMLInputElement).value) })"
          />
        </label>
      </div>
      <template v-if="el.kind === 'text'">
        <label class="block">
          <span class="mb-1 block text-xs text-zinc-500">{{ t('storyflow.inspector.textContent') }}</span>
          <textarea
            class="field w-full min-h-20 text-sm"
            :value="el.content"
            @input="store.patchTextSelected({ content: ($event.target as HTMLTextAreaElement).value })"
          />
        </label>
        <label class="mt-3 block">
          <span class="mb-1 block text-xs text-zinc-500">{{ t('storyflow.inspector.fontFamily') }}</span>
          <select
            class="field w-full"
            :value="el.fontFamily"
            @change="store.patchTextSelected({ fontFamily: ($event.target as HTMLSelectElement).value as typeof el.fontFamily })"
          >
            <option v-for="font in STORYFLOW_FONT_FAMILIES" :key="font" :value="font">{{ font }}</option>
          </select>
        </label>
        <label class="mt-3 block">
          <span class="mb-1 block text-xs text-zinc-500">{{ t('storyflow.inspector.fontSize') }}</span>
          <input
            class="field w-full"
            type="number"
            :value="el.fontSize"
            @input="store.patchTextSelected({ fontSize: Number(($event.target as HTMLInputElement).value) })"
          />
        </label>
        <label class="mt-3 block">
          <span class="mb-1 block text-xs text-zinc-500">{{ t('storyflow.inspector.color') }}</span>
          <input
            class="field w-full"
            type="color"
            :value="el.color"
            @input="store.patchTextSelected({ color: ($event.target as HTMLInputElement).value })"
          />
        </label>
      </template>
      <template v-else-if="el.kind === 'shape'">
        <div class="grid grid-cols-3 gap-3">
          <label class="block min-w-0">
            <span class="mb-1 block text-xs text-zinc-500">{{ t('storyflow.inspector.fill') }}</span>
            <input
              class="field w-full"
              type="color"
              :value="el.fill"
              @input="store.patchShapeSelected({ fill: ($event.target as HTMLInputElement).value })"
            />
          </label>
          <label class="block min-w-0">
            <span class="mb-1 block text-xs text-zinc-500">{{ t('storyflow.inspector.stroke') }}</span>
            <input
              class="field w-full"
              type="color"
              :value="el.stroke"
              @input="store.patchShapeSelected({ stroke: ($event.target as HTMLInputElement).value })"
            />
          </label>
          <label class="block min-w-0">
            <span class="mb-1 block text-xs text-zinc-500">{{ t('storyflow.inspector.strokeWidth') }}</span>
            <input
              class="field w-full"
              type="number"
              min="0"
              :value="el.strokeWidth"
              @input="store.patchShapeSelected({ strokeWidth: Number(($event.target as HTMLInputElement).value) })"
            />
          </label>
        </div>
      </template>
      <StoryflowAnimationFields />
    </template>
  </div>
</template>