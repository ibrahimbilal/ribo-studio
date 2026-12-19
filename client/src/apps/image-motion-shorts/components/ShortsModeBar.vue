<script setup lang="ts">
import AppSettingsTabs from '@/components/studio/AppSettingsTabs.vue'
import { ImagePlay, ListVideo } from '@/lib/riboIcons'
import { computed } from 'vue'
import { useI18n } from '@/i18n'
import type { ShortsEditorMode } from '../lib/shortsMode'

const { variant = 'responsive', railFrom = 'xl' } = defineProps<{
  variant?: 'rail' | 'bar' | 'responsive'
  railFrom?: 'lg' | 'xl'
}>()

const model = defineModel<ShortsEditorMode>({ required: true })
const { t } = useI18n()

const items = computed(() => [
  { id: 'ranking' as const, label: t('imageMotion.shortsMode.ranking'), icon: ListVideo },
  { id: 'image-motion' as const, label: t('imageMotion.shortsMode.imageMotion'), icon: ImagePlay },
])

defineOptions({ inheritAttrs: false })
</script>

<template>
  <AppSettingsTabs
    v-bind="$attrs"
    v-model="model"
    :items="items"
    :variant="variant"
    :rail-from="railFrom"
    embedded
    :embedded-grow="false"
  />
</template>