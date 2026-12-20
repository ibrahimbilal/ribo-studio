<script setup lang="ts">
import {
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowUp,
  Copy,
  FolderOpen,
  LogIn,
  LogOut,
  Target,
  Trash2,
} from '@/lib/riboIcons'
import {
  ANIMATION_PRESET_CATEGORY_ORDER,
  animationPresetById,
  animationPresetsByCategory,
  ENTRANCE_ANIMATION_PRESETS,
  EXIT_ANIMATION_PRESETS,
  type AnimationPresetCategory,
  type AnimationPresetDef,
} from '@shared/storyflowAnimationPresets'
import { computed, watch } from 'vue'
import AppStudioContextMenu from '../../../components/studio/AppStudioContextMenu.vue'
import AppStudioContextMenuItem from '../../../components/studio/AppStudioContextMenuItem.vue'
import AppStudioContextMenuSeparator from '../../../components/studio/AppStudioContextMenuSeparator.vue'
import AppStudioContextMenuSubmenu from '../../../components/studio/AppStudioContextMenuSubmenu.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const props = defineProps<{
  open: boolean
  x: number
  y: number
  timelineSceneId?: string | null
  timelineGlobalStartSec?: number | null
}>()

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

const entranceByCategory = computed(() => animationPresetsByCategory(ENTRANCE_ANIMATION_PRESETS))
const exitByCategory = computed(() => animationPresetsByCategory(EXIT_ANIMATION_PRESETS))

const CATEGORY_I18N: Record<AnimationPresetCategory, `storyflow.inspector.animation.category.${AnimationPresetCategory}`> = {
  fade: 'storyflow.inspector.animation.category.fade',
  slide: 'storyflow.inspector.animation.category.slide',
  zoom: 'storyflow.inspector.animation.category.zoom',
  bounce: 'storyflow.inspector.animation.category.bounce',
  back: 'storyflow.inspector.animation.category.back',
  rotate: 'storyflow.inspector.animation.category.rotate',
  flip: 'storyflow.inspector.animation.category.flip',
  lightspeed: 'storyflow.inspector.animation.category.lightspeed',
  attention: 'storyflow.inspector.animation.category.attention',
  special: 'storyflow.inspector.animation.category.special',
}

function categoryLabel(category: AnimationPresetCategory): string {
  return t(CATEGORY_I18N[category])
}

function run(action: () => void): void {
  action()
  emit('close')
}

function seekToClip(): void {
  if (props.timelineGlobalStartSec == null) return
  store.playback.seek(props.timelineGlobalStartSec)
}

function openScene(): void {
  if (!props.timelineSceneId) return
  store.setActiveScene(props.timelineSceneId, { seek: 'keep' })
  if (props.timelineGlobalStartSec != null) store.playback.seek(props.timelineGlobalStartSec)
}

const fromTimeline = () => Boolean(props.timelineSceneId)

function onPresetHover(preset: AnimationPresetDef): void {
  store.previewAnimationPresetHover(preset.id, preset.kind)
}

function onPresetSelect(preset: AnimationPresetDef): void {
  store.applyAnimationPresetSelected(preset.id, preset.kind)
  emit('close')
}

function isPresetSelected(preset: AnimationPresetDef): boolean {
  const el = store.selectedElement
  if (!el) return false
  const slot = preset.kind === 'entrance' ? el.animation.entrance : el.animation.exit
  return slot.presetId === preset.id
}

function isCategoryActive(category: AnimationPresetCategory, kind: 'entrance' | 'exit'): boolean {
  const el = store.selectedElement
  if (!el) return false
  const presetId = kind === 'entrance' ? el.animation.entrance.presetId : el.animation.exit.presetId
  const preset = animationPresetById(presetId)
  return preset?.kind === kind && preset.category === category
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) store.clearAnimationPresetHover()
  },
)
</script>

<template>
  <AppStudioContextMenu :open="open" :x="x" :y="y" @close="emit('close')">
    <template v-if="fromTimeline()">
      <AppStudioContextMenuItem
        :label="t('storyflow.timeline.contextMenu.seekToClip')"
        :icon="Target"
        @select="run(seekToClip)"
      />
      <AppStudioContextMenuItem
        :label="t('storyflow.timeline.contextMenu.openScene')"
        :icon="FolderOpen"
        @select="run(openScene)"
      />
      <AppStudioContextMenuSeparator />
    </template>
    <template v-else>
      <AppStudioContextMenuSubmenu
        :label="t('storyflow.inspector.animationMenu.entrance')"
        :icon="LogIn"
        @mouseleave="store.clearAnimationPresetHover()"
      >
        <template v-for="category in ANIMATION_PRESET_CATEGORY_ORDER" :key="`in-${category}`">
          <AppStudioContextMenuSubmenu
            v-if="(entranceByCategory.get(category)?.length ?? 0) > 0"
            :label="categoryLabel(category)"
            :active="isCategoryActive(category, 'entrance')"
          >
            <AppStudioContextMenuItem
              v-for="preset in entranceByCategory.get(category) ?? []"
              :key="preset.id"
              :label="preset.label"
              :selected="isPresetSelected(preset)"
              @mouseenter="onPresetHover(preset)"
              @select="onPresetSelect(preset)"
            />
          </AppStudioContextMenuSubmenu>
        </template>
      </AppStudioContextMenuSubmenu>
      <AppStudioContextMenuSubmenu
        :label="t('storyflow.inspector.animationMenu.exit')"
        :icon="LogOut"
        @mouseleave="store.clearAnimationPresetHover()"
      >
        <template v-for="category in ANIMATION_PRESET_CATEGORY_ORDER" :key="`out-${category}`">
          <AppStudioContextMenuSubmenu
            v-if="(exitByCategory.get(category)?.length ?? 0) > 0"
            :label="categoryLabel(category)"
            :active="isCategoryActive(category, 'exit')"
          >
            <AppStudioContextMenuItem
              v-for="preset in exitByCategory.get(category) ?? []"
              :key="preset.id"
              :label="preset.label"
              :selected="isPresetSelected(preset)"
              @mouseenter="onPresetHover(preset)"
              @select="onPresetSelect(preset)"
            />
          </AppStudioContextMenuSubmenu>
        </template>
      </AppStudioContextMenuSubmenu>
      <AppStudioContextMenuSeparator />
    </template>
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.alignCenterH')"
      :icon="AlignHorizontalJustifyCenter"
      @select="run(() => store.alignSelectedHorizontal())"
    />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.alignCenterV')"
      :icon="AlignVerticalJustifyCenter"
      @select="run(() => store.alignSelectedVertical())"
    />
    <AppStudioContextMenuSeparator />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.layerUp')"
      :icon="ArrowUp"
      @select="run(() => store.layerSelected('up'))"
    />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.layerDown')"
      :icon="ArrowDown"
      @select="run(() => store.layerSelected('down'))"
    />
    <AppStudioContextMenuSeparator />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.duplicate')"
      :icon="Copy"
      @select="run(() => store.duplicateSelected())"
    />
    <AppStudioContextMenuItem
      :label="t('storyflow.inspector.delete')"
      :icon="Trash2"
      danger
      @select="run(() => store.deleteSelected())"
    />
  </AppStudioContextMenu>
</template>