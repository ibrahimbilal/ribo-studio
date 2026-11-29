<script setup lang="ts">
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'
import { useScreensaverStore } from '../stores/screensaver'
import ScreensaverSoundEffectsLibrarySection from './sound-effects-library/ScreensaverSoundEffectsLibrarySection.vue'

const store = useScreensaverStore()
const { t } = useI18n()
</script>

<template>
  <SettingsAccordion v-show="store.settingsInspector === 'sound'" :title="t(S('settings.soundEffects.accordion'))" :open="true">
    <div class="flex items-center justify-between gap-3">
      <span class="text-sm">{{ t(S('settings.soundEffects.enable')) }}</span>
      <ToggleSwitch
        :model-value="store.soundEffectsEnabled"
        :aria-label="t(S('settings.soundEffects.enable'))"
        @update:model-value="store.setSoundEffectsEnabled"
      />
    </div>
    <p class="mt-1 text-xs text-zinc-500">{{ t(S('settings.soundEffects.hint')) }}</p>

    <div
      class="settings-reveal"
      :class="{ 'is-open': store.soundEffectsEnabled }"
      :inert="!store.soundEffectsEnabled"
    >
      <div class="settings-reveal__inner space-y-4 pt-3">
        <div class="space-y-3 border-t border-zinc-800/80 pt-4">
          <h3 class="section-label text-zinc-300">{{ t(S('settings.soundEffects.librarySection')) }}</h3>
          <p class="text-xs text-zinc-500">{{ t(S('settings.soundEffects.librarySectionHint')) }}</p>
          <ScreensaverSoundEffectsLibrarySection />
        </div>
      </div>
    </div>
  </SettingsAccordion>
</template>