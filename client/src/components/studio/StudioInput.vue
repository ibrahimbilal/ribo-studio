<script setup lang="ts">
import { Input } from '@/components/shadcn/input'
import type { HTMLAttributes } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  type?: string
  ariaLabel?: string
  disabled?: boolean
  min?: number | string
  max?: number | string
  step?: number | string
  class?: HTMLAttributes['class']
}>()

const model = defineModel<string | number>({ required: true })
</script>

<template>
  <Input
    v-model="model"
    v-bind="$attrs"
    :type="type ?? 'text'"
    :aria-label="ariaLabel"
    :disabled="disabled"
    :min="min"
    :max="max"
    :step="step"
    :class="['min-w-[12rem]', props.class]"
  />
</template>