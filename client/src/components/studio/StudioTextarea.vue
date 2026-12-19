<script setup lang="ts">
import { Textarea } from '@/components/shadcn/textarea'
import type { HTMLAttributes } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  ariaLabel?: string
  disabled?: boolean
  class?: HTMLAttributes['class']
}>()

const model = defineModel<string>({ required: true })
</script>

<template>
  <Textarea
    v-model="model"
    v-bind="$attrs"
    :aria-label="ariaLabel"
    :disabled="disabled"
    :class="['min-h-16 w-full min-w-0', props.class]"
  />
</template>