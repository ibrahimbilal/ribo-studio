<script setup lang="ts">
import { CircleAlert, CircleCheck, FilePlus, Menu } from '@lucide/vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppNotifications from './AppNotifications.vue'
import AppTempStorageButton from './AppTempStorageButton.vue'
import AppThemeToggle from './AppThemeToggle.vue'
import { useScreensaverStore } from '../../apps/frame-screensaver/stores/screensaver'
import { useAudioLooperStore } from '../../apps/audio-looper/stores/audioLooper'
import { useImageUpscalerStore } from '../../apps/image-upscaler/stores/imageUpscaler'
import { useThumbnailStore } from '../../apps/thumbnail-studio/stores/thumbnail'
import { useI18n } from '../../i18n'
import { usePlatformStore } from '../../stores/platform'
import { useProjectStore } from '../../stores/project'
import { useImageMotionStore } from '../../apps/image-motion-shorts/stores/imageMotion'
import { useStoryflowStore } from '../../apps/storyflow-studio/stores/storyflow'
import { loadShortsMode } from '../../apps/image-motion-shorts/lib/shortsMode'
import { NAV_LABEL_KEYS } from '../../lib/navLabels'

const route = useRoute()
const { t } = useI18n()
const platform = usePlatformStore()
const project = useProjectStore()
const imageMotion = useImageMotionStore()
const screensaver = useScreensaverStore()
const thumbnail = useThumbnailStore()
const upscaler = useImageUpscalerStore()
const audioLooper = useAudioLooperStore()
const storyflow = useStoryflowStore()

const title = computed(() => {
  const key = NAV_LABEL_KEYS[route.path]
  if (key) return t(key)
  if (route.path.startsWith('/shorts')) return t('nav.shorts')
  return (route.meta.title as string) || 'Ribo Studio'
})
const showNewProject = computed(() =>
  route.name === 'shorts' ||
  route.name === 'screensaver' ||
  route.name === 'thumbnails' ||
  route.name === 'upscale' ||
  route.name === 'looper' ||
  route.name === 'storyflow',
)

function startNewProject(): void {
  if (route.name === 'shorts') {
    if (loadShortsMode() === 'image-motion') void imageMotion.newProject()
    else void project.newProject()
  }
  else if (route.name === 'screensaver') void screensaver.newProject()
  else if (route.name === 'thumbnails') void thumbnail.newProject()
  else if (route.name === 'upscale') void upscaler.newProject()
  else if (route.name === 'looper') audioLooper.newProject()
  else if (route.name === 'storyflow') void storyflow.newProject()
}

const emit = defineEmits<{ openNav: [trigger: HTMLElement] }>()
</script>

<template>
  <header class="studio-shell flex h-16 shrink-0 items-center gap-3 border-b border-white/5 px-4">
    <button
      class="btn p-0 size-8 cursor-pointer xl:hidden"
      type="button"
      :aria-label="t('layout.openNav')"
      @click="emit('openNav', $event.currentTarget as HTMLElement)"
    >
      <Menu :size="20" />
    </button>
    <h1 class="min-w-0 truncate text-lg font-bold tracking-tight text-zinc-200">
      {{ title }}
    </h1>
    <button
      v-if="showNewProject"
      class="btn btn-ghost shrink-0 cursor-pointer"
      type="button"
      @click="startNewProject()"
    >
      <FilePlus :size="16" />
      <span class="hidden sm:inline">{{ t('common.newProject') }}</span>
    </button>
    <div class="ms-auto flex items-center gap-1 sm:gap-2">
      <AppThemeToggle />
      <AppTempStorageButton />
      <AppNotifications />
      <button
        class="focus-ring inline-flex cursor-pointer items-center gap-2 rounded-sm text-xs font-semibold"
        type="button"
        :aria-label="t('layout.refreshRenderer')"
        @click="platform.refreshServer()"
      >
        <CircleCheck v-if="platform.serverOnline" class="text-emerald-400" :size="16" />
        <CircleAlert v-else class="text-red-300" :size="16" />
        <span class="hidden sm:inline" :class="platform.serverOnline ? 'text-emerald-400' : 'text-red-300'">
          {{ platform.serverOnline ? t('layout.online') : t('layout.offline') }}
        </span>
      </button>
    </div>
  </header>
</template>
