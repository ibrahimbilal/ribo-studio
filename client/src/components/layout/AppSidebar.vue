<script setup lang="ts">
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/shadcn/sidebar'
import { useSidebar } from '@/components/shadcn/sidebar/utils'
import { LayoutGrid, Settings, ShieldCheck } from '@/lib/riboIcons'
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { navItems } from '../../app/navigation'
import { useI18n } from '../../i18n'
import { formatAppVersion } from '../../lib/appVersion'
import { NAV_LABEL_KEYS } from '../../lib/navLabels'
import { useGlobalSettingsStore } from '../../stores/globalSettings'
import { ScrollArea } from '@/components/shadcn/scroll-area'

const route = useRoute()
const { t } = useI18n()
const globalSettings = useGlobalSettingsStore()
const { state } = useSidebar()

const expanded = computed(() => state.value === 'expanded')
const workspaceItems = computed(() => navItems.filter((item) => item.path === '/'))
const toolItems = computed(() => navItems.filter((item) => item.path !== '/'))
const productName = computed(() => t('shell.productName'))
const brandLead = computed(() => {
  const parts = productName.value.split(' ')
  return parts.length > 1 ? parts.slice(0, -1).join(' ') : productName.value
})
const brandTail = computed(() => {
  const parts = productName.value.split(' ')
  return parts.length > 1 ? parts[parts.length - 1] : ''
})
const versionLabel = computed(() => t('shell.productNameVersion', { version: formatAppVersion() }))
const showUiGallery = import.meta.env.DEV

function navLabel(path: string): string {
  const key = NAV_LABEL_KEYS[path]
  return key ? t(key) : path
}

function isActive(path: string): boolean {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

function navButtonClass(path: string): string {
  const base =
    'h-[43px] gap-3 rounded-[7px] text-xs hover:bg-[color-mix(in_srgb,var(--color-ink)_6%,transparent)] hover:text-ink'
  if (isActive(path)) {
    return `${base} bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] font-semibold text-brand`
  }
  return `${base} text-subtle`
}

function openSettings(): void {
  globalSettings.openModal()
}
</script>

<template>
  <Sidebar
    :collapsible="'icon'"
    class="relative z-30 border-line bg-chrome font-sans text-ink [&_[data-sidebar=sidebar]]:bg-chrome"
  >
    <SidebarHeader class="px-2 pt-6 pb-2">
      <RouterLink
        :to="{ name: 'dashboard' }"
        class="focus-ring flex items-center gap-2.5 text-[25px] font-bold leading-none tracking-[-1.3px] text-inherit"
        :class="expanded ? 'px-2' : 'justify-center px-0'"
        :aria-label="t('shell.goToDashboard')"
      >
        <img src="/logo.png" alt="" class="h-[35px] w-[33px] shrink-0 object-contain" />
        <span v-if="expanded" class="brand-name truncate">
          {{ brandLead }}<span v-if="brandTail" class="font-normal text-subtle">{{ brandTail }}</span>
        </span>
      </RouterLink>
    </SidebarHeader>

    <SidebarContent class="px-1">
      <ScrollArea class="min-h-0 flex-1">
        <nav :aria-label="t('shell.mainNav')">
          <SidebarGroup>
            <SidebarGroupLabel class="text-[9px] font-semibold uppercase tracking-[1.7px] text-subtle">
              {{ t('shell.workspace') }}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu :class="{ 'items-center': !expanded }">
                <SidebarMenuItem v-for="item in workspaceItems" :key="item.path">
                  <SidebarMenuButton
                    as-child
                    :is-active="isActive(item.path)"
                    :tooltip="expanded ? undefined : navLabel(item.path)"
                    :class="navButtonClass(item.path)"
                  >
                    <RouterLink
                      :to="item.path"
                      :aria-current="isActive(item.path) ? 'page' : undefined"
                      :aria-label="navLabel(item.path)"
                    >
                      <component :is="item.icon" :size="18" />
                      <span>{{ navLabel(item.path) }}</span>
                      <span
                        v-if="isActive(item.path) && expanded"
                        class="ms-auto size-[5px] shrink-0 rounded-full bg-current"
                      />
                    </RouterLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup class="mt-4">
            <SidebarGroupLabel class="text-[9px] font-semibold uppercase tracking-[1.7px] text-subtle">
              {{ t('shell.creativeTools') }}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu :class="{ 'items-center': !expanded }">
                <SidebarMenuItem v-for="item in toolItems" :key="item.path">
                  <SidebarMenuButton
                    as-child
                    :is-active="isActive(item.path)"
                    :tooltip="expanded ? undefined : navLabel(item.path)"
                    :class="navButtonClass(item.path)"
                  >
                    <RouterLink
                      :to="item.path"
                      :aria-current="isActive(item.path) ? 'page' : undefined"
                      :aria-label="navLabel(item.path)"
                    >
                      <component :is="item.icon" :size="18" />
                      <span>{{ navLabel(item.path) }}</span>
                      <span
                        v-if="isActive(item.path) && expanded"
                        class="ms-auto size-[5px] shrink-0 rounded-full bg-current"
                      />
                    </RouterLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </nav>
      </ScrollArea>
    </SidebarContent>

    <SidebarFooter class="px-2 pb-3">
      <div
        v-if="expanded"
        class="mb-4 rounded-[10px] border border-line bg-[linear-gradient(145deg,color-mix(in_srgb,var(--color-brand)_10%,var(--color-chrome,var(--color-app))),var(--color-chrome,var(--color-app)))] px-[13px] py-[17px]"
      >
        <ShieldCheck :size="18" class="mb-2.5 block text-brand" />
        <strong class="block text-[11px] font-semibold leading-[1.35]">{{ t('shell.localFirstTitle') }}</strong>
        <p class="mb-4 mt-[7px] text-[10px] leading-[1.8] text-subtle">{{ t('shell.localFirstBody') }}</p>
        <span class="block text-[7px] uppercase tracking-[1.2px] text-brand">{{ t('shell.madeForCreators') }}</span>
      </div>
      <SidebarMenu :class="{ 'items-center': !expanded }">
        <SidebarMenuItem v-if="showUiGallery">
          <SidebarMenuButton
            as-child
            :is-active="route.path === '/dev/shadcn'"
            :tooltip="expanded ? undefined : 'UI Gallery'"
            class="h-[43px] gap-3 rounded-[7px] text-[11px] text-subtle hover:bg-[color-mix(in_srgb,var(--color-ink)_6%,transparent)] hover:text-ink"
          >
            <RouterLink to="/dev/shadcn" aria-label="UI Gallery">
              <LayoutGrid :size="18" />
              <span>UI Gallery</span>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton
            :tooltip="expanded ? undefined : t('shell.globalSettings')"
            class="h-[43px] gap-3 rounded-[7px] text-[11px] text-subtle hover:bg-[color-mix(in_srgb,var(--color-ink)_6%,transparent)] hover:text-ink"
            @click="openSettings"
          >
            <Settings :size="18" />
            <span>{{ t('shell.globalSettings') }}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
      <p
        class="flex items-center border-t border-line pt-2 text-[9px] text-subtle"
        :class="expanded ? '' : 'justify-center'"
      >
        {{ expanded ? versionLabel : formatAppVersion() }}
      </p>
    </SidebarFooter>
  </Sidebar>
</template>