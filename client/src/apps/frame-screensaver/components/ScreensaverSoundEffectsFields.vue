<script setup lang="ts">
import type { SoundEffectLibraryEntry } from '../../../lib/api'
import { Plus } from '@lucide/vue'
import { computed, ref } from 'vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'
import { canAddSoundEffectLayer } from '../lib/soundEffectLayerRuntime'
import { useScreensaverStore } from '../stores/screensaver'
import ScreensaverSoundEffectEntry from './ScreensaverSoundEffectEntry.vue'
import ScreensaverSoundEffectsLibrarySection from './sound-effects-library/ScreensaverSoundEffectsLibrarySection.vue'

const store = useScreensaverStore()
const { t } = useI18n()

const library = ref<SoundEffectLibraryEntry[]>([])

const canAddLayer = computed(() => canAddSoundEffectLayer(store.soundEffectItems))

function onLibraryUpdated(entries: SoundEffectLibraryEntry[]) {
  library.value = entries
}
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
          <ScreensaverSoundEffectsLibrarySection @updated="onLibraryUpdated" />
        </div>

        <div class="space-y-3 border-t border-zinc-800/80 pt-4">
          <h3 class="section-label text-zinc-300">{{ t(S('settings.soundEffects.projectLayers')) }}</h3>
          <p v-if="store.soundEffectItems.length === 0" class="text-xs text-zinc-500">
            {{ t(S('settings.soundEffects.empty')) }}
          </p>
          <div v-if="store.soundEffectItems.length > 0" class="space-y-2">
            <ScreensaverSoundEffectEntry
              v-for="item in store.soundEffectItems"
              :key="item.id"
              :item="item"
              :library="library"
            />
          </div>
          <button
            type="button"
            class="btn btn-ghost w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="!canAddLayer"
            @click="store.addSoundEffectEntry()"
          >
            <Plus class="h-4 w-4" aria-hidden="true" />
            {{ t(S('settings.soundEffects.add')) }}
          </button>
          <p v-if="library.length === 0" class="text-xs text-amber-200/90">
            {{ t(S('settings.soundEffects.libraryEmpty')) }}
          </p>
        </div>
      </div>
    </div>
  </SettingsAccordion>
</template>