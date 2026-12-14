<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import type { Component } from 'vue'
import { ref } from 'vue'

withDefaults(
  defineProps<{
    label: string
    icon?: Component
    disabled?: boolean
    active?: boolean
    align?: 'left' | 'right'
  }>(),
  {
    disabled: false,
    active: false,
    align: 'right',
  },
)

const open = ref(false)
</script>

<template>
  <div
    class="relative"
    @mouseenter="open = true"
    @mouseleave="open = false"
  >
    <button
      class="flex w-full items-center gap-2 px-3 py-1.5 text-start text-xs"
      :class="
        disabled
          ? 'cursor-not-allowed text-zinc-500'
          : active
            ? 'cursor-default bg-white/[0.06] text-zinc-100'
            : 'cursor-default text-zinc-200 hover:bg-white/5'
      "
      type="button"
      role="menuitem"
      aria-haspopup="menu"
      :aria-expanded="open"
      :disabled="disabled"
      tabindex="-1"
    >
      <component :is="icon" v-if="icon" :size="14" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate">{{ label }}</span>
      <ChevronRight :size="14" class="shrink-0 text-zinc-500" aria-hidden="true" />
    </button>
    <div
      v-show="open && !disabled"
      class="absolute top-0 z-[1] min-w-[11.5rem] rounded-lg border border-white/10 bg-elevated py-1 shadow-overlay"
      :class="align === 'right' ? 'left-full -ml-0.5 pl-0.5' : 'right-full -mr-0.5 pr-0.5'"
      role="menu"
      @mouseenter="open = true"
      @mouseleave="open = false"
    >
      <slot />
    </div>
  </div>
</template>