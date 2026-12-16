<script setup lang="ts">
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
const position = ref({ left: props.x, top: props.y })

const registration: AppStudioContextMenuRegistration = {
  id: Symbol('AppStudioContextMenu'),
  getRootEl: () => menuRef.value,
  close: () => emit('close'),
}

const style = computed(() => ({
  left: `${position.value.left}px`,
  top: `${position.value.top}px`,
}))

function clampPosition() {
  const el = menuRef.value
  if (!el) {
    position.value = { left: props.x, top: props.y }
    return
  }
  const pad = 8
  const rect = el.getBoundingClientRect()
  const maxX = Math.max(pad, window.innerWidth - rect.width - pad)
  const maxY = Math.max(pad, window.innerHeight - rect.height - pad)
  position.value = {
    left: Math.min(Math.max(pad, props.x), maxX),
    top: Math.min(Math.max(pad, props.y), maxY),
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) {
      unregisterAppStudioContextMenu(registration)
      return
    }
    position.value = { left: props.x, top: props.y }
    await nextTick()
    clampPosition()
    registerAppStudioContextMenu(registration)
  },
  { flush: 'post' },
)

watch(
  () => [props.x, props.y] as const,
  async () => {
    if (!props.open) return
    position.value = { left: props.x, top: props.y }
    await nextTick()
    clampPosition()
  },
)

onUnmounted(() => {
  unregisterAppStudioContextMenu(registration)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      ref="menuRef"
      class="fixed z-[60] min-w-[12.5rem] rounded-xl border border-white/10 bg-elevated py-1 shadow-overlay"
      role="menu"
      data-app-studio-context-menu
      :style="style"
      @contextmenu.prevent
      @pointerdown.stop
    >
      <slot />
    </div>
  </Teleport>
</template>