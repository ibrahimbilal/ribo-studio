<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { Plus } from '@/lib/riboIcons'
import { computed, ref } from 'vue'
import { useI18n } from '../../../i18n'
import { useCardReorder } from '../../../composables/useCardReorder'
import { useStoryflowContextMenuCoordinator } from '../lib/storyflowContextMenuDismiss'
import { effectiveTrimDurationSec } from '@shared/storyflowVoiceover'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowSceneContextMenu from './StoryflowSceneContextMenu.vue'

const store = useStoryflowStore()

function sceneHasNarration(sceneId: string): boolean {
  const segment = store.sceneSegments.find((item) => item.sceneId === sceneId)
  if (!segment) return false
  for (const clip of store.narrationClips) {
    const asset = store.audioAssetForId(clip.assetId)
    const duration = effectiveTrimDurationSec(clip.trim, asset?.durationSec ?? 0)
    const start = clip.startOffsetSec
    const end = start + duration
    if (end > segment.startSec + 0.001 && start < segment.endSec - 0.001) return true
  }
  return false
}
const { t } = useI18n()
const listRef = ref<HTMLElement | null>(null)
const scenes = computed(() => store.doc.scenes)
const contextMenu = ref({ open: false, x: 0, y: 0, sceneId: null as string | null })
const storyflowContextMenus = useStoryflowContextMenuCoordinator()

storyflowContextMenus.onGlobalDismiss(() => {
  contextMenu.value.open = false
})

const { itemStyle, isPlaceholder, onReorderPointerDown } = useCardReorder({
  list: listRef,
  onReorder: (from, to) => store.reorderSceneList(from, to),
})

function onSelect(sceneId: string): void {
  store.setActiveScene(sceneId)
}

function onSceneContextMenu(event: MouseEvent, sceneId: string): void {
  event.preventDefault()
  storyflowContextMenus.markOpening()
  storyflowContextMenus.dismissAll()
  store.setActiveScene(sceneId)
  contextMenu.value = { open: true, x: event.clientX, y: event.clientY, sceneId }
}
</script>

<template>
  <div class="flex flex-col">
    <div class="flex items-center justify-between border-b border-line px-4 py-2">
      <span class="section-label">{{ t('storyflow.scenes.section') }}</span>
      <Button
        variant="ghost"
        size="icon-lg"
        type="button"
        :aria-label="t('storyflow.scenes.add')"
        :title="t('storyflow.scenes.add')"
        @click="store.addNewScene()"
      >
        <Plus class="size-4" />
      </Button>
    </div>
    <ul ref="listRef" class="flex flex-col gap-1 p-2 pb-4">
      <li
        v-for="(scene, index) in scenes"
        :key="scene.id"
        data-reorder-item
        class="flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-2 text-sm transition-colors"
        :class="
            scene.id === store.doc.activeSceneId
            ? 'border-brand/60 bg-brand/10'
            : 'border-line bg-inset hover:border-line-strong'
        "
        :style="itemStyle(index)"
        @click="onSelect(scene.id)"
        @contextmenu="(e) => onSceneContextMenu(e, scene.id)"
        @pointerdown="(e) => onReorderPointerDown(e, index)"
      >
        <span v-if="isPlaceholder(index)" class="h-9 w-full rounded-md border border-dashed border-zinc-600" />
        <template v-else>
          <span class="text-xs text-zinc-500">{{ index + 1 }}</span>
          <span class="min-w-0 flex-1 truncate">{{ scene.name }}</span>
          <span
            v-if="sceneHasNarration(scene.id)"
            class="size-2 shrink-0 rounded-full bg-emerald-500/90"
            :title="t('storyflow.voiceover.sceneHasAudio')"
          />
          <span class="text-xs text-zinc-500">{{ scene.durationSec }}s</span>
        </template>
      </li>
    </ul>

    <StoryflowSceneContextMenu
      :open="contextMenu.open"
      :x="contextMenu.x"
      :y="contextMenu.y"
      :scene-id="contextMenu.sceneId"
      @close="contextMenu.open = false"
    />
  </div>
</template>