<script setup lang="ts">
import { Switch } from '@/components/shadcn/switch'

defineProps<{
  disabled?: boolean
  ariaLabel?: string
}>()

const model = defineModel<boolean>({ required: true })
</script>

<template>
  <Switch v-model:checked="model" :disabled="disabled" :aria-label="ariaLabel" />
</template>