<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import { inject, ref } from 'vue'
import { isVideoAsset } from '../lib/assetStore'
import {
  STORYFLOW_ASSET_TYPE_GRID,
  type StoryflowAssetAddMode,
  type StoryflowAssetGridEntry,
} from '../lib/storyflowAssetTypes'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowAssetAddDialog from './StoryflowAssetAddDialog.vue'

type FocusInspectorTab = 'music' | 'voiceover'

const store = useStoryflowStore()
const { t } = useI18n()
const focusInspector = inject<(tab: FocusInspectorTab) => void>('storyflowFocusInspector')

const addDialogOpen = ref(false)
const addDialogMode = ref<StoryflowAssetAddMode | null>(null)
const assetTypeGrid = STORYFLOW_ASSET_TYPE_GRID

function openAddDialog(mode: StoryflowAssetAddMode): void {
  addDialogMode.value = mode
  addDialogOpen.value = true
}

function runAssetAction(entry: StoryflowAssetGridEntry): void {
  if (entry.kind !== 'button') return
  if (entry.action === 'focusVoiceover') {
    focusInspector?.('voiceover')
    return
  }
  if (entry.action === 'focusMusic') {
    openAddDialog('music')
    return
  }
  if (entry.action === 'addText') {
    store.addText()
    return
  }
  openAddDialog(entry.mode)
}
</script>

<template>
  <div class="border-b border-line">
    <SettingsAccordion :title="t('storyflow.assets.section')" :open="true">
      <div class="grid grid-cols-4 gap-1">
        <Button
          v-for="entry in assetTypeGrid"
          :key="entry.mode"
          variant="ghost"
          class="h-auto min-h-0 flex flex-col items-center gap-1.5 px-1 py-2.5 text-center text-xs"
          type="button"
          @click="runAssetAction(entry)"
        >
          <component :is="entry.icon" class="size-5 shrink-0" aria-hidden="true" />
          <span class="font-medium leading-tight">{{ t(entry.labelKey) }}</span>
        </Button>
      </div>
      <template v-if="store.projectMediaAssets.length">
        <span class="section-label block">{{ t('storyflow.assets.uploaded') }}</span>
        <ul class="grid grid-cols-3 gap-2">
          <li v-for="asset in store.projectMediaAssets" :key="asset.id">
            <Button
              variant="ghost"
              class="h-auto min-h-0 flex w-full flex-col overflow-hidden rounded-lg border border-line bg-inset p-0 text-left hover:border-line-strong"
              type="button"
              :title="asset.name"
              @click="store.addAssetToScene(asset)"
            >
              <video
                v-if="isVideoAsset(asset) && store.assetUrls[asset.id]"
                :src="store.assetUrls[asset.id]"
                class="aspect-video w-full bg-zinc-950 object-contain"
                muted
                playsinline
                preload="metadata"
              />
              <img
                v-else-if="store.assetUrls[asset.id]"
                :src="store.assetUrls[asset.id]"
                :alt="asset.name"
                class="aspect-video w-full bg-white object-contain"
              />
              <span class="truncate px-1.5 py-1 text-[10px] leading-tight text-zinc-400">{{ asset.name }}</span>
            </Button>
          </li>
        </ul>
      </template>
    </SettingsAccordion>
    <StoryflowAssetAddDialog v-model:open="addDialogOpen" v-model:mode="addDialogMode" />
  </div>
</template>