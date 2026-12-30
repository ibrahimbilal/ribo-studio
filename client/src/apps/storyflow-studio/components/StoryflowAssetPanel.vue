<script setup lang="ts">
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select'
import { Button } from '@/components/shadcn/button'
import { inject, ref } from 'vue'
import { isVideoAsset } from '../lib/assetStore'
import {
  STORYFLOW_ASSET_TYPE_GRID,
  type StoryflowAssetAddMode,
  type StoryflowAssetGridEntry,
} from '../lib/storyflowAssetTypes'
import { useI18n } from '../../../i18n'
import { storyflowSourcePanelSectionLabelClass } from '../lib/storyflowSourcePanelSectionLabel'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowAssetAddDialog from './StoryflowAssetAddDialog.vue'

type FocusInspectorTab = 'music' | 'voiceover'

const ASSET_SELECT_PLACEHOLDER = '__storyflow_add_asset__'

const store = useStoryflowStore()
const { t } = useI18n()
const focusInspector = inject<(tab: FocusInspectorTab) => void>('storyflowFocusInspector')

const addDialogOpen = ref(false)
const addDialogMode = ref<StoryflowAssetAddMode | null>(null)
const assetTypeGrid = STORYFLOW_ASSET_TYPE_GRID
const assetSelectKey = ref(ASSET_SELECT_PLACEHOLDER)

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

function onAssetSelectChange(value: unknown): void {
  const id = String(value ?? '')
  if (!id || id === ASSET_SELECT_PLACEHOLDER) return
  const entry = assetTypeGrid.find((row) => row.kind === 'button' && row.mode === id)
  assetSelectKey.value = ASSET_SELECT_PLACEHOLDER
  if (entry) runAssetAction(entry)
}
</script>

<template>
  <div class="space-y-3 border-b border-line px-4 pb-4 pt-2">
    <span :class="storyflowSourcePanelSectionLabelClass">{{ t('storyflow.assets.section') }}</span>
    <Select :model-value="assetSelectKey" @update:model-value="onAssetSelectChange">
      <SelectTrigger class="field w-full min-w-0" :aria-label="t('storyflow.assets.section')">
        <SelectValue :placeholder="t('storyflow.assets.addAssetPlaceholder')" />
      </SelectTrigger>
      <SelectContent solid class="max-h-[min(24rem,70vh)]">
        <SelectItem v-for="entry in assetTypeGrid" :key="entry.mode" :value="entry.mode">
          <span class="flex items-center gap-2">
            <component :is="entry.icon" class="size-4 shrink-0" aria-hidden="true" />
            <span>{{ t(entry.labelKey) }}</span>
          </span>
        </SelectItem>
      </SelectContent>
    </Select>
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