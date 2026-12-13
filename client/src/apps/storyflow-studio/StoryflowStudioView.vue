<script setup lang="ts">
import { Clapperboard, Mic, MonitorPlay, PanelsTopLeft, SlidersHorizontal } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import AppMobileTabs from '../../components/ui/AppMobileTabs.vue'
import AppSettingsTabs from '../../components/ui/AppSettingsTabs.vue'
import { usePersistedSettingsTab } from '../../composables/usePersistedSettingsTab'
import { useI18n } from '../../i18n'
import StoryflowAssetPanel from './components/StoryflowAssetPanel.vue'
import StoryflowEditorCanvas from './components/StoryflowEditorCanvas.vue'
import StoryflowElementInspector from './components/StoryflowElementInspector.vue'
import StoryflowVoiceoverPanel from './components/StoryflowVoiceoverPanel.vue'
import StoryflowSceneList from './components/StoryflowSceneList.vue'
import StoryflowTimeline from './components/StoryflowTimeline.vue'
import StoryflowExportAction from './components/StoryflowExportAction.vue'
import StoryflowExportDialog from './components/StoryflowExportDialog.vue'
import StoryflowMusicPanel from './components/StoryflowMusicPanel.vue'
import StoryflowSceneSettingsPanel from './components/StoryflowSceneSettingsPanel.vue'
import {
  createStoryflowContextMenuDismissRegistry,
  installStoryflowContextMenuDismissListener,
  storyflowContextMenuDismissKey,
} from './lib/storyflowContextMenuDismiss'
import { useStoryflowStore } from './stores/storyflow'

const STORYFLOW_INSPECTOR_TABS = ['scene', 'element', 'voiceover', 'music'] as const

const store = useStoryflowStore()
const storyflowContextMenuRegistry = createStoryflowContextMenuDismissRegistry()
let removeContextMenuDismissListener: (() => void) | null = null

provide(storyflowContextMenuDismissKey, storyflowContextMenuRegistry)
const { t } = useI18n()
const tab = ref<'source' | 'preview' | 'settings'>('preview')
const exportOpen = ref(false)
const inspector = usePersistedSettingsTab('storyflow', STORYFLOW_INSPECTOR_TABS, 'element')
const hasBackgroundMusic = computed(() => Boolean(store.doc.backgroundMusic))

const inspectorTabs = computed(() => [
  { id: 'scene' as const, label: t('storyflow.settings.tabScene'), icon: PanelsTopLeft },
  { id: 'element' as const, label: t('storyflow.settings.tabElement'), icon: SlidersHorizontal },
  { id: 'voiceover' as const, label: t('storyflow.settings.tabVoiceover'), icon: Mic },
])

watch(hasBackgroundMusic, (hasMusic) => {
  if (!hasMusic && inspector.value === 'music') inspector.value = 'element'
})
const tabs = computed(() => [
  { id: 'source' as const, label: t('storyflow.tabSource'), icon: Clapperboard },
  { id: 'preview' as const, label: t('storyflow.tabPreview'), icon: MonitorPlay },
  { id: 'settings' as const, label: t('storyflow.tabSettings'), icon: SlidersHorizontal },
])
provide('storyflowFocusInspector', (inspectorTab: (typeof STORYFLOW_INSPECTOR_TABS)[number]) => {
  if (inspectorTab === 'music') {
    tab.value = 'settings'
    return
  }
  inspector.value = inspectorTab
  tab.value = 'settings'
})

onMounted(() => {
  removeContextMenuDismissListener = installStoryflowContextMenuDismissListener(storyflowContextMenuRegistry)
  void store.init()
})

onBeforeUnmount(() => {
  removeContextMenuDismissListener?.()
  removeContextMenuDismissListener = null
  void store.flushSave()
})
</script>

<template>
  <div class="relative flex h-full min-h-0 min-w-0 overflow-hidden">
    <div class="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden p-3 lg:flex-row">
      <AppMobileTabs v-model="tab" :items="tabs" />

      <aside
        class="studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden lg:h-full lg:w-[320px] lg:max-w-[320px] lg:flex-none"
        :class="tab === 'source' ? 'max-h-none flex-1' : 'hidden lg:flex'"
      >
        <div class="shrink-0 space-y-3 border-b border-zinc-800 p-4">
          <label class="block">
            <span class="section-label mb-1 block">{{ t('common.project') }}</span>
            <input
              class="field text-sm font-semibold"
              maxlength="80"
              type="text"
              :value="store.doc.name"
              @input="store.setName(($event.target as HTMLInputElement).value)"
            />
          </label>
        </div>
        <StoryflowAssetPanel />
        <StoryflowSceneList />
        <div class="shrink-0 border-t border-zinc-800 p-3">
          <StoryflowExportAction @export="exportOpen = true" />
        </div>
      </aside>

      <div
        class="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden"
        :class="tab === 'preview' ? 'flex' : 'hidden lg:flex'"
      >
        <div class="studio-stage flex min-h-0 min-w-0 flex-1 basis-0 flex-col overflow-hidden p-3">
          <StoryflowEditorCanvas class="flex min-h-0 w-full min-w-0 flex-1 flex-col" />
        </div>
        <StoryflowTimeline />
      </div>

      <aside
        class="studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden lg:h-full lg:w-[360px] lg:max-w-[360px] lg:flex-none"
        :class="tab === 'settings' ? 'flex max-h-none min-h-0 flex-1' : 'hidden min-h-0 flex-1 lg:flex'"
      >
        <StoryflowMusicPanel
          v-if="hasBackgroundMusic"
          settings-only
          class="max-h-[min(42%,280px)] min-h-0 shrink-0 overflow-y-auto border-b border-zinc-800"
        />
        <AppSettingsTabs v-model="inspector" :items="inspectorTabs" variant="bar" />
        <StoryflowElementInspector v-show="inspector === 'element'" />
        <StoryflowVoiceoverPanel v-show="inspector === 'voiceover'" class="min-h-0 flex-1" />
        <StoryflowSceneSettingsPanel v-show="inspector === 'scene'" class="min-h-0 flex-1 overflow-y-auto" />
      </aside>
    </div>

    <AppSettingsTabs v-model="inspector" :items="inspectorTabs" variant="rail" />

    <StoryflowExportDialog v-model:open="exportOpen" />

    <div v-if="!store.hydrated" class="scrim">{{ t('storyflow.restoring') }}</div>
  </div>
</template>