<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { computed, onMounted, ref, watch } from 'vue'
import {
  DEFAULT_FILENAME_PATTERN,
  expandFilenamePattern,
  validateFilenamePattern,
  type PreviewRendererMode,
} from '@shared/globalSettings'
import {
  SCREENSAVER_CFR_QUALITY_PRESETS,
  SCREENSAVER_PROFILES,
  SCREENSAVER_RENDER_MODES,
  type EncoderChoice,
  type ScreensaverCfrQuality,
  type ScreensaverProfile,
  type ScreensaverRenderMode,
} from '@shared/screensaver'
import StudioInput from '../studio/StudioInput.vue'
import StudioSelect from '../studio/StudioSelect.vue'
import ToggleSwitch from '../ToggleSwitch.vue'
import { useI18n } from '../../i18n'
import * as api from '../../lib/api'
import { webGl2Available } from '../../apps/frame-screensaver/lib/render/createScreensaverRenderer'
import { useGlobalSettingsStore } from '../../stores/globalSettings'
import SettingsRow from './SettingsRow.vue'

const store = useGlobalSettingsStore()
const { t } = useI18n()
const patternError = ref<string | null>(null)
const encoderOptions = ref<api.EncoderCatalog['encoders']>([])

const previewName = computed(() =>
  expandFilenamePattern(store.exportPrefs.filenamePattern || DEFAULT_FILENAME_PATTERN, {
    projectName: t('common.project'),
    appName: t('nav.screensaver'),
    date: '2026-11-16',
    time: '235900',
    resolution: '3840x2160',
    extension: 'mp4',
  }),
)

const hardwareEncoders = computed(() => encoderOptions.value.filter((item) => item.hardware && item.listed))
const selectedEncoder = computed(() => encoderOptions.value.find((item) => item.id === store.screensaver.encoder))
const renderModeDetail = computed(
  () => SCREENSAVER_RENDER_MODES.find((item) => item.id === store.screensaver.renderingMode)?.detail ?? '',
)
const qualityDetail = computed(
  () => SCREENSAVER_CFR_QUALITY_PRESETS.find((item) => item.id === store.screensaver.cfrQuality)?.detail ?? '',
)
const profileDetail = computed(
  () => SCREENSAVER_PROFILES.find((item) => item.id === store.screensaver.profile)?.detail ?? '',
)

const renderingModeOptions = computed(() =>
  SCREENSAVER_RENDER_MODES.map((item) => ({
    value: item.id,
    label: `${item.label}${item.recommended ? ` — ${t('export.recommended')}` : ` — ${t('export.legacy')}`}`,
  })),
)

const cfrQualityOptions = computed(() =>
  SCREENSAVER_CFR_QUALITY_PRESETS.map((item) => ({
    value: item.id,
    label: `${item.label}${item.id === 'balanced' ? ` — ${t('export.default')}` : ''}`,
  })),
)

const profileOptions = computed(() =>
  SCREENSAVER_PROFILES.map((item) => ({ value: item.id, label: item.label })),
)

const previewRendererOptions = computed(() => [
  { value: 'auto', label: t('export.previewAuto') },
  { value: 'webgl2', label: t('export.previewGpu'), disabled: !webGl2Available() },
  { value: 'canvas2d', label: t('export.previewCpu') },
])

const encoderSelectOptions = computed(() => [
  { value: 'auto', label: t('export.encodingAuto') },
  { value: 'cpu', label: t('export.encodingCpu') },
  ...hardwareEncoders.value.map((item) => ({
    value: item.id,
    label: `${item.label}${item.verified ? '' : ` — ${t('export.encodingUnavailable')}`}`,
    disabled: !item.verified,
  })),
])

const filenamePattern = computed({
  get: () => store.exportPrefs.filenamePattern,
  set: (value: string) => onPatternInput(value),
})

function onPatternInput(value: string): void {
  const result = validateFilenamePattern(value)
  patternError.value = result.ok ? null : result.error
  if (result.ok) store.patchExport({ filenamePattern: result.value })
}

const supportsDirectoryPicker = computed(
  () => typeof window !== 'undefined' && 'showDirectoryPicker' in window,
)

async function refreshEncoders(): Promise<void> {
  try {
    const catalog = await api.fetchEncoders()
    encoderOptions.value = catalog.encoders
  } catch {
    encoderOptions.value = []
  }
}

onMounted(() => {
  void refreshEncoders()
})

watch(
  () => store.modalOpen && store.activeCategory === 'export',
  (open) => {
    if (open) void refreshEncoders()
  },
)
</script>

<template>
  <div>
    <h3 class="section-label mb-3">{{ t('export.screensaverOutput') }}</h3>
    <p class="mb-2 text-xs text-zinc-500">
      {{ t('export.screensaverIntro') }}
    </p>
    <SettingsRow :label="t('export.renderingMode')" :hint="renderModeDetail">
      <StudioSelect
        :model-value="store.screensaver.renderingMode"
        :options="renderingModeOptions"
        :aria-label="t('export.renderingMode')"
        @update:model-value="
          store.patchScreensaver({ renderingMode: $event as ScreensaverRenderMode })
        "
      />
    </SettingsRow>
    <SettingsRow
      v-if="store.screensaver.renderingMode === 'optimized-cfr'"
      :label="t('export.quality')"
      :hint="qualityDetail"
    >
      <StudioSelect
        :model-value="store.screensaver.cfrQuality"
        :options="cfrQualityOptions"
        trigger-class="min-w-[10rem]"
        :aria-label="t('export.quality')"
        @update:model-value="store.patchScreensaver({ cfrQuality: $event as ScreensaverCfrQuality })"
      />
    </SettingsRow>
    <SettingsRow v-else :label="t('export.profile')" :hint="profileDetail">
      <StudioSelect
        :model-value="store.screensaver.profile"
        :options="profileOptions"
        trigger-class="min-w-[10rem]"
        :aria-label="t('export.profile')"
        @update:model-value="store.patchScreensaver({ profile: $event as ScreensaverProfile })"
      />
    </SettingsRow>
    <SettingsRow :label="t('export.previewRendering')" :hint="t('export.previewHint')">
      <StudioSelect
        :model-value="store.screensaver.previewRenderer"
        :options="previewRendererOptions"
        :aria-label="t('export.previewRendering')"
        @update:model-value="
          store.patchScreensaver({ previewRenderer: $event as PreviewRendererMode })
        "
      />
    </SettingsRow>
    <div class="mb-4 mt-2">
      <Button variant="ghost" type="button" @click="store.resetScreensaver()">
        {{ t('export.resetScreensaver') }}
      </Button>
    </div>

    <h3 class="section-label">{{ t('export.encoding') }}</h3>
    <p class="mb-2 text-xs text-zinc-500">
      {{ t('export.encodingIntro') }}
    </p>
    <SettingsRow
      :label="t('export.encodingMethod')"
      :hint="selectedEncoder && !selectedEncoder.verified ? selectedEncoder.detail || t('export.unavailable') : undefined"
    >
      <StudioSelect
        :model-value="store.screensaver.encoder"
        :options="encoderSelectOptions"
        :aria-label="t('export.encodingMethod')"
        @update:model-value="store.patchScreensaver({ encoder: $event as EncoderChoice })"
      />
    </SettingsRow>

    <h3 class="section-label">{{ t('export.prefs') }}</h3>
    <SettingsRow
      :label="t('export.filenamePattern')"
      :hint="t('export.filenameHint')"
      :tooltip="t('export.filenameTooltip')"
    >
      <StudioInput
        v-model="filenamePattern"
        class="min-w-[16rem]"
        :aria-label="t('export.filenamePattern')"
      />
    </SettingsRow>
    <p v-if="patternError" class="mb-2 text-xs text-amber-300">{{ patternError }}</p>
    <p class="mb-3 text-xs text-zinc-500">{{ t('export.preview') }}: {{ previewName }}</p>

    <SettingsRow :label="t('export.preventOverwrite')" :hint="t('export.preventOverwriteHint')">
      <ToggleSwitch
        :model-value="store.exportPrefs.preventOverwrite"
        :aria-label="t('export.preventOverwrite')"
        @update:model-value="store.patchExport({ preventOverwrite: $event })"
      />
    </SettingsRow>

    <SettingsRow
      :label="t('export.rememberDir')"
      :hint="t('export.rememberDirHint')"
      :tooltip="supportsDirectoryPicker ? t('export.rememberDirSupported') : t('export.rememberDirUnsupported')"
    >
      <ToggleSwitch
        :model-value="store.exportPrefs.rememberLastExportDirectory"
        :disabled="!supportsDirectoryPicker"
        :aria-label="t('export.rememberDir')"
        @update:model-value="store.patchExport({ rememberLastExportDirectory: $event })"
      />
    </SettingsRow>

    <SettingsRow
      v-if="supportsDirectoryPicker"
      :label="t('export.openFolder')"
      :hint="t('export.openFolderHint')"
    >
      <ToggleSwitch
        :model-value="store.exportPrefs.openFolderAfterExport"
        :aria-label="t('export.openFolder')"
        @update:model-value="store.patchExport({ openFolderAfterExport: $event })"
      />
    </SettingsRow>
    <SettingsRow
      v-else
      :label="t('export.openFolder')"
      :hint="t('export.openFolderUnsupported')"
    >
      <span class="text-xs text-zinc-500">{{ t('export.unavailable') }}</span>
    </SettingsRow>

    <SettingsRow :label="t('export.notifyComplete')" :hint="t('export.notifyCompleteHint')">
      <ToggleSwitch
        :model-value="store.exportPrefs.notifyOnComplete"
        :aria-label="t('export.notifyComplete')"
        @update:model-value="store.patchExport({ notifyOnComplete: $event })"
      />
    </SettingsRow>

    <SettingsRow :label="t('export.defaultDir')" :hint="t('export.defaultDirHint')">
      <span class="text-xs text-zinc-500">{{ t('export.browserDownload') }}</span>
    </SettingsRow>

    <div class="mt-4">
      <Button variant="outline" type="button" @click="store.resetExport()">
        {{ t('export.reset') }}
      </Button>
    </div>
  </div>
</template>
