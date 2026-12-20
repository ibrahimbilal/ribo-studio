<script setup lang="ts">
import { Badge, type BadgeVariants } from '@/components/shadcn/badge'
import { Button } from '@/components/shadcn/button'
import { Download, Image, Info, Trash2 } from '@/lib/riboIcons'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { computed, ref } from 'vue'
import { useI18n } from '../../../i18n'
import { formatBytes } from '../../../lib/format'
import { audioFormatLabel } from '../../../lib/media'
import AppCheckbox from '../../../components/studio/AppCheckbox.vue'
import AppAlertDialog from '../../../components/studio/AppAlertDialog.vue'
import AppDialog from '../../../components/studio/AppDialog.vue'
import StudioInput from '../../../components/studio/StudioInput.vue'
import { bulkRenameNames } from '../../frame-screensaver/lib/bulkProjectNames'
import { selectAllProjectIds } from '../../../lib/multiSelect'
import ThumbnailProjectContextMenu from './ThumbnailProjectContextMenu.vue'
import { useThumbnailStore } from '../stores/thumbnail'

const store = useThumbnailStore()
const { t } = useI18n()
const deleteTargetIds = ref<string[]>([])
const deleteAllOpen = ref(false)
const downloadingAll = ref(false)
const infoTip = ref<{ id: string; x: number; y: number; above: boolean } | null>(null)
const cardSelectedIds = ref<string[]>([])
const contextMenu = ref<{ projectId: string; x: number; y: number } | null>(null)
const renameTargetIds = ref<string[]>([])
const renameValue = ref('')

const actionTargetIds = computed(() => {
  if (cardSelectedIds.value.length > 0) return [...cardSelectedIds.value]
  const id = contextMenu.value?.projectId
  return id ? [id] : []
})
const pasteTargetIds = computed(() => actionTargetIds.value)
const contextCanDeselectProject = computed(() => {
  const id = contextMenu.value?.projectId
  return Boolean(id && cardSelectedIds.value.includes(id))
})
const contextShowSelectAll = computed(() => store.projects.length > 1 && cardSelectedIds.value.length > 0)
const contextAllItemsSelected = computed(
  () =>
    store.projects.length > 0 &&
    cardSelectedIds.value.length === store.projects.length,
)

const deleteDialogSingle = computed(() =>
  deleteTargetIds.value.length === 1
    ? (store.projects.find((item) => item.id === deleteTargetIds.value[0]) ?? null)
    : null,
)
const downloadableCount = computed(
  () => store.projects.filter((item) => !item.downloadedUnchanged).length,
)
const infoProject = computed(() => store.projects.find((item) => item.id === infoTip.value?.id) ?? null)

type UploadState = 'uploading' | 'processing' | 'ready' | 'error'

function statusBadgeVariant(state: UploadState): BadgeVariants['variant'] {
  if (state === 'error') return 'destructive'
  return 'default'
}

function statusBadgeClass(state: UploadState): string | undefined {
  switch (state) {
    case 'uploading':
    case 'processing':
      return 'border-transparent bg-brand/15 text-brand'
    case 'error':
      return undefined
    default:
      return 'border-[var(--color-toast-success-border)] bg-[var(--color-toast-success)] text-[var(--color-toast-success-ink)]'
  }
}

function statusLabel(state: UploadState): string {
  switch (state) {
    case 'uploading':
      return t('thumbnail.status.uploading')
    case 'processing':
      return t('thumbnail.status.processing')
    case 'error':
      return t('thumbnail.status.error')
    default:
      return t('thumbnail.status.ready')
  }
}

function uploadIconClass(state: UploadState): string {
  if (state === 'uploading' || state === 'processing') return 'text-brand'
  if (state === 'error') return 'text-[var(--color-danger)]'
  return '!text-[var(--color-toast-success-ink)]'
}

function uploadStatusLabel(project: (typeof store.projects)[number]): string {
  if (project.upload.state === 'uploading') return t('thumbnail.projects.uploadUploading')
  if (project.upload.state === 'processing') return t('thumbnail.projects.uploadReading')
  if (project.upload.state === 'error') return t('thumbnail.projects.uploadFailed')
  return t('thumbnail.projects.uploadDone')
}

function uploadMeta(project: (typeof store.projects)[number]): string {
  const parts: string[] = []
  if (project.upload.fileName) parts.push(audioFormatLabel(project.upload.fileName))
  if (project.upload.fileSize != null && project.upload.fileSize > 0) parts.push(formatBytes(project.upload.fileSize))
  if (project.upload.width > 0 && project.upload.height > 0) parts.push(`${project.upload.width}×${project.upload.height}`)
  return parts.join(' · ')
}

function formatUpdated(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function showUploadInfo(event: MouseEvent | FocusEvent, id: string) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const above = rect.bottom + 132 > window.innerHeight
  infoTip.value = {
    id,
    x: Math.max(8, Math.min(rect.left, window.innerWidth - 232)),
    y: above ? rect.top - 8 : rect.bottom + 8,
    above,
  }
}

function hideUploadInfo() {
  infoTip.value = null
}

function onCardCheckboxChange(id: string, checked: boolean) {
  cardSelectedIds.value = checked
    ? [...new Set([...cardSelectedIds.value, id])]
    : cardSelectedIds.value.filter((item) => item !== id)
}

function onProjectContextMenu(event: MouseEvent, projectId: string) {
  event.preventDefault()
  hideUploadInfo()
  if (!cardSelectedIds.value.includes(projectId)) {
    cardSelectedIds.value = [projectId]
  }
  contextMenu.value = { projectId, x: event.clientX, y: event.clientY }
}

function closeContextMenu() {
  contextMenu.value = null
}

async function contextCopySettings() {
  const id = contextMenu.value?.projectId
  if (!id) return
  await store.copyProjectSettings(id)
}

async function contextPasteSettings() {
  if (pasteTargetIds.value.length === 0) return
  await store.pasteProjectSettings(pasteTargetIds.value)
}

function openRenameDialog(ids: string[]) {
  if (!ids.length) return
  renameTargetIds.value = [...ids]
  if (ids.length === 1) {
    const project = store.projects.find((item) => item.id === ids[0])
    renameValue.value = project?.name ?? ''
  } else {
    renameValue.value = ''
  }
}

function closeRename() {
  renameTargetIds.value = []
}

async function confirmRename() {
  const ids = renameTargetIds.value
  if (!ids.length) return
  const names = bulkRenameNames(renameValue.value, ids.length)
  if (!names.length) return
  for (let index = 0; index < ids.length; index += 1) {
    await store.renameProject(ids[index]!, names[index]!)
  }
  renameTargetIds.value = []
}

function contextRename() {
  openRenameDialog(actionTargetIds.value)
}

async function contextDuplicate() {
  for (const id of actionTargetIds.value) {
    await store.duplicateProject(id)
  }
  cardSelectedIds.value = []
}

async function contextDownload() {
  for (const id of actionTargetIds.value) {
    await store.downloadProject(id)
  }
}

function contextDelete() {
  openDeleteDialog(actionTargetIds.value)
}

function contextDeselectProject() {
  const id = contextMenu.value?.projectId
  if (!id) return
  cardSelectedIds.value = cardSelectedIds.value.filter((item) => item !== id)
}

function contextSelectAll() {
  cardSelectedIds.value = selectAllProjectIds(store.projects.map((item) => item.id))
}

function contextDeselectAll() {
  cardSelectedIds.value = []
}

function openDeleteDialog(ids: string[]) {
  deleteTargetIds.value = [...ids]
}

function closeDelete() {
  deleteTargetIds.value = []
}

async function confirmDelete() {
  const ids = deleteTargetIds.value
  if (!ids.length) return
  deleteTargetIds.value = []
  for (const id of ids) await store.deleteProject(id)
  cardSelectedIds.value = cardSelectedIds.value.filter((id) => !ids.includes(id))
}

function closeDeleteAll() {
  deleteAllOpen.value = false
}

async function confirmDeleteAll() {
  deleteAllOpen.value = false
  await store.deleteAllProjects()
  cardSelectedIds.value = []
}

async function downloadAll() {
  if (downloadingAll.value || store.exporting) return
  downloadingAll.value = true
  try {
    await store.downloadAllProjects()
  } finally {
    downloadingAll.value = false
  }
}
</script>

<template>
  <section class="flex min-h-0 flex-1 flex-col">
    <div class="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
      <h3 class="section-label">{{ t('thumbnail.projects.section') }}</h3>
      <Button
        variant="destructive"
        size="lg"
        class="px-2 !bg-transparent"
        type="button"
        :disabled="store.projects.length === 0"
        @click="deleteAllOpen = true"
      >
        <Trash2 :size="14" />
        {{ t('common.deleteAll') }}
      </Button>
    </div>

    <div class="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
      <AppEmptyState
        v-if="store.projects.length === 0"
        class="px-2 py-6"
        :title="t('thumbnail.projects.emptyTitle')"
        :text="t('thumbnail.projects.emptyDescription')"
      >
        <template #icon><Image :size="16" /></template>
      </AppEmptyState>

      <article
        v-for="project in store.projects"
        :key="project.id"
        class="relative cursor-pointer rounded-lg border bg-inset p-2 transition-opacity"
        :class="[
          project.id === store.projectId ? 'border-brand' : 'border-line',
          project.downloadedUnchanged ? 'opacity-50' : 'opacity-100',
          cardSelectedIds.includes(project.id) ? 'ring-1 ring-inset ring-brand/40' : '',
        ]"
        :data-project-id="project.id"
        :aria-current="project.id === store.projectId ? 'true' : undefined"
        @click="store.openProject(project.id)"
        @contextmenu="onProjectContextMenu($event, project.id)"
      >
        <div class="absolute start-2 top-2 z-10" @click.stop>
          <AppCheckbox
            :checked="cardSelectedIds.includes(project.id)"
            :aria-label="t('thumbnail.projects.selectAria', { name: project.name })"
            @change="(checked) => onCardCheckboxChange(project.id, checked)"
          />
        </div>
        <div class="flex gap-2">
          <div class="h-14 w-24 shrink-0 overflow-hidden rounded bg-zinc-900">
            <img v-if="project.previewUrl" :src="project.previewUrl" alt="" class="h-full w-full object-cover" />
            <span v-else class="flex h-full items-center justify-center text-[10px] text-zinc-600">{{ t('thumbnail.projects.noImage') }}</span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-start gap-2">
              <p class="min-w-0 flex-1 truncate text-sm font-semibold text-ink" :title="project.name">{{ project.name }}</p>
              <Badge :variant="statusBadgeVariant(project.upload.state)">
                {{ statusLabel(project.upload.state) }}
              </Badge>
            </div>
            <p class="mt-0.5 truncate text-xs text-subtle">{{ project.exportLabel }}</p>
            <p class="mt-0.5 text-xs text-faint">{{ formatUpdated(project.updatedAt) }}</p>
          </div>
        </div>

        <div class="mt-2 flex items-center" @click.stop>
          <Button
            variant="ghost"
            size="icon"
            :class="uploadIconClass(project.upload.state)"
            type="button"
            :aria-label="t('thumbnail.projects.ariaUploadDetails')"
            @mouseenter="showUploadInfo($event, project.id)"
            @mouseleave="hideUploadInfo"
            @focus="showUploadInfo($event, project.id)"
            @blur="hideUploadInfo"
          >
            <Info :size="16" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            type="button"
            :aria-label="t('thumbnail.projects.ariaDownload')"
            :title="t('common.download')"
            @click="store.downloadProject(project.id)"
          >
            <Download :size="16" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            class="ms-auto icon-action--danger"
            type="button"
            :aria-label="t('thumbnail.projects.ariaDelete')"
            :title="t('common.delete')"
            @click="openDeleteDialog([project.id])"
          >
            <Trash2 :size="16" />
          </Button>
        </div>
      </article>
    </div>

    <div class="shrink-0 border-t border-line p-3">
      <Button
        variant="ghost"
        size="lg"
        class="w-full disabled:cursor-not-allowed"
        type="button"
        :disabled="downloadableCount === 0 || downloadingAll || store.exporting"
        @click="downloadAll"
      >
        <Download :size="16" />
        {{ t('thumbnail.projects.downloadAll') }}
      </Button>
    </div>

    <ThumbnailProjectContextMenu
      :open="contextMenu !== null"
      :x="contextMenu?.x ?? 0"
      :y="contextMenu?.y ?? 0"
      :selection-count="actionTargetIds.length"
      :can-paste="store.hasCopiedProjectSettings && pasteTargetIds.length > 0"
      :can-deselect-project="contextCanDeselectProject"
      :show-select-all="contextShowSelectAll"
      :all-items-selected="contextAllItemsSelected"
      @close="closeContextMenu"
      @copy-settings="contextCopySettings"
      @paste-settings="contextPasteSettings"
      @duplicate="contextDuplicate"
      @rename="contextRename"
      @download="contextDownload"
      @delete="contextDelete"
      @deselect-project="contextDeselectProject"
      @select-all="contextSelectAll"
      @deselect-all="contextDeselectAll"
    />

    <Teleport to="body">
      <div
        v-if="infoTip && infoProject"
        class="pointer-events-none fixed z-50 w-56 rounded-md border border-line bg-elevated p-2 text-xs text-subtle shadow-[var(--shadow-overlay)]"
        :style="{
          left: `${infoTip.x}px`,
          top: `${infoTip.y}px`,
          transform: infoTip.above ? 'translateY(-100%)' : undefined,
        }"
      >
        <p class="font-semibold" :class="uploadIconClass(infoProject.upload.state)">{{ uploadStatusLabel(infoProject) }}</p>
        <p v-if="infoProject.upload.fileName" class="mt-1 truncate text-ink">{{ infoProject.upload.fileName }}</p>
        <p v-if="uploadMeta(infoProject)" class="mt-1 text-faint">{{ uploadMeta(infoProject) }}</p>
        <p v-if="infoProject.upload.error" class="mt-1 text-[var(--color-danger)]">{{ infoProject.upload.error }}</p>
      </div>
    </Teleport>

    <AppDialog
      :open="renameTargetIds.length > 0"
      :title="renameTargetIds.length > 1 ? t('thumbnail.projects.renameTitleMany') : t('thumbnail.projects.renameTitle')"
      @cancel="closeRename"
    >
      <label class="block">
        <span class="section-label mb-1 block">{{ t('thumbnail.projects.name') }}</span>
        <StudioInput v-model="renameValue" class="w-full min-w-0" maxlength="80" @keydown.enter.prevent="confirmRename" />
      </label>
      <p v-if="renameTargetIds.length > 1" class="mt-2 text-xs text-zinc-400">
        {{ t('thumbnail.projects.renameBulkHint', { example: bulkRenameNames(renameValue || 'Name', 2)[1] ?? 'Name (2)' }) }}
      </p>
      <template #actions>
        <Button variant="ghost" type="button" @click="closeRename">{{ t('common.cancel') }}</Button>
        <Button type="button" @click="confirmRename">{{ t('common.save') }}</Button>
      </template>
    </AppDialog>

    <AppAlertDialog
      :open="deleteTargetIds.length > 0"
      :title="deleteTargetIds.length > 1 ? t('thumbnail.projects.deleteTitleMany') : t('thumbnail.projects.deleteTitle')"
      :cancel-label="t('common.cancel')"
      :confirm-label="t('common.delete')"
      destructive
      @cancel="closeDelete"
      @confirm="confirmDelete"
    >
      <p class="text-sm text-muted-foreground">
        <template v-if="deleteDialogSingle">
          {{ t('thumbnail.projects.deleteBody', { name: deleteDialogSingle.name }) }}
        </template>
        <template v-else>
          {{ t('thumbnail.projects.deleteBodyMany', { n: deleteTargetIds.length }) }}
        </template>
      </p>
    </AppAlertDialog>

    <AppAlertDialog
      :open="deleteAllOpen"
      :title="t('thumbnail.projects.deleteAllTitle')"
      :cancel-label="t('common.cancel')"
      :confirm-label="t('common.deleteAll')"
      destructive
      @cancel="closeDeleteAll"
      @confirm="confirmDeleteAll"
    >
      <p class="text-sm text-muted-foreground">{{ t('thumbnail.projects.deleteAllBody') }}</p>
    </AppAlertDialog>
  </section>
</template>