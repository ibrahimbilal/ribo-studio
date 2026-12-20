<script setup lang="ts">
import { ContextMenuItem } from '@/components/shadcn/context-menu'
import { Tick02Icon as Tick02IconData } from '@hugeicons/core-free-icons'
import type { Component } from 'vue'
import { createHugeicon } from '@/lib/hugeiconsShim'

const Tick02Icon = createHugeicon(Tick02IconData)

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

function onSelect() {
  if (props.disabled) return
  emit('select')
}
</script>

<template>
  <ContextMenuItem
    :disabled="disabled"
    :variant="danger ? 'destructive' : 'default'"
    :class="muted && !danger ? 'text-muted-foreground' : undefined"
    @select="onSelect"
  >
    <component :is="icon" v-if="icon" class="size-3.5 shrink-0" aria-hidden="true" />
    <span class="min-w-0 flex-1 truncate">{{ label }}</span>
    <Tick02Icon v-if="selected" class="ms-auto size-3.5 shrink-0 text-primary" aria-hidden="true" />
  </ContextMenuItem>
</template>