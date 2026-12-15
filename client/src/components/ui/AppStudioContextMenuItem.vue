<script setup lang="ts">
import { Check } from '@lucide/vue'
import type { Component } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    icon?: Component
    disabled?: boolean
    muted?: boolean
    selected?: boolean
    danger?: boolean
  }>(),
  {
    disabled: false,
    muted: false,
    selected: false,
    danger: false,
  },
)

const emit = defineEmits<{
  select: []
}>()

function onClick() {
  if (props.disabled) return
  emit('select')
}
</script>

<template>
  <button
    class="flex w-full items-center gap-2 px-3 py-1.5 text-start text-xs hover:bg-white/5"
    :class="
      disabled
        ? 'cursor-not-allowed text-zinc-500'
        : danger
          ? 'cursor-pointer text-red-300'
          : selected
            ? 'cursor-pointer bg-white/[0.06] text-zinc-100'
            : muted
              ? 'cursor-pointer text-zinc-300'
              : 'cursor-pointer text-zinc-200'
    "
    type="button"
    role="menuitem"
    :aria-checked="selected ? true : undefined"
    :disabled="disabled"
    @click="onClick"
  >
    <component :is="icon" v-if="icon" :size="14" class="shrink-0" aria-hidden="true" />
    <span class="min-w-0 flex-1 truncate">{{ label }}</span>
    <Check
      v-if="selected"
      :size="14"
      class="shrink-0 text-brand"
      stroke-width="2.5"
      aria-hidden="true"
    />
  </button>
</template>