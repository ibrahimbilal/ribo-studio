<script setup lang="ts">
import { Clapperboard, Mic, MonitorPlay, PanelsTopLeft, SlidersHorizontal } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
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
import { useStoryflowStore } from './stores/storyflow'

const STORYFLOW_INSPECTOR_TABS = ['scene', 'element', 'voiceover'] as const

const store = useStoryflowStore()
const { t } = useI18n()
const tab = ref<'source' | 'preview' | 'settings'>('preview')
const inspector = usePersistedSettingsTab('storyflow', STORYFLOW_INSPECTOR_TABS, 'element')
const inspectorTabs = computed(() => [
  { id: 'scene' as const, label: t('storyflow.settings.tabScene'), icon: PanelsTopLeft },
  { id: 'element' as const, label: t('storyflow.settings.tabElement'), icon: SlidersHorizontal },
  { id: 'voiceover' as const, label: t('storyflow.settings.tabVoiceover'), icon: Mic },
])
const tabs = computed(() => [
  { id: 'source' as const, label: t('storyflow.tabSource'), icon: Clapperboard },
  { id: 'preview' as const, label: t('storyflow.tabPreview'), icon: MonitorPlay },
  { id: 'settings' as const, label: t('storyflow.tabSettings'), icon: SlidersHorizontal },
])

onMounted(() => {
  void store.init()
})

onBeforeUnmount(() => {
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
        <AppSettingsTabs v-model="inspector" :items="inspectorTabs" variant="bar" class="border-b border-zinc-800" />
        <StoryflowElementInspector v-show="inspector === 'element'" />
        <StoryflowVoiceoverPanel v-show="inspector === 'voiceover'" class="min-h-0 flex-1" />
        <div v-show="inspector === 'scene'" class="space-y-4 p-4 text-sm">
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.scenes.duration') }}</span>
            <input
              class="field w-full"
              type="number"
              min="0.5"
              max="600"
              step="0.5"
              :value="store.scene.durationSec"
              @input="store.setActiveSceneDuration(Number(($event.target as HTMLInputElement).value))"
            />
          </label>
        </div>
      </aside>
    </div>

    <AppSettingsTabs v-model="inspector" :items="inspectorTabs" variant="rail" />

    <div v-if="!store.hydrated" class="scrim">{{ t('storyflow.restoring') }}</div>
  </div>
</template>