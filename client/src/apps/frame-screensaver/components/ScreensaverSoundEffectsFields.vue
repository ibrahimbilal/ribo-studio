<script setup lang="ts">
import type { ScreensaverAudioLibraryItem } from '../../../lib/api'
import { listScreensaverAudioLibrary } from '../../../lib/api'
import { onMounted, ref } from 'vue'
import AudioFileField from '../../../components/audio/AudioFileField.vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import SliderField from '../../../components/SliderField.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'
import { useScreensaverStore } from '../stores/screensaver'

const store = useScreensaverStore()
const { t } = useI18n()

const library = ref<ScreensaverAudioLibraryItem[]>([])

async function loadLibrary() {
  try {
    library.value = await listScreensaverAudioLibrary()
  } catch {
    library.value = []
  }
}

function onLibraryChange(event: Event) {
  const id = (event.target as HTMLSelectElement).value
  if (!id) {
    store.clearSoundEffect()
    return
  }
  const item = library.value.find((asset) => asset.id === id)
  if (!item) return
  void store.selectSoundEffectAsset(item)
}

function onSoundFiles(files: File[]) {
  const file = files[0]
  if (file) void store.setSoundEffectFile(file).then(() => loadLibrary())
}

onMounted(() => {
  void loadLibrary()
})
</script>

<template>
  <SettingsAccordion v-show="store.settingsInspector === 'sound'" :title="t(S('settings.soundEffects.accordion'))">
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
      <div class="settings-reveal__inner">
        <div class="space-y-3 pt-3">
          <label class="block text-xs text-zinc-400">
            {{ t(S('settings.soundEffects.library')) }}
            <select class="field mt-1" :value="store.soundEffectAssetId ?? ''" @change="onLibraryChange">
              <option value="">{{ t(S('settings.soundEffects.none')) }}</option>
              <option v-if="library.length === 0" disabled value="__empty">
                {{ t(S('settings.soundEffects.libraryEmpty')) }}
              </option>
              <option v-for="item in library" :key="item.id" :value="item.id">{{ item.name }}</option>
              <option
                v-if="store.soundEffectAssetId && !library.some((item) => item.id === store.soundEffectAssetId)"
                :value="store.soundEffectAssetId"
              >
                {{ store.soundEffectFileName || store.soundEffectAssetId }}
              </option>
            </select>
          </label>
          <AudioFileField
            :file-name="store.soundEffectFileName"
            :file-size="store.soundEffectFileSize"
            :preview-url="store.soundEffectUrl"
            :status="store.soundEffectAvailability"
            :progress="store.soundEffectUploadProgress"
            :error="store.soundEffectError"
            accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
            formats="MP3, WAV, FLAC, M4A, AAC, OGG"
            :label="t(S('settings.audio.dropAudio'))"
            :drop-label="t(S('settings.audio.dropToUpload'))"
            :replace-label="t(S('settings.audio.dropNewAudio'))"
            :replace-drop-label="t(S('settings.audio.dropToReplace'))"
            :background-audio-label="t(S('settings.soundEffects.heading'))"
            :remove-audio-label="t(S('settings.audio.removeAudio'))"
            @files="onSoundFiles"
            @clear="store.clearSoundEffect()"
          />
          <SliderField
            :label="t(S('settings.soundEffects.volume'))"
            :min="0"
            :max="100"
            :step="1"
            suffix="%"
            :model-value="store.soundEffectVolume"
            @update:model-value="store.setSoundEffectVolume($event)"
          />
        </div>
      </div>
    </div>
  </SettingsAccordion>
</template>