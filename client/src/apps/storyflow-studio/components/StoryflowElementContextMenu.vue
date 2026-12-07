<script setup lang="ts">
import {
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowUp,
  Copy,
  Trash2,
} from '@lucide/vue'
import AppStudioContextMenu from '../../../components/ui/AppStudioContextMenu.vue'
import AppStudioContextMenuItem from '../../../components/ui/AppStudioContextMenuItem.vue'
import AppStudioContextMenuSeparator from '../../../components/ui/AppStudioContextMenuSeparator.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

defineProps<{
  open: boolean
  x: number
  y: number
}>()

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

function run(action: () => void): void {
  action()
  emit('close')
}
</script>

<template>
  <AppStudioContextMenu :open="open" :x="x" :y="y" @close="emit('close')">
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.alignCenterH')"
      :icon="AlignHorizontalJustifyCenter"
      @select="run(() => store.alignSelectedHorizontal())"
    />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.alignCenterV')"
      :icon="AlignVerticalJustifyCenter"
      @select="run(() => store.alignSelectedVertical())"
    />
    <AppStudioContextMenuSeparator />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.layerUp')"
      :icon="ArrowUp"
      @select="run(() => store.layerSelected('up'))"
    />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.layerDown')"
      :icon="ArrowDown"
      @select="run(() => store.layerSelected('down'))"
    />
    <AppStudioContextMenuSeparator />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.duplicate')"
      :icon="Copy"
      @select="run(() => store.duplicateSelected())"
    />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.delete')"
      :icon="Trash2"
      danger
      @select="run(() => store.deleteSelected())"
    />
  </AppStudioContextMenu>
</template>