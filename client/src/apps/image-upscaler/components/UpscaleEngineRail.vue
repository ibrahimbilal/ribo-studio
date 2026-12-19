<script setup lang="ts">
import AppSettingsTabs from '@/components/studio/AppSettingsTabs.vue'
import { ImageUpscale, CpuAi } from '@/lib/riboIcons'
import type { UpscaleEngineId } from '@shared/imageUpscaler'
import { computed } from 'vue'
import { useI18n } from '@/i18n'
import { useImageUpscalerStore } from '../stores/imageUpscaler'

const { variant = 'responsive', railFrom = 'lg' } = defineProps<{
  variant?: 'rail' | 'bar' | 'responsive'
  railFrom?: 'lg' | 'xl'
}>()

const store = useImageUpscalerStore()
const { t } = useI18n()

const engine = computed({
  get: () => store.settings.engine,
  set: (id: UpscaleEngineId) => store.setEngine(id),
})

const ai = computed(() => store.capabilities?.engines['realesrgan-lite'] ?? null)
const aiReady = computed(() => ai.value?.available === true)
const aiUnavailableReason = computed(() => ai.value?.reason ?? t('upscaler.settings.aiLiteUnavailable'))

const engines = computed(() => [
  { id: 'lanczos3' as const, label: t('upscaler.settings.engineStandard'), icon: ImageUpscale },
  {
    id: 'realesrgan-lite' as const,
    label: t('upscaler.settings.engineAiLite'),
    icon: CpuAi,
    disabled: !aiReady.value,
    hint: aiReady.value ? undefined : aiUnavailableReason.value,
  },
])

defineOptions({ inheritAttrs: false })
</script>

<template>
  <AppSettingsTabs
    v-bind="$attrs"
    v-model="engine"
    :items="engines"
    :variant="variant"
    :rail-from="railFrom"
    :aria-label="t('upscaler.settings.engine')"
    embedded
    :embedded-grow="false"
  />
</template>