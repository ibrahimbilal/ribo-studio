<script setup lang="ts">
import type { Component } from 'vue'
import { computed, ref } from 'vue'
import { AUDIO_LOOPER_BITRATES, AUDIO_LOOPER_FORMATS, type AudioLooperFormat, type AudioLooperLoopMode } from '@shared/audioLooper'
import { Button } from '@/components/shadcn/button'
import SliderField from '../../../components/SliderField.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import AppSettingsTabs from '../../../components/studio/AppSettingsTabs.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import { useI18n, type MessageKey } from '../../../i18n'
import { formatDurationLabelI18n } from '../../../lib/formatDurationLabelI18n'
import { useAudioLooperStore } from '../stores/audioLooper'

type LooperInspectorTab = 'duration' | 'loop' | 'output'

const store = useAudioLooperStore()
const { t } = useI18n()
const customMinutes = ref(60)
const inspector = defineModel<LooperInspectorTab>({ required: true })

defineProps<{
  inspectorTabs: Array<{ id: LooperInspectorTab; label: string; icon: Component }>
}>()

const outputDurationLabel = computed(() => formatDurationLabelI18n(store.targetDurationSeconds, t))

const DURATION_PRESET_I18N: Record<number, MessageKey> = {
  [30 * 60]: 'looper.presets.m30',
  [60 * 60]: 'looper.presets.h1',
  [2 * 60 * 60]: 'looper.presets.h2',
  [4 * 60 * 60]: 'looper.presets.h4',
  [6 * 60 * 60]: 'looper.presets.h6',
  [8 * 60 * 60]: 'looper.presets.h8',
  [10 * 60 * 60]: 'looper.presets.h10',
  [12 * 60 * 60]: 'looper.presets.h12',
}

function presetLabel(seconds: number, fallback: string): string {
  const key = DURATION_PRESET_I18N[seconds]
  return key ? t(key) : fallback
}

const durationPresetOptions = computed(() => [
  ...store.presets.map((preset) => ({
    value: String(preset.seconds),
    label: presetLabel(preset.seconds, preset.label),
  })),
  { value: 'custom', label: t('looper.settings.customMinutes') },
])

const durationSelectKey = computed(() => {
  const key = String(store.targetDurationSeconds)
  const isPreset = store.presets.some((preset) => String(preset.seconds) === key)
  return isPreset ? key : 'custom'
})

function onDurationPresetKey(key: string): void {
  if (key === 'custom') {
    store.setCustomDurationMinutes(customMinutes.value)
    return
  }
  const seconds = Number(key)
  if (Number.isFinite(seconds)) store.setDurationPreset(seconds)
}

function onCustomMinutes(): void {
  store.setCustomDurationMinutes(customMinutes.value)
}

function setMode(mode: AudioLooperLoopMode): void {
  store.setLoopMode(mode)
}

function setFormat(value: string): void {
  store.format = value as AudioLooperFormat
}

function setBitrate(value: string): void {
  store.mp3Bitrate = Number(value) as (typeof AUDIO_LOOPER_BITRATES)[number]
}

const formatOptions = computed(() =>
  AUDIO_LOOPER_FORMATS.map((item) => ({ value: item, label: item.toUpperCase() })),
)
const mp3BitrateOptions = computed(() =>
  AUDIO_LOOPER_BITRATES.map((rate) => ({ value: String(rate), label: `${rate} kbps` })),
)
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="shrink-0 border-b border-line px-4 pb-0 pt-4 lg:border-b-0 lg:pb-3">
      <h2 class="text-sm font-bold text-ink">{{ t('looper.settings.title') }}</h2>
      <AppSettingsTabs v-model="inspector" :items="inspectorTabs" variant="bar" />
    </div>
    <div class="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-4">
      <Transition name="settings-pane" mode="out-in">
        <div v-if="inspector === 'duration'" key="duration" class="space-y-3">
          <label class="block">
            <span class="mb-1 block text-xs text-zinc-500">{{ t('looper.settings.tabDuration') }}</span>
            <StudioSelect
              :model-value="durationSelectKey"
              :options="durationPresetOptions"
              trigger-class="field w-full"
              :aria-label="t('looper.settings.tabDuration')"
              @update:model-value="onDurationPresetKey"
            />
          </label>
          <div class="space-y-1">
            <label class="text-xs text-zinc-500">{{ t('looper.settings.customMinutes') }}</label>
            <div class="flex gap-2">
              <StudioNumberField v-model="customMinutes" class="min-w-0 flex-1" :min="5" :max="600" :step="1" :aria-label="t('looper.settings.customMinutes')" />
              <Button variant="ghost" type="button" @click="onCustomMinutes">{{ t('common.apply') }}</Button>
            </div>
            <p class="text-xs text-zinc-500">{{ t('looper.settings.outputDuration', { label: outputDurationLabel }) }}</p>
          </div>
        </div>
        <div v-else-if="inspector === 'loop'" key="loop" class="space-y-3">
          <p v-if="!store.hasSource" class="text-xs text-zinc-500">{{ t('looper.settings.addAudioHint') }}</p>
          <template v-else-if="store.trackCount >= 2">
            <div class="flex items-center justify-between gap-3 text-sm text-zinc-200">
              <span :title="t('looper.settings.crossfadeTitle')">{{ t('looper.settings.crossfade') }}</span>
              <ToggleSwitch
                :model-value="store.playlistCrossfade"
                :disabled="store.readyTracks.length >= 2 && store.playlistLimit < 0.05"
                :aria-label="t('looper.settings.crossfade')"
                @update:model-value="store.setPlaylistCrossfade"
              />
            </div>
            <p v-if="store.readyTracks.length >= 2 && store.playlistLimit < 0.05" class="text-xs text-amber-300">
              {{ t('looper.settings.tracksTooShort') }}
            </p>
            <div v-if="store.playlistCrossfade">
              <SliderField
                :label="t('looper.settings.transition')"
                :model-value="store.playlistCrossfadeSeconds"
                :min="0.05"
                :max="Math.max(0.05, store.playlistLimit || 3)"
                :step="0.05"
                suffix="s"
                @update:model-value="store.playlistCrossfadeSeconds = $event"
              />
              <p class="mt-1 text-xs text-zinc-500">{{ t('looper.settings.crossfadeDefaultHint') }}</p>
            </div>
            <div class="flex items-center justify-between gap-3 text-sm text-zinc-200">
              <span :title="t('looper.settings.matchLoudnessTitle')">{{ t('looper.settings.matchLoudness') }}</span>
              <ToggleSwitch v-model="store.normalizeLoudness" :aria-label="t('looper.settings.matchLoudness')" />
            </div>
            <p v-if="store.settingsError" class="text-xs text-amber-300">{{ store.settingsError }}</p>
          </template>
          <template v-else>
            <div class="grid grid-cols-2 gap-2">
              <Button class="text-xs" :variant="store.loopMode === 'simple' ? 'default' : 'ghost'" type="button" @click="setMode('simple')">{{ t('looper.settings.simple') }}</Button>
              <Button class="text-xs" :variant="store.loopMode === 'seamless' ? 'default' : 'ghost'" type="button" :disabled="!store.seamlessAvailable" @click="setMode('seamless')">{{ t('looper.settings.seamless') }}</Button>
            </div>
            <p v-if="!store.seamlessAvailable" class="text-xs text-zinc-500">{{ t('looper.settings.seamlessUnavailable') }}</p>
            <p v-else class="text-xs text-zinc-500">{{ t('looper.settings.loopSimpleHint') }}</p>
            <SliderField
              v-if="store.loopMode === 'seamless'"
              :label="t('looper.settings.crossfade')"
              :model-value="store.crossfadeSeconds"
              :min="0.01"
              :max="store.maxCrossfade"
              :step="0.01"
              suffix="s"
              @update:model-value="store.crossfadeSeconds = $event"
            />
          </template>
          <template v-if="store.hasSource">
            <SliderField
              :label="t('looper.settings.fadeIn')"
              :model-value="store.fadeInSeconds"
              :min="0"
              :max="30"
              :step="0.1"
              suffix="s"
              @update:model-value="store.fadeInSeconds = $event"
            />
            <SliderField
              :label="t('looper.settings.fadeOut')"
              :model-value="store.fadeOutSeconds"
              :min="0"
              :max="30"
              :step="0.1"
              suffix="s"
              @update:model-value="store.fadeOutSeconds = $event"
            />
            <SliderField
              :label="t('looper.settings.volume')"
              :model-value="store.volumePercent"
              :min="0"
              :max="200"
              :step="1"
              suffix="%"
              @update:model-value="store.volumePercent = $event"
            />
          </template>
        </div>
        <div v-else key="output" class="space-y-3">
          <label class="block">
            <span class="mb-1 block text-xs text-zinc-500">{{ t('looper.settings.format') }}</span>
            <StudioSelect
              :model-value="store.format"
              :options="formatOptions"
              trigger-class="field w-full"
              :aria-label="t('looper.settings.format')"
              @update:model-value="setFormat"
            />
          </label>
          <label v-if="store.format === 'mp3'" class="block">
            <span class="mb-1 block text-xs text-zinc-500">{{ t('looper.settings.mp3Bitrate') }}</span>
            <StudioSelect
              :model-value="String(store.mp3Bitrate)"
              :options="mp3BitrateOptions"
              trigger-class="field w-full"
              :aria-label="t('looper.settings.mp3Bitrate')"
              @update:model-value="setBitrate"
            />
            <p class="mt-1 text-xs text-zinc-500">{{ store.mp3BitrateHint }}</p>
          </label>
          <p v-else-if="store.format === 'wav'" class="text-xs text-zinc-500">{{ t('looper.settings.wavHint') }}</p>
          <p v-else class="text-xs text-zinc-500">{{ t('looper.settings.flacHint') }}</p>
        </div>
      </Transition>
    </div>
  </div>
</template>