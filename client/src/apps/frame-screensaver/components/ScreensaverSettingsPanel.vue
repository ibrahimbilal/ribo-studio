<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { computed } from 'vue'
import { Eye, RotateCcw, SquareSplitHorizontal } from '@/lib/riboIcons'
import { ADJUSTMENT_FIELDS } from '@shared/screensaverAdjust'
import { DURATION_PRESETS, SCREENSAVER_OUTPUTS } from '@shared/screensaver'
import {
  SUBSCRIBE_ANIMATION_DURATION_SEC,
  SUBSCRIBE_ANIMATION_FPS,
  SUBSCRIBE_ANIMATION_POSITIONS,
  SUBSCRIBE_ANIMATION_STYLES,
  SUBSCRIBE_CHANNEL_CARD_THEMES,
  SUBSCRIBE_REPEAT_UNITS,
  MAX_SUBSCRIBE_EDGE_DISTANCE,
  MIN_SUBSCRIBE_EDGE_DISTANCE,
  MIN_SUBSCRIBE_SIZE_PERCENT,
  MAX_SUBSCRIBE_SIZE_PERCENT,
  MIN_SUBSCRIBE_REPEAT_EVERY_VALUE,
  MAX_SUBSCRIBE_REPEAT_EVERY_VALUE_HOURS,
  MAX_SUBSCRIBE_REPEAT_EVERY_VALUE_MINUTES,
  defaultSubscribeSizePercent,
  type SubscribeAnimationStyle,
  type SubscribeRepeatUnit,
} from '@shared/screensaverSubscribeAnimation'
import ColorField from '../../../components/ColorField.vue'
import AdvancedAudioControls from '../../../components/audio/AdvancedAudioControls.vue'
import ScreensaverSoundEffectsFields from './ScreensaverSoundEffectsFields.vue'
import AudioFileField from '../../../components/audio/AudioFileField.vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import AppFramePickerList from '../../../components/studio/AppFramePickerList.vue'
import YoutubeChannelSelector from '../../../components/YoutubeChannelSelector.vue'
import AppRadio from '../../../components/studio/AppRadio.vue'
import AppSettingsTabs from '../../../components/studio/AppSettingsTabs.vue'
import type { SettingsTabItem } from '../../../components/studio/AppSettingsTabs.vue'
import SliderField from '../../../components/SliderField.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { useScreensaverStore } from '../stores/screensaver'
import { useGlobalSettingsStore } from '../../../stores/globalSettings'
import type { SubscribeAnimationPosition } from '@shared/screensaverSubscribeAnimation'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'
import { DURATION_PRESET_I18N } from '../lib/durationPresetI18n'
import { SUBSCRIBE_STYLE_I18N } from '../lib/subscribeStyleI18n'

const store = useScreensaverStore()
const globalSettings = useGlobalSettingsStore()
const { t } = useI18n()

defineProps<{
  inspectorTabs: SettingsTabItem<'content' | 'output' | 'sound' | 'style'>[]
}>()

const POSITION_I18N: Record<SubscribeAnimationPosition, string> = {
  'bottom-left': 'settings.subscribe.positions.bottomLeft',
  'bottom-center': 'settings.subscribe.positions.bottomCenter',
  'bottom-right': 'settings.subscribe.positions.bottomRight',
}

function positionLabel(position: SubscribeAnimationPosition): string {
  return t(S(POSITION_I18N[position]))
}

function adjustmentLabel(key: (typeof ADJUSTMENT_FIELDS)[number]['key']): string {
  return t(S(`settings.adjustments.fields.${key}`))
}

function durationPresetLabel(seconds: number, fallback: string): string {
  const path = DURATION_PRESET_I18N[seconds]
  return path ? t(S(path)) : fallback
}

const durationPresetOptions = computed(() => [
  ...DURATION_PRESETS.map((preset) => ({
    value: String(preset.seconds),
    label: durationPresetLabel(preset.seconds, preset.label),
  })),
  { value: 'custom', label: t(S('settings.duration.customMinutes')) },
])

function onDurationPresetKey(key: string) {
  if (key === 'custom') {
    store.setCustomDurationMinutes(customMinutes.value)
    return
  }
  const preset = DURATION_PRESETS.find((item) => String(item.seconds) === key)
  if (preset) store.setDurationPreset(String(preset.seconds), preset.seconds)
}

function onSubscribeStyleChange(styleId: string) {
  const style = styleId as SubscribeAnimationStyle
  store.replaceSubscribeAnimation({
    style,
    sizePercent: defaultSubscribeSizePercent(style),
    edgeDistance: 0,
  })
}

const subscribeStyleOptions = computed(() =>
  SUBSCRIBE_ANIMATION_STYLES.map((item) => ({
    value: item.id,
    label: t(S(SUBSCRIBE_STYLE_I18N[item.id])),
  })),
)

const subscribeThemeOptions = computed(() =>
  SUBSCRIBE_CHANNEL_CARD_THEMES.map((item) => ({
    value: item,
    label: item === 'light' ? t(S('settings.subscribe.themeLight')) : t(S('settings.subscribe.themeDark')),
  })),
)

const subscribeRepeatUnitOptions = computed(() =>
  SUBSCRIBE_REPEAT_UNITS.map((unit) => ({ value: unit, label: repeatUnitLabel(unit) })),
)

const subscribePositionOptions = computed(() =>
  SUBSCRIBE_ANIMATION_POSITIONS.map((item) => ({ value: item, label: positionLabel(item) })),
)

const screensaverOutputOptions = computed(() =>
  SCREENSAVER_OUTPUTS.map((output) => ({
    value: `${output.width}x${output.height}`,
    label: output.label,
  })),
)

const screensaverFpsOptions = computed(() =>
  fpsOptions.value.map((rate) => ({
    value: String(rate),
    label: t(S('settings.output.fpsOption'), { fps: rate }),
  })),
)

const screensaverFitOptions = computed(() => [
  { value: 'contain', label: t(S('settings.output.fitContain')) },
  { value: 'cover', label: t(S('settings.output.fitCover')) },
  { value: 'blur', label: t(S('settings.output.fitBlur')) },
])

const audioModeOptions = computed(() => [
  { value: 'none', label: t(S('settings.audio.none')) },
  {
    value: 'source',
    label: t(S('settings.audio.source')),
    disabled: !store.hasAudio,
  },
  { value: 'upload', label: t(S('settings.audio.upload')) },
])

const backgroundModeOptions = computed(() => [
  { value: 'color', label: t(S('settings.background.color')) },
  { value: 'black', label: t(S('settings.background.black')) },
  { value: 'white', label: t(S('settings.background.white')) },
  { value: 'blur', label: t(S('settings.background.blur')) },
  { value: 'transparent', label: t(S('settings.background.transparent')) },
])

const screensaverResolutionKey = computed(
  () => `${store.outputWidth}x${store.outputHeight}`,
)

function onScreensaverResolutionKey(key: string) {
  const [w, h] = key.split('x').map(Number)
  if (w && h) store.setResolution(w, h)
}

function onBackgroundModeChange(mode: string) {
  store.composition.background.mode = mode as typeof store.composition.background.mode
  store.commitComposition()
}

function repeatUnitLabel(unit: SubscribeRepeatUnit): string {
  if (unit === 'minutes') return t(S('settings.subscribe.repeatUnitMinutes'))
  if (unit === 'hours') return t(S('settings.subscribe.repeatUnitHours'))
  return t(S('settings.subscribe.repeatUnitOff'))
}

const repeatEveryMax = computed(() =>
  store.subscribeAnimation.repeatEveryUnit === 'hours'
    ? MAX_SUBSCRIBE_REPEAT_EVERY_VALUE_HOURS
    : MAX_SUBSCRIBE_REPEAT_EVERY_VALUE_MINUTES,
)

function onSubscribeRepeatUnitChange(unit: string) {
  store.replaceSubscribeAnimation({ repeatEveryUnit: unit as SubscribeRepeatUnit })
}

function onSubscribeChannelSelect(channelId: string) {
  const id = channelId.trim()
  if (!id) return
  void store.selectSubscribeChannel(id)
}

const customMinutes = defineModel<number>('customMinutes', { default: 60 })
const fpsOptions = computed(() =>
  store.effectiveRenderingMode === 'optimized-cfr' ? store.SCREENSAVER_CFR_FPS : store.SCREENSAVER_FPS,
)

function onFrameSelect(frameId: string): void {
  store.selectFrame(frameId)
}

function onFrameClearSelection(frameId: string): void {
  if (store.composition.frameId !== frameId) return
  store.selectFrame(frameId)
}

function onAudioFiles(files: File[]) {
  const file = files[0]
  if (file) void store.setAudioFile(file)
}

function openGlobalOutputSettings(): void {
  globalSettings.openModal('export')
}

function openGlobalCacheSettings(): void {
  globalSettings.openModal('storage')
}

function openChannelIntegrations(): void {
  globalSettings.openModal('integrations')
}

function setPixelValue(key: 'x' | 'y' | 'width' | 'height', value: number) {
  if (!Number.isFinite(value)) return
  const next = { ...store.composition }
  if (key === 'x') next.x = value / store.outputWidth
  if (key === 'y') next.y = value / store.outputHeight
  if (key === 'width') next.width = value / store.outputWidth
  if (key === 'height') next.height = value / store.outputHeight
  store.replaceComposition(next)
  store.commitComposition()
}

function setRotation(value: number) {
  if (!Number.isFinite(value)) return
  store.replaceComposition({ ...store.composition, rotation: value })
  store.commitComposition()
}

function setOpacityPercent(value: number) {
  if (!Number.isFinite(value)) return
  store.replaceComposition({ ...store.composition, opacity: value / 100 })
  store.commitComposition()
}

function toggleFlip(key: 'flipH' | 'flipV') {
  store.replaceComposition({ ...store.composition, [key]: !store.composition[key] })
  store.commitComposition()
}

function resetOne(key: (typeof ADJUSTMENT_FIELDS)[number]['key']) {
  store.composition.adjustments[key] = 0
  store.commitComposition()
}

function onCustomMinutes() {
  store.setCustomDurationMinutes(customMinutes.value)
}

</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="shrink-0 border-b border-line px-4 pb-0 pt-4 lg:border-b-0 lg:pb-3">
      <h2 class="text-sm font-bold text-ink">{{ t(S('settings.title')) }}</h2>
      <AppSettingsTabs v-model="store.settingsInspector" :items="inspectorTabs" variant="bar" />
    </div>
    <div class="min-h-0 min-w-0 flex-1 overflow-y-auto">
      <Transition name="settings-pane" mode="out-in">
        <div :key="store.settingsInspector">
          <SettingsAccordion v-show="store.settingsInspector === 'content'" :title="t(S('settings.subscribe.accordion'))" :open="true">
            <div class="flex items-center justify-between gap-3">
              <span class="text-sm">{{ t(S('settings.subscribe.enable')) }}</span>
              <ToggleSwitch
                :model-value="store.subscribeAnimation.enabled"
                :aria-label="t(S('settings.subscribe.enableAria'))"
                @update:model-value="(value) => store.replaceSubscribeAnimation({ enabled: value })"
              />
            </div>
            <p class="mt-1 text-xs text-zinc-500">
              {{
                t(S('settings.subscribe.hint'), {
                  fps: SUBSCRIBE_ANIMATION_FPS,
                  seconds: SUBSCRIBE_ANIMATION_DURATION_SEC,
                })
              }}
            </p>
            <div
              class="settings-reveal"
              :class="{ 'is-open': store.subscribeAnimation.enabled }"
              :inert="!store.subscribeAnimation.enabled"
            >
              <div class="settings-reveal__inner">
                <div class="space-y-0 pt-3">
                  <label class="block text-xs text-zinc-500">{{ t(S('settings.subscribe.style')) }}</label>
                  <StudioSelect
                    :model-value="store.subscribeAnimation.style"
                    :options="subscribeStyleOptions"
                    trigger-class="field mt-1 w-full"
                    :aria-label="t(S('settings.subscribe.style'))"
                    @update:model-value="onSubscribeStyleChange"
                  />
                  <div
                    class="settings-reveal"
                    :class="{ 'is-open': store.subscribeAnimation.style === 'channel-card' }"
                    :inert="store.subscribeAnimation.style !== 'channel-card'"
                  >
                    <div class="settings-reveal__inner">
                      <div class="pt-3">
                        <label class="block text-xs text-zinc-500">{{ t(S('settings.subscribe.channelCardTheme')) }}</label>
                        <StudioSelect
                          :model-value="store.subscribeAnimation.channelCardTheme"
                          :options="subscribeThemeOptions"
                          trigger-class="field mt-1 w-full"
                          :aria-label="t(S('settings.subscribe.channelCardTheme'))"
                          @update:model-value="
                            store.replaceSubscribeAnimation({ channelCardTheme: $event as typeof store.subscribeAnimation.channelCardTheme })
                          "
                        />
                        <label class="mt-3 block text-xs text-zinc-500">{{ t(S('settings.subscribe.channel')) }}</label>
                        <YoutubeChannelSelector
                          class="mt-1"
                          :model-value="store.subscribeAnimation.channelId"
                          @update:model-value="onSubscribeChannelSelect"
                          @manage="openChannelIntegrations"
                        />
                      </div>
                    </div>
                  </div>
                  <label class="mt-3 block text-xs text-zinc-500">{{ t(S('settings.subscribe.startSec')) }}</label>
                  <StudioNumberField
                    class="mt-1 w-full"
                    :model-value="store.subscribeAnimation.startSec"
                    :min="0"
                    :max="Math.max(0, store.durationSeconds - SUBSCRIBE_ANIMATION_DURATION_SEC)"
                    :step="1"
                    :aria-label="t(S('settings.subscribe.startSec'))"
                    @update:model-value="store.replaceSubscribeAnimation({ startSec: $event })"
                  />
                  <label class="mt-3 block text-xs text-zinc-500">{{ t(S('settings.subscribe.repeatEvery')) }}</label>
                  <div class="mt-1 flex gap-2">
                    <div class="min-w-0 flex-1">
                      <StudioSelect
                        :model-value="store.subscribeAnimation.repeatEveryUnit"
                        :options="subscribeRepeatUnitOptions"
                        trigger-class="field w-full min-w-0"
                        :aria-label="t(S('settings.subscribe.repeatEvery'))"
                        @update:model-value="onSubscribeRepeatUnitChange"
                      />
                    </div>
                    <StudioNumberField
                      v-if="store.subscribeAnimation.repeatEveryUnit !== 'off'"
                      class="w-28 shrink-0"
                      :model-value="store.subscribeAnimation.repeatEveryValue"
                      :min="MIN_SUBSCRIBE_REPEAT_EVERY_VALUE"
                      :max="repeatEveryMax"
                      :step="1"
                      :aria-label="t(S('settings.subscribe.repeatEvery'))"
                      @update:model-value="store.replaceSubscribeAnimation({ repeatEveryValue: $event })"
                    />
                  </div>
                  <p class="mt-1 text-xs text-zinc-500">{{ t(S('settings.subscribe.repeatEveryHint')) }}</p>
                  <label class="mt-3 block text-xs text-zinc-500">{{ t(S('settings.subscribe.position')) }}</label>
                  <StudioSelect
                    :model-value="store.subscribeAnimation.position"
                    :options="subscribePositionOptions"
                    trigger-class="field mt-1 w-full"
                    :aria-label="t(S('settings.subscribe.position'))"
                    @update:model-value="
                      store.replaceSubscribeAnimation({ position: $event as typeof store.subscribeAnimation.position })
                    "
                  />
                  <SliderField
                    class="mt-3"
                    :label="t(S('settings.subscribe.size'))"
                    :min="MIN_SUBSCRIBE_SIZE_PERCENT"
                    :max="MAX_SUBSCRIBE_SIZE_PERCENT"
                    :step="1"
                    :model-value="store.subscribeAnimation.sizePercent"
                    @update:model-value="(v) => store.replaceSubscribeAnimation({ sizePercent: v })"
                  />
                  <SliderField
                    class="mt-3"
                    :label="t(S('settings.subscribe.edgeDistance'))"
                    :min="MIN_SUBSCRIBE_EDGE_DISTANCE"
                    :max="MAX_SUBSCRIBE_EDGE_DISTANCE"
                    :step="4"
                    :model-value="store.subscribeAnimation.edgeDistance"
                    @update:model-value="(v) => store.replaceSubscribeAnimation({ edgeDistance: v })"
                  />
                  <p class="mt-1 text-xs text-zinc-500">{{ t(S('settings.subscribe.edgeHint')) }}</p>
                  <div class="mt-3 flex items-center justify-between gap-3">
                    <span class="text-sm">{{ t(S('settings.subscribe.previewOnCanvas')) }}</span>
                    <ToggleSwitch
                      :model-value="store.subscribeAnimation.previewOnCanvas"
                      :aria-label="t(S('settings.subscribe.previewOnCanvasAria'))"
                      @update:model-value="(value) => store.replaceSubscribeAnimation({ previewOnCanvas: value })"
                    />
                  </div>
                  <p class="mt-1 text-xs text-zinc-500">{{ t(S('settings.subscribe.previewOnCanvasHint')) }}</p>
                  <p class="mt-3 text-xs text-zinc-500">
                    {{ t(S('settings.subscribe.cacheHintBefore')) }}
                    <Button variant="link" class="h-auto min-h-0 p-0 font-semibold text-brand underline-offset-2" type="button" @click="openGlobalCacheSettings">
                      {{ t(S('settings.subscribe.cacheHintLink')) }}
                    </Button>{{ t(S('settings.subscribe.cacheHintAfter')) }}
                  </p>
                </div>
              </div>
            </div>
          </SettingsAccordion>
          <SettingsAccordion v-show="store.settingsInspector === 'content'" :title="t(S('settings.frames.accordion'))" :open="false">
            <AppFramePickerList
              :selected-frame-id="store.composition.frameId"
              :uploaded-frames="store.frames"
              :uploading="store.frameUploading"
              @select="onFrameSelect"
              @clear-selection="onFrameClearSelection"
              @remove-uploaded="(id) => void store.removeFrame(id)"
              @upload="(files) => void store.uploadFrames(files)"
            />
          </SettingsAccordion>

          <SettingsAccordion v-show="store.settingsInspector === 'output'" :title="t(S('settings.duration.accordion'))" :open="true">
            <StudioSelect
              :model-value="store.durationPresetKey"
              :options="durationPresetOptions"
              trigger-class="field w-full"
              :aria-label="t(S('settings.duration.accordion'))"
              @update:model-value="onDurationPresetKey"
            />
            <div class="mt-3 space-y-1">
              <label class="text-xs text-zinc-500">{{ t(S('settings.duration.customMinutes')) }}</label>
              <div class="flex gap-2">
                <StudioNumberField v-model="customMinutes" class="min-w-0 flex-1" :min="5" :max="600" :step="1" :aria-label="t(S('settings.duration.customMinutes'))" />
                <Button variant="ghost" type="button" @click="onCustomMinutes">{{ t('common.apply') }}</Button>
              </div>
              <p class="text-xs text-zinc-500">{{ t(S('settings.duration.output'), { label: store.durationLabel }) }}</p>
            </div>
          </SettingsAccordion>

          <SettingsAccordion v-show="store.settingsInspector === 'output'" :title="t(S('settings.output.accordion'))" :open="false">
            <label class="text-xs text-zinc-500">{{ t(S('settings.output.resolution')) }}</label>
            <StudioSelect
              :model-value="screensaverResolutionKey"
              :options="screensaverOutputOptions"
              trigger-class="field mt-1 w-full"
              :aria-label="t(S('settings.output.resolution'))"
              @update:model-value="onScreensaverResolutionKey"
            />
            <label class="mb-0 block text-xs text-zinc-500">{{ t(S('settings.output.frameRate')) }}</label>
            <StudioSelect
              :model-value="String(store.fps)"
              :options="screensaverFpsOptions"
              trigger-class="field mt-1 mb-0 w-full"
              :aria-label="t(S('settings.output.frameRate'))"
              @update:model-value="store.fps = Number($event)"
            />
            <p class="mt-1 text-xs text-zinc-500">
              {{
                store.effectiveRenderingMode === 'optimized-cfr'
                  ? t(S('settings.output.cfrHint'))
                  : t(S('settings.output.vfrHint'))
              }}
            </p>
            <label class="mt-3 mb-0 block text-xs text-zinc-500">{{ t(S('settings.output.fit')) }}</label>
            <StudioSelect
              :model-value="store.fit"
              :options="screensaverFitOptions"
              trigger-class="field mt-1 w-full"
              :aria-label="t(S('settings.output.fit'))"
              @update:model-value="store.setFit($event as 'contain' | 'cover' | 'blur')"
            />

            <p class="text-xs text-zinc-500">
              {{ t(S('settings.output.globalHintBefore')) }}
              <Button variant="link" class="h-auto min-h-0 p-0 font-semibold text-brand underline-offset-2" type="button" @click="openGlobalOutputSettings">
                {{ t(S('settings.output.globalHintLink')) }}
              </Button>{{ t(S('settings.output.globalHintAfter')) }}
            </p>
          </SettingsAccordion>

          <SettingsAccordion v-show="store.settingsInspector === 'output'" :title="t(S('settings.mode.accordion'))" :open="false">
            <div class="space-y-2" role="radiogroup" :aria-label="t(S('settings.mode.groupAria'))">
              <label class="flex cursor-pointer items-center gap-2.5 text-sm">
                <AppRadio v-model="store.mode" name="screensaver-mode" value="static" :aria-label="t(S('settings.mode.staticArt'))" />
                {{ t(S('settings.mode.staticArtLabel')) }}
              </label>
              <label class="flex cursor-pointer items-center gap-2.5 text-sm">
                <AppRadio v-model="store.mode" name="screensaver-mode" value="loop" :aria-label="t(S('settings.mode.loopingVideo'))" />
                {{ t(S('settings.mode.loopingVideoLabel')) }}
              </label>
            </div>
          </SettingsAccordion>

          <SettingsAccordion v-show="store.settingsInspector === 'output'" v-if="store.mode === 'loop'" :title="t(S('settings.loop.accordion'))">
            <div class="space-y-2" role="radiogroup" :aria-label="t(S('settings.loop.groupAria'))">
              <label class="flex cursor-pointer items-center gap-2.5 text-sm">
                <AppRadio v-model="store.loopType" name="screensaver-loop-type" value="hard" :aria-label="t(S('settings.loop.hardAria'))" />
                {{ t(S('settings.loop.hard')) }}
              </label>
              <label class="flex cursor-pointer items-center gap-2.5 text-sm">
                <AppRadio
                  v-model="store.loopType"
                  name="screensaver-loop-type"
                  value="smooth"
                  :aria-label="t(S('settings.loop.smoothAria'))"
                />
                {{ t(S('settings.loop.smooth')) }}
              </label>
            </div>
            <SliderField
              v-if="store.loopType === 'smooth'"
              class="mt-3"
              :label="t(S('settings.loop.crossfade'))"
              :min="0.25"
              :max="5"
              :step="0.25"
              :model-value="store.crossfadeSeconds"
              @update:model-value="(v) => (store.crossfadeSeconds = v)"
            />
          </SettingsAccordion>

          <SettingsAccordion v-show="store.settingsInspector === 'sound'" :title="t(S('settings.audio.accordion'))" :open="true">
            <StudioSelect
              v-model="store.audioMode"
              :options="audioModeOptions"
              trigger-class="field w-full"
              :aria-label="t(S('settings.audio.accordion'))"
            />
            <AudioFileField
              v-if="store.audioMode === 'upload'"
              class="mt-3"
              :hide-status="!store.showAudioStatusBox"
              :file-name="store.audioFileName"
              :file-size="store.audioFileSize"
              :preview-url="store.audioUrl"
              :status="store.audioAvailability"
              :progress="store.audioUploadProgress"
              :error="store.audioError"
              accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
              formats="MP3, WAV, FLAC, M4A, AAC, OGG"
              :label="t(S('settings.audio.dropAudio'))"
              :drop-label="t(S('settings.audio.dropToUpload'))"
              :replace-label="t(S('settings.audio.dropNewAudio'))"
              :replace-drop-label="t(S('settings.audio.dropToReplace'))"
              :background-audio-label="t(S('settings.audio.upload'))"
              :remove-audio-label="t(S('settings.audio.removeAudio'))"
              @files="onAudioFiles"
              @clear="store.clearAudio()"
            />
            <AdvancedAudioControls
              v-if="store.audioMode !== 'none'"
              class="mt-3"
              v-model:volume="store.audioVolume"
              v-model:fade-in="store.audioFadeIn"
              v-model:fade-out="store.audioFadeOut"
              v-model:loop="store.loopAudio"
              :show-volume="false"
              volume-as-percent
              :volume-label="t(S('settings.audio.volume'))"
              :fade-in-label="t(S('settings.audio.fadeIn'))"
              :fade-out-label="t(S('settings.audio.fadeOut'))"
              :loop-label="t(S('settings.audio.loopBackground'))"
            />
          </SettingsAccordion>

          <ScreensaverSoundEffectsFields />

          <SettingsAccordion v-show="store.settingsInspector === 'style'" :title="t(S('settings.adjustments.accordion'))">
            <div
              @pointerdown="store.setPreviewInteracting(true)"
              @pointerup="store.setPreviewInteracting(false)"
              @pointerleave="store.setPreviewInteracting(false)"
              @pointercancel="store.setPreviewInteracting(false)"
            >
            <div class="mb-2 flex gap-2">
              <Button
                variant="ghost"
                class="px-2 py-1"
                type="button"
                :aria-label="t(S('settings.adjustments.resetAllAria'))"
                :title="t(S('settings.adjustments.resetAll'))"
                @click="store.resetAdjustments()"
              >
                <RotateCcw :size="16" />
              </Button>
              <Button
                class="px-2 py-1"
                :variant="store.compareAdjustments ? 'default' : 'ghost'"
                type="button"
                :aria-label="store.compareAdjustments ? t(S('settings.adjustments.showingOriginalAria')) : t(S('settings.adjustments.beforeAfterAria'))"
                :title="store.compareAdjustments ? t(S('settings.adjustments.showingOriginal')) : t(S('settings.adjustments.beforeAfter'))"
                @click="store.compareAdjustments = !store.compareAdjustments"
              >
                <Eye v-if="store.compareAdjustments" :size="16" />
                <SquareSplitHorizontal v-else :size="16" />
              </Button>
            </div>
            <div v-for="field in ADJUSTMENT_FIELDS" :key="field.key" class="flex items-center gap-2">
              <SliderField
                class="flex-1"
                :label="adjustmentLabel(field.key)"
                :min="field.min"
                :max="field.max"
                :step="1"
                :model-value="store.composition.adjustments[field.key]"
                @update:model-value="(value) => (store.composition.adjustments[field.key] = value)"
                @change="store.commitComposition()"
              />
              <Button
                variant="ghost"
                class="mt-4 shrink-0 px-2 py-1"
                type="button"
                :aria-label="t(S('settings.adjustments.resetField'), { label: adjustmentLabel(field.key) })"
                :title="t(S('settings.adjustments.resetField'), { label: adjustmentLabel(field.key) })"
                @click="resetOne(field.key)"
              >
                <RotateCcw :size="16" />
              </Button>
            </div>
            </div>
          </SettingsAccordion>

          <SettingsAccordion v-show="store.settingsInspector === 'style'" :title="t(S('settings.background.accordion'))">
            <StudioSelect
              :model-value="store.composition.background.mode"
              :options="backgroundModeOptions"
              trigger-class="field w-full"
              :aria-label="t(S('settings.background.accordion'))"
              @update:model-value="onBackgroundModeChange"
            />
            <ColorField
              v-if="store.composition.background.mode === 'color' || store.composition.background.mode === 'transparent'"
              class="mt-2"
              :model-value="store.composition.background.color"
              :label="t(S('settings.background.colorLabel'))"
              :show-swatches="false"
              @update:model-value="
                (value) => {
                  store.composition.background.color = value
                  store.backgroundColor = value
                  store.commitComposition()
                }
              "
            />
            <SliderField
              v-if="store.composition.background.mode === 'blur'"
              class="mt-2"
              :label="t(S('settings.background.blurStrength'))"
              :min="0"
              :max="100"
              :step="1"
              :model-value="store.composition.background.blur"
              @update:model-value="(value) => (store.composition.background.blur = value)"
              @change="store.commitComposition()"
            />
            <p class="mt-2 text-xs text-zinc-500">{{ t(S('settings.background.mp4Hint')) }}</p>
          </SettingsAccordion>

          <SettingsAccordion v-show="store.settingsInspector === 'style'" :title="t(S('settings.transform.accordion'))">
            <div class="grid grid-cols-2 gap-2">
              <label class="block text-xs text-zinc-500">
                {{ t(S('settings.transform.x')) }}
                <StudioNumberField
                  class="mt-1 w-full"
                  :model-value="Math.round(store.composition.x * store.outputWidth)"
                  :aria-label="t(S('settings.transform.x'))"
                  @update:model-value="setPixelValue('x', $event)"
                />
              </label>
              <label class="block text-xs text-zinc-500">
                {{ t(S('settings.transform.y')) }}
                <StudioNumberField
                  class="mt-1 w-full"
                  :model-value="Math.round(store.composition.y * store.outputHeight)"
                  :aria-label="t(S('settings.transform.y'))"
                  @update:model-value="setPixelValue('y', $event)"
                />
              </label>
              <label class="block text-xs text-zinc-500">
                {{ t(S('settings.transform.width')) }}
                <StudioNumberField
                  class="mt-1 w-full"
                  :model-value="Math.round(store.composition.width * store.outputWidth)"
                  :min="2"
                  :aria-label="t(S('settings.transform.width'))"
                  @update:model-value="setPixelValue('width', $event)"
                />
              </label>
              <label class="block text-xs text-zinc-500">
                {{ t(S('settings.transform.height')) }}
                <StudioNumberField
                  class="mt-1 w-full"
                  :model-value="Math.round(store.composition.height * store.outputHeight)"
                  :min="2"
                  :aria-label="t(S('settings.transform.height'))"
                  @update:model-value="setPixelValue('height', $event)"
                />
              </label>
              <label class="block text-xs text-zinc-500">
                {{ t(S('settings.transform.rotation')) }}
                <StudioNumberField
                  class="mt-1 w-full"
                  :model-value="store.composition.rotation"
                  :min="-180"
                  :max="180"
                  :step="0.1"
                  :aria-label="t(S('settings.transform.rotation'))"
                  @update:model-value="setRotation"
                />
              </label>
              <label class="block text-xs text-zinc-500">
                {{ t(S('settings.transform.opacity')) }}
                <StudioNumberField
                  class="mt-1 w-full"
                  :model-value="Math.round(store.composition.opacity * 100)"
                  :min="0"
                  :max="100"
                  :aria-label="t(S('settings.transform.opacity'))"
                  @update:model-value="setOpacityPercent"
                />
              </label>
            </div>
            <div class="mt-2 grid grid-cols-2 gap-2">
              <Button :variant="store.composition.flipH ? 'default' : 'outline'" type="button" @click="toggleFlip('flipH')">{{ t(S('settings.transform.flipH')) }}</Button>
              <Button :variant="store.composition.flipV ? 'default' : 'outline'" type="button" @click="toggleFlip('flipV')">{{ t(S('settings.transform.flipV')) }}</Button>
            </div>
          </SettingsAccordion>

          <p class="px-4 pb-4 mt-3 text-xs text-zinc-500">
            {{ t(S('settings.sizeEstimate'), { gb: (store.sizeEstimate / (1024 * 1024 * 1024)).toFixed(2) }) }}
          </p>
        </div>
      </Transition>
    </div>
  </div>
</template>
