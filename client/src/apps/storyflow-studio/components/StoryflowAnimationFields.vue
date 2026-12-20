<script setup lang="ts">
import { ANIMATION_EASING_OPTIONS } from '@shared/storyflowAnimationPresets'
import { computed } from 'vue'
import { Button } from '@/components/shadcn/button'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const store = useStoryflowStore()
const { t } = useI18n()
const el = computed(() => store.selectedElement)

function onEntranceEnabled(value: boolean): void {
  if (!el.value) return
  const patch: { enabled: boolean; startSec?: number } = { enabled: value }
  if (value && el.value.animation.entrance.startSec === 0) {
    patch.startSec = el.value.startTime
  }
  store.patchAnimationSelected({ entrance: patch })
  if (value) store.seekSceneLocal(patch.startSec ?? el.value.animation.entrance.startSec)
}

function onExitEnabled(value: boolean): void {
  if (!el.value) return
  store.patchAnimationSelected({ exit: { enabled: value } })
}

const easingOptions = computed(() =>
  ANIMATION_EASING_OPTIONS.map((ease) => ({ value: ease, label: ease })),
)
</script>

<template>
  <div v-if="el" class="w-full min-w-0">
    <SettingsAccordion :title="t('storyflow.inspector.animation.entranceTitle')" :open="true">
      <div class="space-y-3 text-sm">
        <label class="flex items-center justify-between gap-2">
          <span class="text-zinc-400">{{ t('storyflow.inspector.animation.enabled') }}</span>
          <ToggleSwitch
            :model-value="el.animation.entrance.enabled"
            @update:model-value="(v: boolean) => onEntranceEnabled(v)"
          />
        </label>
        <template v-if="el.animation.entrance.enabled">
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.startSec') }}</span>
            <StudioNumberField
              class="w-full"
              :model-value="el.animation.entrance.startSec"
              :min="0"
              :max="store.scene.durationSec"
              :step="0.1"
              :aria-label="t('storyflow.inspector.animation.startSec')"
              @update:model-value="
                store.patchAnimationSelected({
                  entrance: { startSec: $event },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.delaySec') }}</span>
            <StudioNumberField
              class="w-full"
              :model-value="el.animation.entrance.delaySec"
              :min="0"
              :step="0.1"
              :aria-label="t('storyflow.inspector.animation.delaySec')"
              @update:model-value="
                store.patchAnimationSelected({
                  entrance: { delaySec: $event },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.durationSec') }}</span>
            <StudioNumberField
              class="w-full"
              :model-value="el.animation.entrance.durationSec"
              :min="0.05"
              :step="0.05"
              :aria-label="t('storyflow.inspector.animation.durationSec')"
              @update:model-value="
                store.patchAnimationSelected({
                  entrance: { durationSec: $event },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.easing') }}</span>
            <StudioSelect
              :model-value="el.animation.entrance.easing"
              :options="easingOptions"
              trigger-class="field w-full"
              :aria-label="t('storyflow.inspector.animation.easing')"
              @update:model-value="
                store.patchAnimationSelected({
                  entrance: { easing: $event as typeof el.animation.entrance.easing },
                })
              "
            />
          </label>
        </template>
      </div>
    </SettingsAccordion>

    <SettingsAccordion :title="t('storyflow.inspector.animation.exitTitle')" :open="false">
      <div class="space-y-3 text-sm">
        <label class="flex items-center justify-between gap-2">
          <span class="text-zinc-400">{{ t('storyflow.inspector.animation.enabled') }}</span>
          <ToggleSwitch :model-value="el.animation.exit.enabled" @update:model-value="(v: boolean) => onExitEnabled(v)" />
        </label>
        <template v-if="el.animation.exit.enabled">
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.exitStartSec') }}</span>
            <StudioNumberField
              class="w-full"
              :model-value="el.animation.exit.startSec"
              :min="0"
              :max="store.scene.durationSec"
              :step="0.1"
              :aria-label="t('storyflow.inspector.animation.exitStartSec')"
              @update:model-value="
                store.patchAnimationSelected({
                  exit: { startSec: $event },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.durationSec') }}</span>
            <StudioNumberField
              class="w-full"
              :model-value="el.animation.exit.durationSec"
              :min="0.05"
              :step="0.05"
              :aria-label="t('storyflow.inspector.animation.durationSec')"
              @update:model-value="
                store.patchAnimationSelected({
                  exit: { durationSec: $event },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.easing') }}</span>
            <StudioSelect
              :model-value="el.animation.exit.easing"
              :options="easingOptions"
              trigger-class="field w-full"
              :aria-label="t('storyflow.inspector.animation.easing')"
              @update:model-value="
                store.patchAnimationSelected({
                  exit: { easing: $event as typeof el.animation.exit.easing },
                })
              "
            />
          </label>
        </template>
      </div>
    </SettingsAccordion>

    <div class="px-4 pb-4 pt-1">
      <Button variant="ghost" class="w-full" type="button" @click="store.previewSelectedElement()">
        {{ t('storyflow.preview.previewElement') }}
      </Button>
    </div>
  </div>
</template>