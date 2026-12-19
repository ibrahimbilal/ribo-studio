<script setup lang="ts">
import {
  NumberField,
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from '@/components/shadcn/number-field'
import type { HTMLAttributes } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  ariaLabel?: string
  class?: HTMLAttributes['class']
  inputClass?: HTMLAttributes['class']
}>()

const model = defineModel<number>({ required: true })
</script>

<template>
  <NumberField
    v-model="model"
    v-bind="$attrs"
    :min="props.min"
    :max="props.max"
    :step="props.step"
    :disabled="props.disabled"
    :class="[props.class ?? 'w-fit']"
  >
    <NumberFieldContent>
      <NumberFieldDecrement />
      <NumberFieldInput :aria-label="ariaLabel" :class="['min-w-[4.5rem] text-center', inputClass]" />
      <NumberFieldIncrement />
    </NumberFieldContent>
  </NumberField>
</template>