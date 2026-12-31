<script setup lang="ts">
import { Image as ImageIcon, MonitorPlay, SlidersHorizontal } from '@/lib/riboIcons'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppMobileTabs from '../../components/studio/AppMobileTabs.vue'
import StudioAppLayout from '../../components/studio/StudioAppLayout.vue'
import type { Component } from 'vue'
import AppStudioExportBar from '../../components/studio/AppStudioExportBar.vue'
import ImageMediaLibrary from './components/ImageMediaLibrary.vue'
import ImageMotionExportAction from './components/ImageMotionExportAction.vue'
import ImageMotionPreview from './components/ImageMotionPreview.vue'
import ImageMotionSettings from './components/ImageMotionSettings.vue'
import ImageMotionTimeline from './components/ImageMotionTimeline.vue'
import { useImageMotionPlayback } from './composables/useImageMotionPlayback'
import { useI18n } from '../../i18n'
import { formatClock } from '../../lib/format'
import { useImageMotionStore } from './stores/imageMotion'

type ImageMotionInspectorTab = 'motion' | 'output' | 'sound'

const store = useImageMotionStore()
const { t } = useI18n()
const playback = useImageMotionPlayback()
const tab = ref<'source' | 'preview' | 'settings'>('preview')
const inspector = defineModel<ImageMotionInspectorTab>({ required: true })

defineProps<{
  inspectorTabs: Array<{ id: ImageMotionInspectorTab; label: string; icon: Component }>
}>()
const tabs = computed(() => [
  { id: 'source' as const, label: t('imageMotion.tabs.images'), icon: ImageIcon },
  { id: 'preview' as const, label: t('imageMotion.tabs.preview'), icon: MonitorPlay },
  { id: 'settings' as const, label: t('imageMotion.tabs.settings'), icon: SlidersHorizontal },
])

const exportStatus = computed(() => {
  if (store.exporting) {
    const queue =
      store.activeExportCount > 1
        ? t('imageMotion.export.queueSuffix', { n: store.activeExportCount })
        : ''
    return `${store.exportState.message}${queue}`
  }
  if (store.exportState.phase === 'error') return store.exportState.error ?? t('imageMotion.export.failed')
  if (store.exportState.phase === 'done') {
    const warning = store.exportState.warning ? `. ${store.exportState.warning}` : '.'
    return t('imageMotion.export.readyTapDownload', { warning })
  }
  if (store.exportBlocker) return store.exportBlocker
  return t('imageMotion.export.statusImages', { n: store.segments.length, duration: formatClock(store.duration) })
})

function onKeyDown(event: KeyboardEvent) {
  if (event.code !== 'Space') return
  const target = event.target
  if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return
  event.preventDefault()
  playback.toggle()
}

onMounted(() => {
  void store.init()
  window.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <div class="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
    <StudioAppLayout
      mode="grid"
      desktop-from="xl"
      grid-row-wrapper-class="flex min-h-0 min-w-0 flex-1 overflow-hidden"
      :left-class="tab === 'source' ? 'flex border-white/5 xl:border-e' : 'hidden'"
      :center-class="tab === 'preview' ? 'flex' : 'hidden xl:flex'"
      :right-class="tab === 'settings' ? 'flex' : 'hidden'"
    >
      <template #mobile-tabs>
        <AppMobileTabs v-model="tab" :items="tabs" hide-from="xl" />
      </template>

      <template #left>
        <ImageMediaLibrary class="h-full w-full" />
      </template>

      <div class="studio-stage flex min-h-0 min-w-0 flex-1 basis-0 overflow-hidden">
        <ImageMotionPreview class="h-full w-full" />
      </div>
      <AppStudioExportBar :status="exportStatus" :error="store.exportState.phase === 'error'">
        <ImageMotionExportAction />
      </AppStudioExportBar>

      <template #timeline>
        <ImageMotionTimeline />
      </template>

      <template #right>
        <ImageMotionSettings v-model="inspector" :inspector-tabs="inspectorTabs" class="min-h-0 flex-1" />
      </template>
    </StudioAppLayout>

    <div v-if="!store.hydrated" class="scrim">
      {{ t('imageMotion.restoringProject') }}
    </div>
  </div>
</template>
