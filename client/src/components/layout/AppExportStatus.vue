<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { CircleCheck, CircleX, FileOutput, X } from '@/lib/riboIcons'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '../../i18n'
import { useActiveExportStatus } from '../../composables/useActiveExportStatus'
import AppExportStatusPanel from '../studio/AppExportStatusPanel.vue'

const { t } = useI18n()
const route = useRoute()
const { visible, rows, progress, tone } = useActiveExportStatus()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

const statusIcon = computed(() => {
  if (tone.value === 'error') return CircleX
  if (tone.value === 'done') return CircleCheck
  return FileOutput
})

const statusIconClass = computed(() => {
  if (tone.value === 'error') return 'text-red-300'
  if (tone.value === 'done') return 'text-emerald-300'
  return 'text-zinc-300'
})

function togglePanel(): void {
  open.value = !open.value
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!open.value || !root.value) return
  const target = event.target
  if (target instanceof Node && root.value.contains(target)) return
  open.value = false
}

watch(
  () => route.path,
  () => {
    open.value = false
  },
)

watch(visible, (show) => {
  if (!show) open.value = false
})

onMounted(() => document.addEventListener('pointerdown', onDocumentPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocumentPointerDown))
</script>

<template>
  <div v-if="visible" ref="root" class="relative">
    <Button
      variant="ghost"
      size="icon-lg"
      type="button"
      :aria-label="t('common.exportStatus.title')"
      :aria-expanded="open"
      @click="togglePanel"
    >
      <component :is="statusIcon" :size="18" :class="statusIconClass" aria-hidden="true" />
    </Button>

    <div
      v-if="open"
      class="notif-panel-enter absolute end-0 top-[calc(100%+0.35rem)] z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg border border-line bg-elevated shadow-xl"
      role="dialog"
      :aria-label="t('common.exportStatus.title')"
    >
      <div class="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
        <h2 class="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400">
          {{ t('common.exportStatus.title') }}
        </h2>
        <Button
          variant="ghost"
          size="icon-sm"
          class="text-zinc-500 hover:text-zinc-300"
          type="button"
          :title="t('common.close')"
          :aria-label="t('common.close')"
          @click="open = false"
        >
          <X :size="16" />
        </Button>
      </div>
      <AppExportStatusPanel :rows="rows" :progress="progress" :tone="tone" />
    </div>
  </div>
</template>