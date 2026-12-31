<script setup lang="ts">
import { Clapperboard, Mic, MonitorPlay, Music2, PanelsTopLeft, SlidersHorizontal } from '@/lib/riboIcons'
import { computed, onBeforeUnmount, onMounted, provide, ref, watch, type Component } from 'vue'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select'
import AppMobileTabs from '../../components/studio/AppMobileTabs.vue'
import StudioInput from '../../components/studio/StudioInput.vue'
import AppSettingsTabs from '../../components/studio/AppSettingsTabs.vue'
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
import StoryflowSoundFxInspector from './components/StoryflowSoundFxInspector.vue'
import StoryflowSceneSettingsPanel from './components/StoryflowSceneSettingsPanel.vue'
import StoryflowAspectRatioIcon from './components/StoryflowAspectRatioIcon.vue'
import {
  createStoryflowContextMenuDismissRegistry,
  installStoryflowContextMenuDismissListener,
  storyflowContextMenuDismissKey,
} from './lib/storyflowContextMenuDismiss'
import {
  STORYFLOW_ASPECT_RATIOS,
  storyflowAspectRatioFromExport,
  type StoryflowAspectRatioId,
} from '@shared/storyflowProject'
import { storyflowSourcePanelSectionLabelClass } from './lib/storyflowSourcePanelSectionLabel'
import { useStoryflowStore } from './stores/storyflow'

const STORYFLOW_INSPECTOR_TABS = ['scene', 'element', 'voiceover', 'music'] as const
type StoryflowInspectorTab = (typeof STORYFLOW_INSPECTOR_TABS)[number]

const store = useStoryflowStore()
const storyflowContextMenuRegistry = createStoryflowContextMenuDismissRegistry()
let removeContextMenuDismissListener: (() => void) | null = null

provide(storyflowContextMenuDismissKey, storyflowContextMenuRegistry)
const { t } = useI18n()
const tab = ref<'source' | 'preview' | 'settings'>('preview')
const exportOpen = ref(false)
const inspector = usePersistedSettingsTab('storyflow', STORYFLOW_INSPECTOR_TABS, 'element')
const hasBackgroundMusic = computed(() => Boolean(store.doc.backgroundMusic))
const exportAspectRatio = computed(() => storyflowAspectRatioFromExport(store.doc.export))
const aspectRatioOptions = STORYFLOW_ASPECT_RATIOS
const currentAspectOption = computed(
  () => aspectRatioOptions.find((option) => option.id === exportAspectRatio.value) ?? aspectRatioOptions[0]!,
)

const inspectorTabs = computed(() => {
  const items: Array<{ id: StoryflowInspectorTab; label: string; icon: Component }> = [
    { id: 'scene', label: t('storyflow.settings.tabScene'), icon: PanelsTopLeft },
    { id: 'element', label: t('storyflow.settings.tabElement'), icon: SlidersHorizontal },
    { id: 'voiceover', label: t('storyflow.settings.tabVoiceover'), icon: Mic },
  ]
  if (hasBackgroundMusic.value) {
    items.push({ id: 'music', label: t('storyflow.settings.tabMusic'), icon: Music2 })
  }
  return items
})

const visibleInspectorIds = computed(() => inspectorTabs.value.map((tab) => tab.id))

watch(
  visibleInspectorIds,
  (ids) => {
    if (!ids.includes(inspector.value)) inspector.value = 'element'
  },
  { immediate: true },
)

watch(
  () => store.selectedSoundFxClipId,
  (clipId) => {
    if (clipId) {
      inspector.value = 'element'
      tab.value = 'settings'
    }
  },
)

watch(
  () => store.selectedElementId,
  (elementId) => {
    if (elementId) {
      inspector.value = 'element'
      tab.value = 'settings'
    }
  },
)
const tabs = computed(() => [
  { id: 'source' as const, label: t('storyflow.tabSource'), icon: Clapperboard },
  { id: 'preview' as const, label: t('storyflow.tabPreview'), icon: MonitorPlay },
  { id: 'settings' as const, label: t('storyflow.tabSettings'), icon: SlidersHorizontal },
])
provide('storyflowFocusInspector', (inspectorTab: StoryflowInspectorTab) => {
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
  <div class="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
    <AppMobileTabs v-model="tab" :items="tabs" />

    <div class="flex min-h-0 min-w-0 flex-1 overflow-hidden lg:min-h-0">
      <div class="flex-1 grid grid-rows-[1fr_auto] min-h-0 min-w-0 overflow-hidden">
        <div class="flex min-h-0 min-w-0 w-full flex-col overflow-hidden lg:flex-row">
          <aside
            class="studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden lg:h-full lg:w-[320px] lg:max-w-[320px] lg:flex-none border-white/5 xl:border-e"
            :class="tab === 'source' ? 'max-h-none flex-1' : 'hidden lg:flex'"
          >
            <div class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
              <div class="shrink-0 space-y-3 px-4 pb-1 pt-4">
                <label class="block">
                  <span class="section-label mb-1 block">{{ t('common.project') }}</span>
                  <StudioInput
                    :model-value="store.doc.name"
                    class="w-full min-w-0 font-semibold"
                    maxlength="80"
                    @update:model-value="store.setName(String($event))"
                  />
                </label>
                <label class="block">
                  <span :class="storyflowSourcePanelSectionLabelClass">{{ t('storyflow.aspectRatio.label') }}</span>
                  <Select
                    :model-value="exportAspectRatio"
                    @update:model-value="store.setExportAspectRatio($event as StoryflowAspectRatioId)"
                  >
                    <SelectTrigger class="field w-full min-w-0" :aria-label="t('storyflow.aspectRatio.label')">
                      <span class="flex min-w-0 items-center gap-2 truncate">
                        <StoryflowAspectRatioIcon
                          class="shrink-0"
                          :width="currentAspectOption.hd.width"
                          :height="currentAspectOption.hd.height"
                        />
                        <SelectValue />
                      </span>
                    </SelectTrigger>
                    <SelectContent solid>
                      <SelectItem
                        v-for="option in aspectRatioOptions"
                        :key="option.id"
                        :value="option.id"
                        :text-value="option.id"
                      >
                        <span class="flex items-center gap-2">
                          <StoryflowAspectRatioIcon :width="option.hd.width" :height="option.hd.height" />
                          <span>{{ option.id }}</span>
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </label>
              </div>
              <StoryflowAssetPanel />
              <StoryflowSceneList />
            </div>
            <div class="shrink-0 border-t border-line p-3">
              <StoryflowExportAction @export="exportOpen = true" />
            </div>
          </aside>
  
          <div
            class="studio-stage flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
            :class="tab === 'preview' ? 'flex' : 'hidden lg:flex'"
          >
            <StoryflowEditorCanvas class="flex min-h-0 w-full min-w-0 flex-1 flex-col" />
          </div>
  
          <aside
            class="studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden lg:h-full lg:w-[320px] lg:max-w-[320px] lg:flex-none border-white/5 xl:border-s"
            :class="tab === 'settings' ? 'flex max-h-none min-h-0 flex-1' : 'hidden min-h-0 flex-1 lg:flex'"
          >
            <AppSettingsTabs v-model="inspector" :items="inspectorTabs" variant="bar" />
            <StoryflowSoundFxInspector
              v-if="store.selectedSoundFxClip && inspector === 'element'"
              class="min-h-0 flex-1 overflow-y-auto"
            />
            <StoryflowElementInspector
              v-show="inspector === 'element' && !store.selectedSoundFxClip"
              class="min-h-0 flex-1 overflow-y-auto"
            />
            <StoryflowVoiceoverPanel v-show="inspector === 'voiceover'" class="min-h-0 flex-1" />
            <StoryflowMusicPanel
              v-if="hasBackgroundMusic"
              v-show="inspector === 'music'"
              class="min-h-0 flex-1 overflow-y-auto"
            />
            <StoryflowSceneSettingsPanel v-show="inspector === 'scene'" class="min-h-0 flex-1 overflow-y-auto" />
          </aside>
        </div>

        <StoryflowTimeline
          class="min-h-0 w-full shrink-0 border-t border-line"
          :class="tab === 'preview' ? 'flex' : 'hidden lg:flex'"
        />
      </div>

      <AppSettingsTabs v-model="inspector" :items="inspectorTabs" variant="rail" />
    </div>


    <StoryflowExportDialog v-model:open="exportOpen" />

    <div v-if="!store.hydrated" class="scrim">{{ t('storyflow.restoring') }}</div>
  </div>
</template>