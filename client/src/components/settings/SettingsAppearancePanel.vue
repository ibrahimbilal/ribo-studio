<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { computed } from 'vue'
import { ACCENT_PALETTES } from '@shared/appearanceTokens'
import type { AccentColorId, InterfaceDensity, ThemePreference } from '@shared/globalSettings'
import ToggleSwitch from '../ToggleSwitch.vue'
import { useI18n } from '../../i18n'
import { useGlobalSettingsStore } from '../../stores/globalSettings'
import SettingsRow from './SettingsRow.vue'

const store = useGlobalSettingsStore()
const { t } = useI18n()

const themes = computed(() => [
  { id: 'light' as const, label: t('appearance.themeLight'), hint: t('appearance.themeLightHint') },
  { id: 'dark' as const, label: t('appearance.themeDark'), hint: t('appearance.themeDarkHint') },
  { id: 'system' as const, label: t('appearance.themeSystem'), hint: t('appearance.themeSystemHint') },
])

const themePreviewClass: Record<ThemePreference, string> = {
  light: 'bg-[linear-gradient(135deg,#f4f4f5_55%,#ffffff_55%)]',
  dark: 'bg-[linear-gradient(135deg,#101114_55%,#16181d_55%)]',
  system: 'bg-[linear-gradient(90deg,#101114_50%,#f4f4f5_50%)]',
}

const densities = computed(() => [
  { id: 'comfortable' as const, label: t('appearance.densityComfortable') },
  { id: 'compact' as const, label: t('appearance.densityCompact') },
])

function setTheme(theme: ThemePreference): void {
  store.patchAppearance({ theme })
}

function setAccent(accent: AccentColorId): void {
  store.patchAppearance({ accent })
}

function setDensity(density: InterfaceDensity): void {
  store.patchAppearance({ density })
}
</script>

<template>
  <div>
    <h3 class="section-label">{{ t('appearance.section') }}</h3>
    <p class="mb-3 text-xs text-zinc-500">
      {{ t('appearance.intro') }}
    </p>

    <SettingsRow :label="t('appearance.theme')" :hint="t('appearance.themeHint')">
      <div
        class="grid w-full max-w-[22rem] grid-cols-3 gap-2"
        role="radiogroup"
        :aria-label="t('appearance.theme')"
      >
        <Button
          v-for="item in themes"
          :key="item.id"
          variant="ghost"
          type="button"
          class="flex h-auto flex-col justify-start gap-1 rounded-[0.55rem] border border-line bg-inset p-[0.45rem] text-start whitespace-normal"
          :class="
            store.appearance.theme === item.id
              ? 'border-brand shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-brand)_40%,transparent)]'
              : undefined
          "
          :aria-checked="store.appearance.theme === item.id"
          role="radio"
          @click="setTheme(item.id)"
        >
          <span
            class="block w-full h-9 rounded-[0.35rem] border border-line"
            :class="themePreviewClass[item.id]"
            aria-hidden="true"
          />
          <span class="text-xs font-[650] text-ink">{{ item.label }}</span>
          <span class="text-[0.65rem] text-faint">{{ item.hint }}</span>
        </Button>
      </div>
    </SettingsRow>

    <SettingsRow :label="t('appearance.accent')" :hint="t('appearance.accentHint')">
      <div class="flex flex-wrap justify-end gap-[0.4rem]" role="list">
        <Button
          v-for="swatch in ACCENT_PALETTES"
          :key="swatch.id"
          variant="ghost"
          size="icon"
          type="button"
          class="size-[1.55rem] rounded-full border-2 bg-[var(--swatch,var(--color-brand))] p-0 hover:bg-[var(--swatch,var(--color-brand))]"
          :class="
            store.appearance.accent === swatch.id
              ? 'border-ink shadow-[0_0_0_2px_var(--color-elevated),0_0_0_4px_var(--swatch,var(--color-brand))]'
              : 'border-transparent'
          "
          :title="swatch.label"
          :aria-label="swatch.label"
          :aria-pressed="store.appearance.accent === swatch.id"
          :style="{ '--swatch': swatch.brand }"
          @click="setAccent(swatch.id)"
        />
      </div>
    </SettingsRow>

    <SettingsRow :label="t('appearance.density')" :hint="t('appearance.densityHint')">
      <div class="flex flex-wrap gap-1">
        <Button
          v-for="item in densities"
          :key="item.id"
          type="button"
          :variant="store.appearance.density === item.id ? 'default' : 'outline'"
          @click="setDensity(item.id)"
        >
          {{ item.label }}
        </Button>
      </div>
    </SettingsRow>

    <SettingsRow
      :label="t('appearance.animations')"
      :hint="t('appearance.animationsHint')"
      :tooltip="t('appearance.animationsTooltip')"
    >
      <ToggleSwitch
        :model-value="store.appearance.interfaceAnimations"
        :aria-label="t('appearance.animations')"
        @update:model-value="store.patchAppearance({ interfaceAnimations: $event })"
      />
    </SettingsRow>

    <div class="mt-4">
      <Button variant="outline" size="lg" type="button" @click="store.resetAppearance()">
        {{ t('appearance.reset') }}
      </Button>
    </div>
  </div>
</template>