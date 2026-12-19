<script setup lang="ts">
import { Slider } from '@/components/shadcn/slider'

const props = withDefaults(
  defineProps<{
    modelValue: number
    ariaLabel: string
    min?: number
    max?: number
    step?: number
    disabled?: boolean
  }>(),
  {
    min: 0,
    max: 100,
    step: 1,
    disabled: false,
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

function onUpdate(value: number[] | undefined): void {
  const next = value?.[0]
  if (next === undefined || Number.isNaN(next)) return
  emit('update:modelValue', next)
}
</script>

<template>
  <Slider
    class="max-w-20"
    :model-value="[props.modelValue]"
    :min="min"
    :max="max"
    :step="step"
    :disabled="disabled"
    :aria-label="ariaLabel"
    @update:model-value="onUpdate"
  />
</template>