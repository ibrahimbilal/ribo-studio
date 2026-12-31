<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/shadcn/dropdown-menu'
import { Download, FolderOutput, MoreHorizontal, Trash2 } from '@/lib/riboIcons'
import { useI18n } from '@/i18n'

export type AppBulkActionItem = {
  label: string
  disabled?: boolean
  title?: string
}

const props = defineProps<{
  /** When false, the menu trigger is disabled (e.g. no projects in the list). */
  hasProjects: boolean
  download: AppBulkActionItem
  /** When omitted, Export all is hidden (e.g. Thumbnails). */
  exportAction?: AppBulkActionItem
  deleteAction: AppBulkActionItem
}>()

const emit = defineEmits<{
  download: []
  export: []
  delete: []
}>()

const { t } = useI18n()

function onDownload() {
  if (props.download.disabled) return
  emit('download')
}

function onExport() {
  if (!props.exportAction || props.exportAction.disabled) return
  emit('export')
}

function onDelete() {
  if (props.deleteAction.disabled) return
  emit('delete')
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="icon-action shrink-0 disabled:cursor-not-allowed"
        type="button"
        :disabled="!hasProjects"
        :aria-label="t('common.bulkActions')"
        :title="t('common.bulkActions')"
      >
        <MoreHorizontal :size="16" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" solid class="min-w-[12rem]">
      <DropdownMenuItem
        :disabled="download.disabled"
        :title="download.title"
        @select="onDownload"
      >
        <Download :size="14" />
        {{ download.label }}
      </DropdownMenuItem>
      <DropdownMenuItem
        v-if="exportAction"
        :disabled="exportAction.disabled"
        :title="exportAction.title"
        @select="onExport"
      >
        <FolderOutput :size="14" />
        {{ exportAction.label }}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        :disabled="deleteAction.disabled"
        @select="onDelete"
      >
        <Trash2 :size="14" />
        {{ deleteAction.label }}
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>