<script setup lang="ts">
import ColorHexControl from './ColorHexControl.vue'
import ColorSwatches from './ColorSwatches.vue'

withDefaults(
  defineProps<{ label: string; modelValue: string; showSwatches?: boolean }>(),
  { showSwatches: true },
)
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <div class="space-y-2 py-1">
    <label class="flex items-center justify-between gap-3">
      <span class="text-xs text-zinc-400">{{ label }}</span>
      <ColorHexControl
        :model-value="modelValue"
        :picker-aria-label="`${label} custom color`"
        :hex-aria-label="`${label} hex`"
        @update:model-value="emit('update:modelValue', $event)"
      />
    </label>
    <ColorSwatches v-if="showSwatches" :model-value="modelValue" @pick="emit('update:modelValue', $event)" />
  </div>
</template>