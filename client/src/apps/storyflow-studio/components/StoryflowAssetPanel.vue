<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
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

function onAssetTypeClick(entry: StoryflowAssetGridEntry): void {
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
  <div class="space-y-3 border-b border-line p-4">
    <span class="section-label block">{{ t('storyflow.assets.section') }}</span>
    <div class="grid grid-cols-4 gap-1">
      <template v-for="entry in assetTypeGrid" :key="entry.mode">
        <Button
          variant="ghost"
          class="h-auto min-h-0 flex flex-col items-center gap-1 py-2.5 text-center"
          type="button"
          @click="onAssetTypeClick(entry)"
        >
          <component :is="entry.icon" class="size-5 shrink-0" aria-hidden="true" />
          <span class="text-[10px] font-medium leading-tight">{{ t(entry.labelKey) }}</span>
        </Button>
      </template>
    </div>
    <template v-if="store.projectMediaAssets.length">
      <span class="section-label block">{{ t('storyflow.assets.uploaded') }}</span>
      <ul class="grid grid-cols-2 gap-2">
        <li v-for="asset in store.projectMediaAssets" :key="asset.id">
          <Button
            variant="ghost"
            class="h-auto min-h-0 flex w-full flex-col overflow-hidden rounded-lg border border-line bg-inset p-0 text-left hover:border-line-strong"
            type="button"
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
            <span class="truncate px-2 py-1 text-xs text-zinc-400">{{ asset.name }}</span>
          </Button>
        </li>
      </ul>
    </template>
    <StoryflowAssetAddDialog v-model:open="addDialogOpen" v-model:mode="addDialogMode" />
  </div>
</template>