<script setup lang="ts">
import { ANIMATION_EASING_OPTIONS } from '@shared/storyflowAnimationPresets'
import { computed } from 'vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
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
            <input
              class="field w-full"
              type="number"
              min="0"
              :max="store.scene.durationSec"
              step="0.1"
              :value="el.animation.entrance.startSec"
              @input="
                store.patchAnimationSelected({
                  entrance: { startSec: Number(($event.target as HTMLInputElement).value) },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.delaySec') }}</span>
            <input
              class="field w-full"
              type="number"
              min="0"
              step="0.1"
              :value="el.animation.entrance.delaySec"
              @input="
                store.patchAnimationSelected({
                  entrance: { delaySec: Number(($event.target as HTMLInputElement).value) },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.durationSec') }}</span>
            <input
              class="field w-full"
              type="number"
              min="0.05"
              step="0.05"
              :value="el.animation.entrance.durationSec"
              @input="
                store.patchAnimationSelected({
                  entrance: { durationSec: Number(($event.target as HTMLInputElement).value) },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.easing') }}</span>
            <select
              class="field w-full"
              :value="el.animation.entrance.easing"
              @change="
                store.patchAnimationSelected({
                  entrance: { easing: ($event.target as HTMLSelectElement).value as typeof el.animation.entrance.easing },
                })
              "
            >
              <option v-for="ease in ANIMATION_EASING_OPTIONS" :key="ease" :value="ease">{{ ease }}</option>
            </select>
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
            <input
              class="field w-full"
              type="number"
              min="0"
              :max="store.scene.durationSec"
              step="0.1"
              :value="el.animation.exit.startSec"
              @input="
                store.patchAnimationSelected({
                  exit: { startSec: Number(($event.target as HTMLInputElement).value) },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.durationSec') }}</span>
            <input
              class="field w-full"
              type="number"
              min="0.05"
              step="0.05"
              :value="el.animation.exit.durationSec"
              @input="
                store.patchAnimationSelected({
                  exit: { durationSec: Number(($event.target as HTMLInputElement).value) },
                })
              "
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.animation.easing') }}</span>
            <select
              class="field w-full"
              :value="el.animation.exit.easing"
              @change="
                store.patchAnimationSelected({
                  exit: { easing: ($event.target as HTMLSelectElement).value as typeof el.animation.exit.easing },
                })
              "
            >
              <option v-for="ease in ANIMATION_EASING_OPTIONS" :key="ease" :value="ease">{{ ease }}</option>
            </select>
          </label>
        </template>
      </div>
    </SettingsAccordion>

    <div class="px-4 pb-4 pt-1">
      <button class="btn btn-ghost w-full cursor-pointer text-xs" type="button" @click="store.previewSelectedElement()">
        {{ t('storyflow.preview.previewElement') }}
      </button>
    </div>
  </div>
</template>