<script setup lang="ts">
import { Mic, Music2, Trash2, Target, FolderOpen } from '@/lib/riboIcons'
import type { StoryflowTimelineAudioClip } from '@shared/storyflowAudioTimeline'
import { computed, inject } from 'vue'
import AppStudioContextMenu from '../../../components/studio/AppStudioContextMenu.vue'
import AppStudioContextMenuItem from '../../../components/studio/AppStudioContextMenuItem.vue'
import AppStudioContextMenuSeparator from '../../../components/studio/AppStudioContextMenuSeparator.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const props = defineProps<{
  open: boolean
  x: number
  y: number
  clip: StoryflowTimelineAudioClip | null
}>()

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

const focusInspector = inject<
  ((tab: 'voiceover' | 'music' | 'element' | 'scene') => void) | undefined
>('storyflowFocusInspector', undefined)

const isNarration = computed(
  () => props.clip?.kind === 'narration' || props.clip?.kind === 'scene-voiceover',
)
const isSceneVoiceover = computed(() => props.clip?.kind === 'scene-voiceover')
const isContinuous = computed(() => props.clip?.kind === 'continuous')
const isMusic = computed(() => props.clip?.kind === 'background')

function run(action: () => void): void {
  action()
  emit('close')
}

function seekToClip(): void {
  if (!props.clip) return
  store.playback.seek(props.clip.globalStartSec)
}

function openScene(): void {
  const sceneId = props.clip?.sceneId
  if (!sceneId) return
  store.setActiveScene(sceneId, { seek: 'keep' })
  store.playback.seek(props.clip!.globalStartSec)
}

function openSettings(): void {
  if (isMusic.value) focusInspector?.('music')
  else {
    const clip = props.clip
    if (clip?.voiceoverId && (clip.kind === 'narration' || clip.kind === 'scene-voiceover')) {
      store.focusNarrationClip(clip.voiceoverId)
    }
    focusInspector?.('voiceover')
  }
}

function removeAudio(): void {
  if (!props.clip) return
  if (isMusic.value) store.clearBackgroundMusic()
  else if (isContinuous.value) store.clearContinuousVoiceover()
  else if (props.clip.voiceoverId) {
    store.clearNarrationClip(props.clip.voiceoverId)
  }
}
</script>

<template>
  <AppStudioContextMenu :open="open && Boolean(clip)" :x="x" :y="y" @close="emit('close')">
    <AppStudioContextMenuItem
      :label="t('storyflow.timeline.contextMenu.seekToClip')"
      :icon="Target"
      @select="run(seekToClip)"
    />
    <AppStudioContextMenuItem
      v-if="isSceneVoiceover && clip?.sceneId"
      :label="t('storyflow.timeline.contextMenu.openScene')"
      :icon="FolderOpen"
      @select="run(openScene)"
    />
    <AppStudioContextMenuItem
      v-if="!isMusic"
      :label="t('storyflow.timeline.contextMenu.editVoiceover')"
      :icon="Mic"
      @select="run(openSettings)"
    />
    <AppStudioContextMenuItem
      v-else
      :label="t('storyflow.timeline.contextMenu.editMusic')"
      :icon="Music2"
      @select="run(openSettings)"
    />
    <AppStudioContextMenuSeparator />
    <AppStudioContextMenuItem
      :label="
        isMusic
          ? t('storyflow.timeline.contextMenu.removeMusic')
          : isContinuous
            ? t('storyflow.timeline.contextMenu.removeContinuous')
            : t('storyflow.timeline.contextMenu.removeVoiceover')
      "
      :icon="Trash2"
      danger
      @select="run(removeAudio)"
    />
  </AppStudioContextMenu>
</template>