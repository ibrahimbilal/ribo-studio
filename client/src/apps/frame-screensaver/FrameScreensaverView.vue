<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { FileOutput, Image as ImageIcon, ImagePlay, Layers, MonitorPlay, Paintbrush, SlidersHorizontal, Volume2 } from '@/lib/riboIcons'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppMobileTabs from '../../components/studio/AppMobileTabs.vue'
import StudioInput from '../../components/studio/StudioInput.vue'
import AppSettingsTabs from '../../components/studio/AppSettingsTabs.vue'
import AppStudioExportBar from '../../components/studio/AppStudioExportBar.vue'
import CreateThumbnailAction from '../../components/CreateThumbnailAction.vue'
import { createThumbnailFromScreensaver } from './lib/createThumbnail'
import { sendScreensaverImageToImageMotion } from './lib/sendToImageMotion'
import ScreensaverExportBar from './components/ScreensaverExportBar.vue'
import ScreensaverExportDetails from './components/ScreensaverExportDetails.vue'
import EditorCanvas from './components/EditorCanvas.vue'
import ScreensaverMediaPanel from './components/ScreensaverMediaPanel.vue'
import ScreensaverPreviewAudio from './components/ScreensaverPreviewAudio.vue'
import ScreensaverProjectList from './components/ScreensaverProjectList.vue'
import ScreensaverDiagnostics from './components/ScreensaverDiagnostics.vue'
import ScreensaverSettingsPanel from './components/ScreensaverSettingsPanel.vue'
import { installPreviewBenchHook } from './lib/benchPreview'
import { screensaverDiagnosticsEnabled } from './lib/previewMetrics'
import { useScreensaverStore } from './stores/screensaver'
import { useI18n } from '../../i18n'
import { S } from './lib/screensaverI18n'

const store = useScreensaverStore()
const { t } = useI18n()
const customMinutes = ref(60)
const tab = ref<'source' | 'preview' | 'settings'>('preview')
const tabs = computed(() => [
  { id: 'source' as const, label: t(S('tabs.source')), icon: ImageIcon },
  { id: 'preview' as const, label: t(S('tabs.preview')), icon: MonitorPlay },
  { id: 'settings' as const, label: t(S('tabs.settings')), icon: SlidersHorizontal },
])
const inspectorTabs = computed(() => [
  { id: 'content' as const, label: t(S('settings.inspector.content')), icon: Layers },
  { id: 'output' as const, label: t(S('settings.inspector.output')), icon: FileOutput },
  { id: 'sound' as const, label: t(S('settings.inspector.sound')), icon: Volume2 },
  { id: 'style' as const, label: t(S('settings.inspector.style')), icon: Paintbrush },
])
const settingsInspector = computed({
  get: () => store.settingsInspector,
  set: (value) => {
    store.settingsInspector = value
  },
})
const canThumbnail = computed(() => (store.mediaKind === 'image' && Boolean(store.objectUrl)) || Boolean(store.thumbnail?.startsWith('data:')))
const canSendToImageMotion = computed(() => store.mediaKind === 'image' && Boolean(store.objectUrl))

function onKey(event: KeyboardEvent) {
  const target = event.target
  if (target instanceof HTMLElement) {
    const tag = target.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return
  }
  const meta = event.ctrlKey || event.metaKey
  if (!meta || event.key.toLowerCase() !== 'z') return
  event.preventDefault()
  if (event.shiftKey) store.redo()
  else store.undo()
}

const showDiagnostics = screensaverDiagnosticsEnabled()

watch(
  () => store.shellTabRequest,
  () => {
    const next = store.consumeShellTabRequest()
    if (next) tab.value = next
  },
)

onMounted(() => {
  void store.init()
  installPreviewBenchHook()
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="relative flex h-full min-h-0 overflow-hidden">
    <div class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:flex-row">
    <AppMobileTabs v-model="tab" :items="tabs" />

    <aside
      class="studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden lg:h-full lg:w-[320px] lg:max-w-[320px] lg:flex-none border-white/5 xl:border-e"
      :class="tab === 'source' ? 'max-h-none flex-1' : 'hidden lg:flex'"
    >
      <div class="shrink-0 space-y-3 border-b border-line p-4">
        <label class="block">
          <span class="section-label mb-1 block">{{ t(S('project.label')) }}</span>
          <StudioInput v-model="store.name" class="w-full min-w-0 font-semibold" maxlength="80" />
        </label>
        <ScreensaverMediaPanel />
      </div>
      <ScreensaverProjectList />
    </aside>

    <div
      class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      :class="tab === 'preview' ? 'flex' : 'hidden lg:flex'"
    >
      <div class="studio-stage flex min-h-0 min-w-0 flex-1 basis-0 flex-col overflow-hidden p-3">
        <EditorCanvas class="flex min-h-0 w-full min-w-0 flex-1 flex-col" />
        <ScreensaverPreviewAudio />
      </div>
      <AppStudioExportBar :status="`${store.durationLabel} · ${store.outputWidth}×${store.outputHeight}`">
        <template #actions>
          <CreateThumbnailAction
            :disabled="!canThumbnail"
            @create="createThumbnailFromScreensaver()"
          />
          <Button
            variant="ghost"
            size="icon"
            type="button"
            :aria-label="t(S('sendToImageMotion.aria'))"
            :title="t(S('sendToImageMotion.title'))"
            :disabled="!canSendToImageMotion"
            @click="sendScreensaverImageToImageMotion()"
          >
            <ImagePlay :size="18" />
          </Button>
        </template>
        <ScreensaverExportBar />
      </AppStudioExportBar>
      <div class="contents lg:hidden">
        <ScreensaverExportDetails />
      </div>
    </div>

    <aside
      class="studio-panel flex min-h-0 w-full shrink-0 flex-col lg:h-full lg:w-[320px] lg:max-w-[320px] lg:flex-none border-white/5 xl:border-s"
      :class="tab === 'settings' ? 'max-h-none flex-1' : 'hidden lg:flex'"
    >
      <ScreensaverSettingsPanel
        v-model:custom-minutes="customMinutes"
        :inspector-tabs="inspectorTabs"
        class="min-h-0 flex-1"
      />
    </aside>

    <div class="hidden lg:contents">
      <ScreensaverExportDetails />
    </div>
    </div>
    <AppSettingsTabs v-model="settingsInspector" :items="inspectorTabs" variant="rail" />

    <div v-if="!store.hydrated" class="scrim">
      {{ t(S('restoring')) }}
    </div>
    <ScreensaverDiagnostics v-if="showDiagnostics" />
  </div>
</template>
