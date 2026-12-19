<script setup lang="ts">
import { Slider } from '@/components/shadcn/slider'
import type { HTMLAttributes } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max: number
    step?: number
    disabled?: boolean
    ariaLabel?: string
    class?: HTMLAttributes['class']
  }>(),
  {
    min: 0,
    step: 0.01,
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: number]
  'seek-start': []
  'seek-end': []
}>()

function onUpdate(value: number[] | undefined): void {
  const next = value?.[0]
  if (next === undefined || Number.isNaN(next)) return
  emit('update:modelValue', next)
}
</script>

<template>
  <Slider
    :class="props.class"
    :model-value="[props.modelValue]"
    :min="min"
    :max="max"
    :step="step"
    :disabled="disabled"
    :aria-label="ariaLabel"
    @update:model-value="onUpdate"
    @pointerdown="emit('seek-start')"
    @pointerup="emit('seek-end')"
    @pointercancel="emit('seek-end')"
  />
</template>