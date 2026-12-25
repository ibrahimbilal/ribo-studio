<script setup lang="ts">
import AppStudioContextMenu from '../../../components/studio/AppStudioContextMenu.vue'
import AppStudioContextMenuItem from '../../../components/studio/AppStudioContextMenuItem.vue'
import { Copy, Trash2 } from '@/lib/riboIcons'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const props = defineProps<{
  open: boolean
  x: number
  y: number
  clipId: string | null
}>()

const emit = defineEmits<{ close: [] }>()
const store = useStoryflowStore()
const { t } = useI18n()

function duplicate(): void {
  if (!props.clipId) return
  store.duplicateSoundFxClip(props.clipId)
  emit('close')
}

function remove(): void {
  if (!props.clipId) return
  void store.deleteSoundFxClip(props.clipId)
  emit('close')
}
</script>

<template>
  <AppStudioContextMenu :open="open" :x="x" :y="y" @close="emit('close')">
    <AppStudioContextMenuItem :label="t('storyflow.inspector.duplicate')" :icon="Copy" @select="duplicate" />
    <AppStudioContextMenuItem :label="t('storyflow.inspector.delete')" :icon="Trash2" destructive @select="remove" />
  </AppStudioContextMenu>
</template>