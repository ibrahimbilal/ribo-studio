<script setup lang="ts">
import { Copy, Pencil, Target, Trash2 } from '@lucide/vue'
import AppStudioContextMenu from '../../../components/ui/AppStudioContextMenu.vue'
import AppStudioContextMenuItem from '../../../components/ui/AppStudioContextMenuItem.vue'
import AppStudioContextMenuSeparator from '../../../components/ui/AppStudioContextMenuSeparator.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const props = defineProps<{
  open: boolean
  x: number
  y: number
  sceneId: string | null
}>()

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

const scene = () => (props.sceneId ? store.doc.scenes.find((s) => s.id === props.sceneId) : null)

function renameScene(): void {
  const current = scene()
  if (!current || !props.sceneId) return
  const next = window.prompt(t('storyflow.scenes.renamePrompt'), current.name)
  if (next === null) return
  const trimmed = next.trim()
  if (!trimmed) return
  store.renameScene(props.sceneId, trimmed)
  emit('close')
}

function duplicateScene(): void {
  if (!props.sceneId) return
  store.duplicateSceneById(props.sceneId)
  emit('close')
}

function deleteScene(): void {
  const current = scene()
  if (!current || !props.sceneId) return
  if (store.doc.scenes.length <= 1) return
  if (!window.confirm(t('storyflow.scenes.deleteConfirm', { name: current.name }))) return
  store.deleteSceneById(props.sceneId)
  emit('close')
}

function seekToScene(): void {
  if (!props.sceneId) return
  const segment = store.sceneSegments.find((item) => item.sceneId === props.sceneId)
  if (!segment) return
  store.playback.seek(segment.startSec)
  emit('close')
}
</script>

<template>
  <AppStudioContextMenu :open="open && Boolean(sceneId)" :x="x" :y="y" @close="emit('close')">
    <AppStudioContextMenuItem
      :label="t('storyflow.timeline.contextMenu.seekToClip')"
      :icon="Target"
      @select="seekToScene"
    />
    <AppStudioContextMenuSeparator />
    <AppStudioContextMenuItem :label="t('storyflow.scenes.rename')" :icon="Pencil" @select="renameScene" />
    <AppStudioContextMenuItem :label="t('storyflow.scenes.duplicate')" :icon="Copy" @select="duplicateScene" />
    <AppStudioContextMenuSeparator />
    <AppStudioContextMenuItem
      :label="t('storyflow.scenes.delete')"
      :icon="Trash2"
      danger
      :disabled="!sceneId || store.doc.scenes.length <= 1"
      @select="deleteScene"
    />
  </AppStudioContextMenu>
</template>