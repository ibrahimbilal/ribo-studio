<script setup lang="ts">
import { Settings, ShieldCheck } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { navItems } from '../../app/navigation'
import { useI18n } from '../../i18n'
import { formatAppVersion } from '../../lib/appVersion'
import { NAV_LABEL_KEYS } from '../../lib/navLabels'
import { useGlobalSettingsStore } from '../../stores/globalSettings'

const route = useRoute()
const { t } = useI18n()
const globalSettings = useGlobalSettingsStore()

const collapsed = computed(() => route.path !== '/')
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

const navItemClass =
  'nav-link focus-ring mb-1 flex h-[43px] w-full items-center gap-3 rounded-[7px] text-xs text-muted text-start whitespace-nowrap transition-colors hover:bg-[color-mix(in_srgb,var(--color-ink)_6%,transparent)] hover:text-ink'

function navLabel(path: string): string {
  const key = NAV_LABEL_KEYS[path]
  return key ? t(key) : path
}

function isActive(path: string): boolean {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

function openSettings(): void {
  globalSettings.openModal()
}
</script>

<template>
  <aside
    class="relative z-30 hidden h-full shrink-0 flex-col overflow-visible border-e border-line bg-chrome font-sans text-ink xl:flex"
    :class="collapsed ? 'w-[76px] px-[15px] pt-[29px]' : 'w-[222px] px-[17px] pt-[29px]'"
  >
    <RouterLink
      :to="{ name: 'dashboard' }"
      class="focus-ring mb-[47px] flex items-center gap-2.5 text-[25px] font-bold leading-none tracking-[-1.3px] text-inherit"
      :class="collapsed ? 'justify-center px-0' : 'px-[9px]'"
      :aria-label="t('shell.goToDashboard')"
    >
      <img src="/logo.png" alt="" class="h-[35px] w-[33px] object-contain" />
      <span v-if="!collapsed" class="brand-name">
        {{ brandLead }}<span v-if="brandTail" class="font-normal text-muted">{{ brandTail }}</span>
      </span>
    </RouterLink>

    <nav class="min-h-0 overflow-auto" :aria-label="t('shell.mainNav')">
      <p
        class="text-[9px] font-semibold uppercase tracking-[1.7px] text-muted"
        :class="collapsed ? 'mb-2 h-4 overflow-hidden p-0 text-[0]' : 'mb-3.5 ps-3'"
      >
        {{ t('shell.workspace') }}
      </p>
      <RouterLink
        v-for="item in workspaceItems"
        :key="item.path"
        :to="item.path"
        :class="[
          navItemClass,
          collapsed ? 'justify-center px-0' : 'px-3',
          isActive(item.path)
            ? 'bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] font-semibold text-brand'
            : '',
        ]"
        :aria-current="isActive(item.path) ? 'page' : undefined"
        :aria-label="navLabel(item.path)"
      >
        <component :is="item.icon" :size="18" />
        <span v-if="!collapsed">{{ navLabel(item.path) }}</span>
        <span
          v-if="isActive(item.path) && !collapsed"
          class="ms-auto size-[5px] shrink-0 rounded-full bg-current"
        />
      </RouterLink>

      <p
        class="text-[9px] font-semibold uppercase tracking-[1.7px] text-muted"
        :class="
          collapsed
            ? 'mb-2 mt-0 h-4 overflow-hidden p-0 text-[0]'
            : 'mb-[13px] mt-[33px] ps-3'
        "
      >
        {{ t('shell.creativeTools') }}
      </p>
      <RouterLink
        v-for="item in toolItems"
        :key="item.path"
        :to="item.path"
        :class="[
          navItemClass,
          collapsed ? 'justify-center px-0' : 'px-3',
          isActive(item.path)
            ? 'bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] font-semibold text-brand'
            : '',
        ]"
        :aria-current="isActive(item.path) ? 'page' : undefined"
        :aria-label="navLabel(item.path)"
      >
        <component :is="item.icon" :size="18" />
        <span v-if="!collapsed">{{ navLabel(item.path) }}</span>
        <span
          v-if="isActive(item.path) && !collapsed"
          class="ms-auto size-[5px] shrink-0 rounded-full bg-current"
        />
      </RouterLink>
    </nav>

    <div class="mt-auto pt-[65px]">
      <div
        v-if="!collapsed"
        class="mb-[23px] rounded-[10px] border border-line bg-[linear-gradient(145deg,color-mix(in_srgb,var(--color-brand)_10%,var(--color-chrome,var(--color-app))),var(--color-chrome,var(--color-app)))] px-[13px] py-[17px]"
      >
        <ShieldCheck :size="18" class="mb-2.5 block text-brand" />
        <strong class="block text-[11px] font-semibold leading-[1.35]">{{ t('shell.localFirstTitle') }}</strong>
        <p class="mb-4 mt-[7px] text-[10px] leading-[1.8] text-muted">{{ t('shell.localFirstBody') }}</p>
        <span class="block text-[7px] uppercase tracking-[1.2px] text-brand">{{ t('shell.madeForCreators') }}</span>
      </div>
      <button
        :class="[navItemClass, collapsed ? 'justify-center px-0' : 'px-3', 'cursor-pointer text-[11px]']"
        type="button"
        :aria-label="t('shell.openGlobalSettings')"
        @click="openSettings"
      >
        <Settings :size="18" />
        <span v-if="!collapsed">{{ t('shell.globalSettings') }}</span>
      </button>
    </div>

    <p
      class="mt-[18px] flex min-h-[58px] items-center border-t border-line text-[9px] text-muted"
      :class="collapsed ? 'justify-center' : ''"
    >
      {{ collapsed ? formatAppVersion() : versionLabel }}
    </p>
  </aside>
</template>