<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { ImagePlus, Trash2 } from '@/lib/riboIcons'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import { ref } from 'vue'
import { useCardReorder } from '../../../composables/useCardReorder'
import FileDropZone from '../../../components/FileDropZone.vue'
import StudioInput from '../../../components/studio/StudioInput.vue'
import AppAlertDialog from '../../../components/studio/AppAlertDialog.vue'
import { useI18n } from '../../../i18n'
import { formatClock } from '../../../lib/format'
import { useImageMotionStore } from '../stores/imageMotion'

const store = useImageMotionStore()
const { t } = useI18n()
const listEl = ref<HTMLElement | null>(null)
const deleteAllOpen = ref(false)
const { instant, itemStyle, isPlaceholder, onReorderPointerDown } = useCardReorder({
  list: listEl,
  onReorder: (from, to) => store.reorder(from, to),
})

function onFiles(files: File[]) {
  if (files.length) void store.addFiles(files)
}

function aspect(width: number, height: number): string {
  if (!width || !height) return ''
  return `${(width / height).toFixed(2)}:1`
}

function closeDeleteAll() {
  deleteAllOpen.value = false
}

async function confirmDeleteAll() {
  deleteAllOpen.value = false
  await store.deleteAllSegments()
}
</script>

<template>
  <aside class="flex h-full min-h-0 flex-col">
    <div class="space-y-3 border-b border-line p-4">
      <label class="block">
        <span class="section-label mb-1 block">{{ t('imageMotion.library.project') }}</span>
        <StudioInput v-model="store.name" class="w-full min-w-0 font-semibold" maxlength="80" />
      </label>
      <FileDropZone
        compact
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        :label="t('imageMotion.library.dropImages')"
        formats="JPG, PNG, WebP"
        @files="onFiles"
      />
    </div>

    <div class="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
      <h3 class="section-label">{{ t('imageMotion.library.images') }}</h3>
      <Button
        variant="destructive"
        class="px-2 !bg-transparent"
        size="lg"
        type="button"
        :disabled="store.segments.length === 0"
        @click="deleteAllOpen = true"
      >
        <Trash2 :size="14" />
        {{ t('common.deleteAll') }}
      </Button>
    </div>

    <div
      ref="listEl"
      class="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3"
      :class="{ 'card-reorder-instant': instant }"
    >
      <AppEmptyState
        v-if="store.segments.length === 0"
        class="px-2 py-6"
        :title="t('imageMotion.library.emptyImagesTitle')"
        :text="t('imageMotion.library.emptyImagesDescription')"
      >
        <template #icon><ImagePlus :size="16" /></template>
      </AppEmptyState>
      <article
        v-for="(segment, index) in store.segments"
        :key="segment.id"
        data-reorder-item
        class="card-reorder-item rounded-lg border bg-inset p-2 touch-none select-none"
        :class="[
          store.segments.length > 1 ? 'cursor-grab' : 'cursor-pointer',
          store.selectedSegmentId === segment.id ? 'border-brand' : 'border-line',
          isPlaceholder(index) ? 'card-reorder-placeholder' : '',
        ]"
        :style="itemStyle(index)"
        @click="store.selectSegment(segment.id)"
        @pointerdown="store.segments.length > 1 ? onReorderPointerDown($event, index) : undefined"
      >
        <div class="flex gap-2">
          <div class="relative h-16 w-11 shrink-0 overflow-hidden rounded bg-zinc-900">
            <img v-if="store.objectUrlFor(segment.id)" :src="store.objectUrlFor(segment.id)!" alt="" class="h-full w-full object-cover" />
            <span v-else class="flex h-full items-center justify-center text-[10px] text-zinc-600">{{ index + 1 }}</span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="mb-1 flex items-center gap-2 text-xs text-zinc-500">
              <span class="font-semibold text-brand">{{ index + 1 }}</span>
              <span>{{ segment.serverId ? t('imageMotion.library.ready') : t('imageMotion.library.uploading') }}</span>
              <span class="ms-auto tabular-nums">{{ formatClock(segment.motion.duration) }}</span>
            </div>
            <p class="truncate text-sm font-semibold text-zinc-100" :title="segment.fileName">{{ segment.fileName }}</p>
            <p class="mt-0.5 text-xs text-zinc-500">
              {{ segment.width }}×{{ segment.height }}
              <span v-if="aspect(segment.width, segment.height)"> · {{ aspect(segment.width, segment.height) }}</span>
            </p>
          </div>
        </div>
        <label class="mt-2 flex items-center gap-2 text-xs text-zinc-400" @click.stop>
          {{ t('imageMotion.library.duration') }}
          <StudioNumberField
            class="w-28"
            input-class="tabular-nums"
            :model-value="segment.motion.duration"
            :min="0.3"
            :step="0.5"
            :aria-label="t('imageMotion.library.duration')"
            @update:model-value="store.setSegmentDuration(segment.id, $event)"
          />
          <span>{{ t('imageMotion.library.seconds') }}</span>
        </label>
        <div class="mt-2 flex justify-end">
          <Button variant="ghost" size="icon" class="icon-action icon-action--danger" type="button" :aria-label="t('common.remove')" :title="t('common.remove')" @click.stop="store.removeSegment(segment.id)">
            <Trash2 :size="16" />
          </Button>
        </div>
      </article>
    </div>

    <AppAlertDialog
      :open="deleteAllOpen"
      :title="t('imageMotion.library.deleteAllTitle')"
      :cancel-label="t('common.cancel')"
      :confirm-label="t('common.deleteAll')"
      destructive
      @cancel="closeDeleteAll"
      @confirm="confirmDeleteAll"
    >
      <p class="text-sm text-muted-foreground">{{ t('imageMotion.library.deleteAllBody') }}</p>
    </AppAlertDialog>
  </aside>
</template>
