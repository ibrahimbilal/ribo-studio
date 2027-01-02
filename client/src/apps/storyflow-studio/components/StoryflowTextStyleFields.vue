<script setup lang="ts">
import {
  STORYFLOW_TEXT_SPLIT_BY,
  STORYFLOW_TEXT_STAGGER_ORDERS,
  STORYFLOW_TEXT_ANIMATION_APPLIES,
  STORYFLOW_TEXT_STROKE_WIDTH_MAX,
  defaultStoryflowTextAnimation,
  defaultStoryflowTextShadow,
  defaultStoryflowTextStroke,
} from '@shared/storyflowTextStyle'
import { computed } from 'vue'
import ColorField from '../../../components/ColorField.vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import SliderField from '../../../components/SliderField.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()

const el = computed(() => {
  const selected = store.selectedElement
  return selected?.kind === 'text' ? selected : null
})

const textAnimation = computed(() => el.value?.textAnimation ?? defaultStoryflowTextAnimation())
const textShadow = computed(() => el.value?.textShadow ?? defaultStoryflowTextShadow())
const textStroke = computed(() => el.value?.textStroke ?? defaultStoryflowTextStroke())

const splitUsesAnimation = computed(() => textAnimation.value.splitBy !== 'none')

const splitOptions = computed(() =>
  STORYFLOW_TEXT_SPLIT_BY.map((value) => ({
    value,
    label: t(`storyflow.inspector.textAnimation.split.${value}`),
  })),
)

const orderOptions = computed(() =>
  STORYFLOW_TEXT_STAGGER_ORDERS.map((value) => ({
    value,
    label: t(`storyflow.inspector.textAnimation.order.${value}`),
  })),
)

const appliesOptions = computed(() =>
  STORYFLOW_TEXT_ANIMATION_APPLIES.map((value) => ({
    value,
    label: t(`storyflow.inspector.textAnimation.applies.${value}`),
  })),
)

function patchAnimation(patch: Partial<typeof textAnimation.value>): void {
  if (!el.value) return
  store.patchTextSelected({
    textAnimation: { ...textAnimation.value, ...patch },
  })
  if (
    patch.splitBy !== undefined ||
    patch.staggerMs !== undefined ||
    patch.order !== undefined ||
    patch.appliesTo !== undefined
  ) {
    store.previewTextAnimationSettings()
  }
}

function patchShadow(patch: Partial<typeof textShadow.value>): void {
  if (!el.value) return
  store.patchTextSelected({
    textShadow: { ...textShadow.value, ...patch },
  })
}

function patchStroke(patch: Partial<typeof textStroke.value>): void {
  if (!el.value) return
  store.patchTextSelected({
    textStroke: { ...textStroke.value, ...patch },
  })
}
</script>

<template>
  <template v-if="el">
    <SettingsAccordion :title="t('storyflow.inspector.textAnimation.title')" :open="false">
      <label class="block">
        <span class="section-label mb-1 block">{{ t('storyflow.inspector.textAnimation.splitLabel') }}</span>
        <StudioSelect
          :model-value="textAnimation.splitBy"
          :options="splitOptions"
          trigger-class="field w-full"
          :aria-label="t('storyflow.inspector.textAnimation.splitLabel')"
          @update:model-value="patchAnimation({ splitBy: $event as typeof textAnimation.splitBy })"
        />
      </label>
      <template v-if="splitUsesAnimation">
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.textAnimation.staggerMs') }}</span>
          <StudioNumberField
            class="w-full"
            :model-value="textAnimation.staggerMs"
            :min="0"
            :max="300"
            :aria-label="t('storyflow.inspector.textAnimation.staggerMs')"
            @update:model-value="patchAnimation({ staggerMs: $event })"
          />
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.textAnimation.orderLabel') }}</span>
          <StudioSelect
            :model-value="textAnimation.order"
            :options="orderOptions"
            trigger-class="field w-full"
            :aria-label="t('storyflow.inspector.textAnimation.orderLabel')"
            @update:model-value="patchAnimation({ order: $event as typeof textAnimation.order })"
          />
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.textAnimation.appliesLabel') }}</span>
          <StudioSelect
            :model-value="textAnimation.appliesTo"
            :options="appliesOptions"
            trigger-class="field w-full"
            :aria-label="t('storyflow.inspector.textAnimation.appliesLabel')"
            @update:model-value="patchAnimation({ appliesTo: $event as typeof textAnimation.appliesTo })"
          />
        </label>
      </template>
    </SettingsAccordion>

    <SettingsAccordion :title="t('storyflow.inspector.textShadow.title')" :open="false">
      <label class="flex items-center justify-between gap-3">
        <span>{{ t('storyflow.inspector.textShadow.enabled') }}</span>
        <ToggleSwitch
          :model-value="textShadow.enabled"
          @update:model-value="patchShadow({ enabled: $event })"
        />
      </label>
      <template v-if="textShadow.enabled">
        <ColorField
          :model-value="textShadow.color"
          :label="t('storyflow.inspector.textShadow.color')"
          :show-swatches="false"
          @update:model-value="patchShadow({ color: $event })"
        />
        <SliderField
          :label="t('storyflow.inspector.textShadow.blur')"
          :model-value="textShadow.blur"
          :min="0"
          :max="40"
          @update:model-value="patchShadow({ blur: $event })"
        />
        <SliderField
          :label="t('storyflow.inspector.textShadow.offsetX')"
          :model-value="textShadow.offsetX"
          :min="-40"
          :max="40"
          @update:model-value="patchShadow({ offsetX: $event })"
        />
        <SliderField
          :label="t('storyflow.inspector.textShadow.offsetY')"
          :model-value="textShadow.offsetY"
          :min="-40"
          :max="40"
          @update:model-value="patchShadow({ offsetY: $event })"
        />
        <SliderField
          :label="t('storyflow.inspector.textShadow.opacity')"
          :model-value="Math.round(textShadow.opacity * 100)"
          :min="0"
          :max="100"
          @update:model-value="patchShadow({ opacity: $event / 100 })"
        />
      </template>
    </SettingsAccordion>

    <SettingsAccordion :title="t('storyflow.inspector.textStroke.title')" :open="false">
      <label class="flex items-center justify-between gap-3">
        <span>{{ t('storyflow.inspector.textStroke.enabled') }}</span>
        <ToggleSwitch
          :model-value="textStroke.enabled"
          @update:model-value="patchStroke({ enabled: $event })"
        />
      </label>
      <template v-if="textStroke.enabled">
        <ColorField
          :model-value="textStroke.color"
          :label="t('storyflow.inspector.textStroke.color')"
          :show-swatches="false"
          @update:model-value="patchStroke({ color: $event })"
        />
        <SliderField
          :label="t('storyflow.inspector.textStroke.width')"
          :model-value="textStroke.width"
          :min="0"
          :max="STORYFLOW_TEXT_STROKE_WIDTH_MAX"
          @update:model-value="patchStroke({ width: $event })"
        />
      </template>
    </SettingsAccordion>
  </template>
</template>