<script setup lang="ts">
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/shadcn/breadcrumb'
import { Button } from '@/components/shadcn/button'
import { FilePlus, ImagePlay, ListVideo, Menu } from '@/lib/riboIcons'
import type { Component } from 'vue'
import { computed, watch } from 'vue'
import { toast } from 'vue-sonner'
import { studioConfirm } from '../../lib/studioAlert'
import { RouterLink, useRoute } from 'vue-router'
import { navItems } from '../../app/navigation'
import AppExportStatus from './AppExportStatus.vue'
import AppNotifications from './AppNotifications.vue'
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
import { shortsEditorMode } from '../../apps/image-motion-shorts/lib/shortsMode'
import { NAV_LABEL_KEYS } from '../../lib/navLabels'
import { SidebarTrigger } from '@/components/shadcn/sidebar'
import { useSidebar } from '@/components/shadcn/sidebar/utils'

const route = useRoute()
const { state: sidebarState } = useSidebar()
const { t } = useI18n()
const platform = usePlatformStore()
const project = useProjectStore()
const imageMotion = useImageMotionStore()
const screensaver = useScreensaverStore()
const thumbnail = useThumbnailStore()
const upscaler = useImageUpscalerStore()
const audioLooper = useAudioLooperStore()
const storyflow = useStoryflowStore()

const onShortsRoute = computed(() => route.name === 'shorts' || route.path.startsWith('/shorts'))

const sidebarToggleLabel = computed(() =>
  sidebarState.value === 'expanded' ? t('shell.collapseSidebar') : t('shell.expandSidebar'),
)

const title = computed(() => {
  if (onShortsRoute.value) {
    return shortsEditorMode.value === 'image-motion'
      ? t('imageMotion.shortsMode.imageMotion')
      : t('imageMotion.shortsMode.ranking')
  }
  const key = NAV_LABEL_KEYS[route.path]
  if (key) return t(key)
  const metaTitle = route.meta.title
  if (typeof metaTitle === 'string' && metaTitle) return metaTitle
  return t('shell.productName')
})

const titleIcon = computed<Component | null>(() => {
  if (onShortsRoute.value) {
    return shortsEditorMode.value === 'image-motion' ? ImagePlay : ListVideo
  }
  if (route.path === '/') return navItems.find((item) => item.path === '/')?.icon ?? null
  const app = navItems.find((item) => item.path !== '/' && route.path.startsWith(item.path))
  return app?.icon ?? null
})
const showNewProject = computed(() =>
  route.name === 'shorts' ||
  route.name === 'screensaver' ||
  route.name === 'thumbnails' ||
  route.name === 'upscale' ||
  route.name === 'looper' ||
  route.name === 'storyflow',
)

async function ensureNewProjectConfirmed(): Promise<boolean> {
  const title = t('common.newProject')
  const cancelLabel = t('common.cancel')
  const confirmLabel = t('common.confirm')

  if (route.name === 'shorts') {
    if (shortsEditorMode.value === 'image-motion') {
      if (imageMotion.segments.length === 0) return true
      return studioConfirm({
        title,
        description: t('imageMotion.toast.newProjectConfirm'),
        confirmLabel,
        cancelLabel,
      })
    }
    if (project.clips.length === 0) return true
    return studioConfirm({
      title,
      description: t('ranking.toast.newProjectConfirm'),
      confirmLabel,
      cancelLabel,
    })
  }
  if (route.name === 'storyflow') {
    if (!storyflow.hasProjectContent()) return true
    return studioConfirm({
      title,
      description: t('storyflow.newProjectConfirm'),
      confirmLabel,
      cancelLabel,
    })
  }
  if (route.name === 'upscale') {
    if (upscaler.items.length === 0 && !upscaler.jobId) return true
    return studioConfirm({
      title,
      description: t('upscaler.confirmClearQueue'),
      confirmLabel,
      cancelLabel,
      destructive: true,
    })
  }
  return true
}

async function startNewProject(): Promise<void> {
  if (!(await ensureNewProjectConfirmed())) return
  if (route.name === 'shorts') {
    if (shortsEditorMode.value === 'image-motion') void imageMotion.newProject()
    else void project.newProject()
  }
  else if (route.name === 'screensaver') void screensaver.newProject()
  else if (route.name === 'thumbnails') void thumbnail.newProject()
  else if (route.name === 'upscale') void upscaler.newProject()
  else if (route.name === 'looper') audioLooper.newProject()
  else if (route.name === 'storyflow') void storyflow.newProject()
}

const emit = defineEmits<{ openNav: [trigger: HTMLElement] }>()

const RENDERER_OFFLINE_TOAST_ID = 'ribo-renderer-offline'
const RENDERER_ONLINE_TOAST_ID = 'ribo-renderer-online'

watch(
  () => platform.serverOnline,
  (online) => {
    if (online) {
      toast.dismiss(RENDERER_OFFLINE_TOAST_ID)
      toast.success(t('layout.online'), {
        id: RENDERER_ONLINE_TOAST_ID,
        description: t('layout.rendererOnlineHint'),
        duration: 5000,
      })
      return
    }
    toast.dismiss(RENDERER_ONLINE_TOAST_ID)
    toast.error(t('layout.offline'), {
      id: RENDERER_OFFLINE_TOAST_ID,
      description: t('layout.rendererOfflineHint'),
      duration: Number.POSITIVE_INFINITY,
      action: {
        label: t('layout.refreshRenderer'),
        onClick: () => {
          void platform.refreshServer()
        },
      },
    })
  },
  { immediate: true },
)
</script>

<template>
  <header class="studio-shell flex shrink-0 items-center gap-3 border-b border-white/5 py-2 px-4">
    <Button
      class="xl:hidden"
      variant="ghost"
      size="icon-sm"
      type="button"
      :aria-label="t('layout.openNav')"
      @click="emit('openNav', $event.currentTarget as HTMLElement)"
    >
      <Menu :size="20" />
    </Button>
    <SidebarTrigger
      class="hidden shrink-0 xl:inline-flex"
      :aria-label="sidebarToggleLabel"
    />
    <Breadcrumb class="min-w-0 flex-1" :aria-label="t('shell.workspace')">
      <BreadcrumbList class="flex-nowrap text-subtle">
        <BreadcrumbItem class="hidden sm:inline-flex">
          <BreadcrumbLink as-child class="text-subtle">
            <RouterLink :to="{ name: 'dashboard' }">{{ t('shell.workspace') }}</RouterLink>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator class="hidden sm:inline-flex" />
        <BreadcrumbItem class="min-w-0">
          <BreadcrumbPage class="flex min-w-0 items-center gap-[11px] truncate font-medium text-ink">
            <component
              :is="titleIcon"
              v-if="titleIcon"
              class="shrink-0 text-brand"
              :size="14"
              aria-hidden="true"
            />
            <span class="truncate">{{ title }}</span>
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
    <Button v-if="showNewProject" variant="secondary" class="shrink-0" type="button" @click="startNewProject()">
      <FilePlus data-icon="inline-start" :size="16" />
      <span class="hidden sm:inline">{{ t('common.newProject') }}</span>
    </Button>
    <div class="ms-auto flex items-center gap-1">
      <AppExportStatus />
      <AppNotifications />
      <AppThemeToggle />
    </div>
  </header>
</template>
