<script setup lang="ts">
import {
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from '@/components/shadcn/context-menu'
import type { Component } from 'vue'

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
</script>

<template>
  <ContextMenuSub>
    <ContextMenuSubTrigger :disabled="disabled" :class="active ? 'bg-accent' : undefined">
      <component :is="icon" v-if="icon" class="size-3.5 shrink-0" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate">{{ label }}</span>
    </ContextMenuSubTrigger>
    <ContextMenuSubContent
      class="cn-menu-translucent min-w-[11.5rem]"
      :class="align === 'left' ? 'origin-top-right' : undefined"
    >
      <slot />
    </ContextMenuSubContent>
  </ContextMenuSub>
</template>