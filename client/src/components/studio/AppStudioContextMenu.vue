<script setup lang="ts">
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/shadcn/context-menu'
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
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

const menuRef = ref<HTMLElement | null>(null)

function setMenuRoot(el: unknown) {
  if (el instanceof HTMLElement) menuRef.value = el
  else if (el && typeof el === 'object' && '$el' in el) {
    const root = (el as { $el?: unknown }).$el
    menuRef.value = root instanceof HTMLElement ? root : null
  } else {
    menuRef.value = null
  }
}

const registration: AppStudioContextMenuRegistration = {
  id: Symbol('AppStudioContextMenu'),
  getRootEl: () => menuRef.value,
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
      :ref="setMenuRoot"
      data-app-studio-context-menu
      class="cn-menu-translucent z-[60] min-w-[12.5rem]"
      :collision-padding="8"
      @pointerdown.stop
    >
      <slot />
    </ContextMenuContent>
  </ContextMenu>
</template>