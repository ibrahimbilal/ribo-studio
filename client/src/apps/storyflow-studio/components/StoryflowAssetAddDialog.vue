<script setup lang="ts">
import { computed } from 'vue'
import AppDialog from '../../../components/studio/AppDialog.vue'
import { useI18n } from '../../../i18n'
import { isComingSoonAssetMode, type StoryflowAssetAddMode } from '../lib/storyflowAssetTypes'
import StoryflowAssetAddChartsMode from './storyflow-assets-mode/StoryflowAssetAddChartsMode.vue'
import StoryflowAssetAddCharactersMode from './storyflow-assets-mode/StoryflowAssetAddCharactersMode.vue'
import StoryflowAssetAddComingSoonMode from './storyflow-assets-mode/StoryflowAssetAddComingSoonMode.vue'
import StoryflowAssetAddEffectsMode from './storyflow-assets-mode/StoryflowAssetAddEffectsMode.vue'
import StoryflowAssetAddIconsMode from './storyflow-assets-mode/StoryflowAssetAddIconsMode.vue'
import StoryflowAssetAddImageMode from './storyflow-assets-mode/StoryflowAssetAddImageMode.vue'
import StoryflowAssetAddMusicMode from './storyflow-assets-mode/StoryflowAssetAddMusicMode.vue'
import StoryflowAssetAddObjectsMode from './storyflow-assets-mode/StoryflowAssetAddObjectsMode.vue'
import StoryflowAssetAddShapeMode from './storyflow-assets-mode/StoryflowAssetAddShapeMode.vue'
import StoryflowAssetAddSoundFxMode from './storyflow-assets-mode/StoryflowAssetAddSoundFxMode.vue'
import StoryflowAssetAddVideoMode from './storyflow-assets-mode/StoryflowAssetAddVideoMode.vue'

export type { StoryflowAssetAddMode } from '../lib/storyflowAssetTypes'

const open = defineModel<boolean>('open', { default: false })
const mode = defineModel<StoryflowAssetAddMode | null>('mode', { default: null })

const { t } = useI18n()

const dialogVisible = computed(() => open.value && Boolean(mode.value))

const dialogTitle = () => {
  const value = mode.value
  if (!value) return ''
  if (value === 'video') return t('storyflow.assets.addVideoTitle')
  if (value === 'shape') return t('storyflow.assets.addShapeTitle')
  if (value === 'music') return t('storyflow.assets.addMusicTitle')
  if (value === 'icons') return t('storyflow.assets.addIconsTitle')
  if (value === 'charts') return t('storyflow.assets.addChartsTitle')
  if (value === 'soundFx') return t('storyflow.assets.addSoundFxTitle')
  if (value === 'effects') return t('storyflow.assets.addEffectsTitle')
  if (value === 'characters') return t('storyflow.assets.addCharactersTitle')
  if (value === 'objects') return t('storyflow.assets.addObjectsTitle')
  if (isComingSoonAssetMode(value)) return t('storyflow.assets.comingSoonTitle')
  return t('storyflow.assets.addImageTitle')
}

function close(): void {
  open.value = false
}
</script>

<template>
  <AppDialog :open="dialogVisible" :title="dialogTitle()" @cancel="close">
    <StoryflowAssetAddImageMode v-if="mode === 'image'" @close="close" />
    <StoryflowAssetAddVideoMode v-else-if="mode === 'video'" @close="close" />
    <StoryflowAssetAddShapeMode v-else-if="mode === 'shape'" @close="close" />
    <StoryflowAssetAddMusicMode v-else-if="mode === 'music'" @close="close" />
    <StoryflowAssetAddIconsMode v-else-if="mode === 'icons'" @close="close" />
    <StoryflowAssetAddChartsMode v-else-if="mode === 'charts'" @close="close" />
    <StoryflowAssetAddSoundFxMode v-else-if="mode === 'soundFx'" :active="open && mode === 'soundFx'" @close="close" />
    <StoryflowAssetAddEffectsMode v-else-if="mode === 'effects'" @close="close" />
    <StoryflowAssetAddCharactersMode v-else-if="mode === 'characters'" :active="open && mode === 'characters'" @close="close" />
    <StoryflowAssetAddObjectsMode v-else-if="mode === 'objects'" :active="open && mode === 'objects'" @close="close" />
    <StoryflowAssetAddComingSoonMode v-else-if="mode && isComingSoonAssetMode(mode)" />
  </AppDialog>
</template>