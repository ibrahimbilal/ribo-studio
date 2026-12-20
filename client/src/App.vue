<script setup lang="ts">
import { appLanguageMeta } from '@shared/globalSettings'
import { ConfigProvider } from 'reka-ui'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { Button } from '@/components/shadcn/button'
import { X } from '@/lib/riboIcons'
import AppHeader from './components/layout/AppHeader.vue'
import AppSidebar from './components/layout/AppSidebar.vue'
import { SidebarInset, SidebarProvider } from './components/shadcn/sidebar'
import MobileNavDrawer from './components/layout/MobileNavDrawer.vue'
import { persistMainSidebarOpen, resolveMainSidebarOpen } from './lib/mainSidebarState'
import GlobalSettingsModal from './components/settings/GlobalSettingsModal.vue'
import StudioAlertHost from './components/studio/StudioAlertHost.vue'
import { resumePersistedRenderJobs } from './lib/resumePersistedRenderJobs'
import { useI18n } from './i18n'
import { useGlobalSettingsStore } from './stores/globalSettings'
import { usePlatformStore } from './stores/platform'
import { TooltipProvider } from './components/shadcn/tooltip'
import { Toaster } from './components/shadcn/sonner'
import { resolveTheme } from './lib/appearance'

const { t } = useI18n()
const platform = usePlatformStore()
const globalSettings = useGlobalSettingsStore()
const sonnerTheme = computed(() => resolveTheme(globalSettings.appearance.theme))
const route = useRoute()
const router = useRouter()
const navTrigger = ref<HTMLElement | null>(null)
const restoredLastApp = ref(false)

const sidebarOpen = ref(resolveMainSidebarOpen(route.path))

function applySidebarForPath(path: string) {
  sidebarOpen.value = resolveMainSidebarOpen(path)
}

const documentDir = computed(() => appLanguageMeta(globalSettings.general.language).dir)

router.afterEach((to) => {
  applySidebarForPath(to.path)
})

onMounted(() => {
  void router.isReady().then(() => {
    applySidebarForPath(route.path)
  })
  void globalSettings.hydrate().then(async () => {
    await router.isReady()
    await nextTick()
    maybeRestoreLastApp()
  })
  void platform.refreshServer().then(() => resumePersistedRenderJobs())
})

watch(
  () => route.path,
  (path) => {
    if (path !== '/') globalSettings.rememberAppPath(path)
  },
  { immediate: true },
)

function onSidebarOpenUpdate(open: boolean) {
  sidebarOpen.value = open
  persistMainSidebarOpen(route.path, open)
  platform.syncMainSidebarOpen(open)
}

function maybeRestoreLastApp(): void {
  if (restoredLastApp.value) return
  restoredLastApp.value = true
  if (!globalSettings.general.rememberLastApp) return
  if (route.path !== '/') return
  const last = globalSettings.general.lastAppPath
  if (!last || last === '/') return
  void router.replace(last)
}

function onOpenNav(trigger: HTMLElement) {
  navTrigger.value = trigger
  platform.openMobileNav()
}

function onCloseNav() {
  platform.closeMobileNav()
  navTrigger.value = null
}
</script>

<template>
  <ConfigProvider :dir="documentDir">
    <TooltipProvider>
      <SidebarProvider
        :open="sidebarOpen"
        class="studio-shell h-[100dvh] min-h-0 overflow-hidden text-ink"
        @update:open="onSidebarOpenUpdate"
        :style="{
          '--sidebar-width': '13.875rem',
          '--sidebar-width-icon': '3.75rem',
        }"
      >
        <AppSidebar />
        <SidebarInset class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <AppHeader @open-nav="onOpenNav" />
          <div class="relative min-h-0 flex-1 overflow-hidden">
            <div class="relative h-full min-h-0 w-full">
              <RouterView v-slot="{ Component }">
                <Transition name="page" mode="out-in">
                  <component :is="Component" v-if="Component" :key="route.path" class="h-full" />
                </Transition>
              </RouterView>
            </div>
            <!-- Export status overlay target — must not share `main` with RouterView (Teleport + transition caused insertBefore errors). -->
            <div id="export-status-portal" class="pointer-events-none absolute inset-0 z-30" />
          </div>
        </SidebarInset>
        <MobileNavDrawer :open="platform.mobileNavOpen" :trigger="navTrigger" @close="onCloseNav" />
        <GlobalSettingsModal />
        <StudioAlertHost />
        <Toaster class="pointer-events-auto" position="top-center" :theme="sonnerTheme" />
        <div class="pointer-events-none fixed end-4 bottom-6 z-40 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-2">
          <div
            v-for="item in platform.toasts"
            :key="item.id"
            class="toast"
            :class="item.tone === 'error' ? 'toast-error' : item.tone === 'success' ? 'toast-success' : undefined"
          >
            <div class="flex items-start gap-3">
              <p class="flex-1">{{ item.text }}</p>
              <Button variant="ghost" size="icon-sm" class="text-zinc-400" type="button" :aria-label="t('layout.dismiss')" @click="platform.dismissToast(item.id)">
                <X :size="16" />
              </Button>
            </div>
          </div>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  </ConfigProvider>
</template>
