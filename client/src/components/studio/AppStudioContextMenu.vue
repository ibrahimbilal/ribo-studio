<script setup lang="ts">
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/shadcn/context-menu'
import { computed, nextTick, onUnmounted, watch } from 'vue'
import {
  registerAppStudioContextMenu,
  unregisterAppStudioContextMenu,
  type AppStudioContextMenuRegistration,
} from './appStudioContextMenuRegistry'

const props = defineProps<{
  open: boolean
  x: number
  y: number
}>()

const emit = defineEmits<{
  close: []
}>()

const registration: AppStudioContextMenuRegistration = {
  id: Symbol('AppStudioContextMenu'),
  close: () => emit('close'),
}

const anchorStyle = computed(() => ({
  left: `${props.x}px`,
  top: `${props.y}px`,
}))

function onOpenChange(open: boolean) {
  if (!open) emit('close')
}

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) {
      unregisterAppStudioContextMenu(registration)
      return
    }
    await nextTick()
    registerAppStudioContextMenu(registration)
  },
  { flush: 'post' },
)

onUnmounted(() => {
  unregisterAppStudioContextMenu(registration)
})
</script>

<template>
  <ContextMenu :open="open" @update:open="onOpenChange">
    <ContextMenuTrigger as-child>
      <span
        class="pointer-events-none fixed z-50 size-px opacity-0"
        :style="anchorStyle"
        aria-hidden="true"
      />
    </ContextMenuTrigger>
    <ContextMenuContent
      data-app-studio-context-menu
      class="cn-menu-translucent z-[60] min-w-[12.5rem]"
      :collision-padding="8"
    >
      <slot />
    </ContextMenuContent>
  </ContextMenu>
</template>