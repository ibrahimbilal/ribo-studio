<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import type { Component } from 'vue'
import { computed } from 'vue'
import { OUTPUTS, FRAME_RATES } from '@shared/frame'
import type { MotionEasing } from '@shared/imageMotion'
import AdvancedAudioControls from '../../../components/audio/AdvancedAudioControls.vue'
import AudioFileField from '../../../components/audio/AudioFileField.vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import SliderField from '../../../components/SliderField.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import AppSettingsTabs from '../../../components/studio/AppSettingsTabs.vue'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { ImagePlay } from '@/lib/riboIcons'
import { useGlobalSettingsStore } from '../../../stores/globalSettings'
import { useI18n } from '../../../i18n'
import { useImageMotionStore } from '../stores/imageMotion'

type ImageMotionInspectorTab = 'motion' | 'output' | 'sound'

const store = useImageMotionStore()
const globalSettings = useGlobalSettingsStore()
const { t } = useI18n()
const tab = defineModel<ImageMotionInspectorTab>({ required: true })

defineProps<{
  inspectorTabs: Array<{ id: ImageMotionInspectorTab; label: string; icon: Component }>
}>()

const selectedSegment = computed(() => store.selectedSegment)
const motion = computed(() => selectedSegment.value?.motion)
const slowMode = computed(() => motion.value?.mode === 'slow')

const zoom = computed({
  get: () => motion.value?.zoom ?? 1,
  set: (value: number) => store.patchSelectedMotion({ zoom: value }),
})
const travel = computed({
  get: () => Math.round((motion.value?.travelDistance ?? 0.3) * 100),
  set: (value: number) => store.patchSelectedMotion({ travelDistance: value / 100 }),
})
const start = computed({
  get: () => Math.round((motion.value?.startPosition ?? 0) * 100),
  set: (value: number) => store.patchSelectedMotion({ startPosition: value / 100 }),
})

const motionModeOptions = computed(() => [
  { value: 'full', label: t('imageMotion.settings.modeFull') },
  { value: 'slow', label: t('imageMotion.settings.modeSlow') },
])
const motionDirectionOptions = computed(() => [
  { value: 'rtl', label: t('imageMotion.settings.directionRtl') },
  { value: 'ltr', label: t('imageMotion.settings.directionLtr') },
])
const motionEasingOptions = computed(() => [
  { value: 'linear', label: t('imageMotion.settings.easingLinear') },
  { value: 'easeInOut', label: t('imageMotion.settings.easingEaseInOut') },
  { value: 'easeIn', label: t('imageMotion.settings.easingEaseIn') },
  { value: 'easeOut', label: t('imageMotion.settings.easingEaseOut') },
])
const transitionTypeOptions = computed(() => [
  { value: 'cut', label: t('imageMotion.settings.transitionCut') },
  { value: 'fade', label: t('imageMotion.settings.transitionFade') },
])
const outputResolutionOptions = computed(() =>
  OUTPUTS.map((out) => ({ value: `${out.width}x${out.height}`, label: out.label })),
)
const outputFpsOptions = computed(() =>
  FRAME_RATES.map((fps) => ({
    value: String(fps),
    label: t('imageMotion.settings.fpsSuffix', { fps }),
  })),
)
const videoResolutionKey = computed(
  () => `${store.video.width}x${store.video.height}`,
)

function onOutputResolutionKey(key: string) {
  const [w, h] = key.split('x').map(Number)
  if (w && h) store.setResolution(w, h)
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="shrink-0 border-b border-line px-4 pb-0 pt-4 xl:border-b-0 xl:pb-3">
      <h2 class="text-sm font-bold text-ink">{{ t('imageMotion.settings.title') }}</h2>
      <AppSettingsTabs v-model="tab" :items="inspectorTabs" variant="bar" />
    </div>
    <div class="min-h-0 min-w-0 flex-1 overflow-y-auto">
      <Transition name="settings-pane" mode="out-in">
        <div :key="tab">
          <AppEmptyState
            v-if="tab === 'motion' && !selectedSegment"
            class="px-4 py-6"
            :title="t('imageMotion.settings.selectImageTitle')"
            :text="t('imageMotion.settings.selectImageDescription')"
          >
            <template #icon><ImagePlay :size="16" /></template>
          </AppEmptyState>
          <template v-else-if="tab === 'motion' && motion">
            <SettingsAccordion :title="t('imageMotion.settings.motion')" open>
              <div class="space-y-3">
                <label class="block">
                  <span class="section-label mb-1 block">{{ t('imageMotion.settings.mode') }}</span>
                  <StudioSelect
                    :model-value="motion.mode"
                    :options="motionModeOptions"
                    trigger-class="field w-full"
                    :aria-label="t('imageMotion.settings.mode')"
                    @update:model-value="store.patchSelectedMotion({ mode: $event as 'full' | 'slow' })"
                  />
                </label>
                <label class="block">
                  <span class="section-label mb-1 block">{{ t('imageMotion.settings.direction') }}</span>
                  <StudioSelect
                    :model-value="motion.direction"
                    :options="motionDirectionOptions"
                    trigger-class="field w-full"
                    :aria-label="t('imageMotion.settings.direction')"
                    @update:model-value="store.patchSelectedMotion({ direction: $event as 'rtl' | 'ltr' })"
                  />
                </label>
                <label class="block">
                  <span class="section-label mb-1 block">{{ t('imageMotion.settings.easing') }}</span>
                  <StudioSelect
                    :model-value="motion.easing"
                    :options="motionEasingOptions"
                    trigger-class="field w-full"
                    :aria-label="t('imageMotion.settings.easing')"
                    @update:model-value="store.patchSelectedMotion({ easing: $event as MotionEasing })"
                  />
                </label>
                <SliderField v-model="zoom" :label="t('imageMotion.settings.zoom')" :min="1" :max="2" :step="0.05" suffix="×" />
                <template v-if="slowMode">
                  <SliderField v-model="travel" :label="t('imageMotion.settings.travelDistance')" :min="5" :max="100" suffix="%" />
                  <SliderField v-model="start" :label="t('imageMotion.settings.startPosition')" :min="0" :max="100" suffix="%" />
                </template>
                <Button type="button" variant="outline" class="w-full" @click="store.resetMotionDefaults()">{{ t('imageMotion.settings.resetDefaults') }}</Button>
              </div>
            </SettingsAccordion>
            <SettingsAccordion :title="t('imageMotion.settings.transitionNext')" open>
              <div class="space-y-3">
                <label class="block">
                  <span class="section-label mb-1 block">{{ t('imageMotion.settings.type') }}</span>
                  <StudioSelect
                    :model-value="selectedSegment!.transitionAfter.type"
                    :options="transitionTypeOptions"
                    trigger-class="field w-full"
                    :aria-label="t('imageMotion.settings.type')"
                    @update:model-value="store.patchSelectedTransition({ type: $event as 'cut' | 'fade' })"
                  />
                </label>
                <label v-if="selectedSegment!.transitionAfter.type === 'fade'" class="block">
                  <span class="section-label mb-1 block">{{ t('imageMotion.settings.crossfade') }}</span>
                  <StudioNumberField
                    class="w-full"
                    :model-value="selectedSegment!.transitionAfter.fadeDuration"
                    :min="0.1"
                    :max="3"
                    :step="0.1"
                    :aria-label="t('imageMotion.settings.crossfade')"
                    @update:model-value="store.patchSelectedTransition({ fadeDuration: $event })"
                  />
                </label>
              </div>
            </SettingsAccordion>
          </template>

          <SettingsAccordion v-else-if="tab === 'output'" :title="t('imageMotion.settings.video')" open>
            <div class="space-y-3">
              <label class="block">
                <span class="section-label mb-1 block">{{ t('imageMotion.settings.resolution') }}</span>
                <StudioSelect
                  :model-value="videoResolutionKey"
                  :options="outputResolutionOptions"
                  trigger-class="field w-full"
                  :aria-label="t('imageMotion.settings.resolution')"
                  @update:model-value="onOutputResolutionKey"
                />
              </label>
              <label class="block">
                <span class="section-label mb-1 block">{{ t('imageMotion.settings.frameRate') }}</span>
                <StudioSelect
                  :model-value="String(store.video.fps)"
                  :options="outputFpsOptions"
                  trigger-class="field w-full"
                  :aria-label="t('imageMotion.settings.frameRate')"
                  @update:model-value="store.setFps(Number($event))"
                />
              </label>
            </div>
          </SettingsAccordion>

          <SettingsAccordion v-else :title="t('imageMotion.settings.backgroundMusic')" open>
            <div class="space-y-3">
              <AudioFileField
                :file-name="store.musicName"
                :file-size="store.musicFileSize"
                :preview-url="store.musicUrl"
                :label="t('imageMotion.settings.dropAudio')"
                :drop-label="t('common.dropHere')"
                :replace-label="t('ranking.style.dropNewAudio')"
                :replace-drop-label="t('ranking.style.dropToReplaceAudio')"
                :background-audio-label="t('ranking.style.backgroundAudioName')"
                :remove-audio-label="t('ranking.style.removeAudio')"
                @files="(files) => void store.setMusic(files[0] ?? null)"
                @clear="void store.setMusic(null)"
              />
              <AdvancedAudioControls
                v-model:volume="store.audio.musicVolume"
                v-model:fade-in="store.audio.musicFadeIn"
                v-model:fade-out="store.audio.musicFadeOut"
                v-model:loop="store.audio.loopMusic"
                :volume-label="t('imageMotion.settings.volume')"
                :loop-label="t('imageMotion.settings.loopAudio')"
                :fade-in-label="t('imageMotion.settings.fadeIn')"
                :fade-out-label="t('imageMotion.settings.fadeOut')"
              />
            </div>
          </SettingsAccordion>
        </div>
      </Transition>
    </div>
  </div>
</template>
