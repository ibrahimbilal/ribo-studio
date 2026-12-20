<script setup lang="ts">
import { ImageUpscale } from '@/lib/riboIcons'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { useI18n } from '../../../i18n'
import { useImageUpscalerStore } from '../stores/imageUpscaler'

const store = useImageUpscalerStore()
const { t } = useI18n()
</script>

<template>
  <div class="relative h-full min-h-[240px] flex items-center justify-center">
    <div class="preview-well-container absolute inset-0 opacity-40 pointer-events-none rounded-xl bg-size-[32px_32px] bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,transparent_25%,var(--background)_100%)]"></div>
    <div class="preview-well grid h-full w-full place-items-center overflow-hidden rounded-xl border border-line">
      <img
        v-if="store.selected"
        :src="store.selected.previewUrl"
        :alt="t('upscaler.preview.altTemplate', { name: store.selected.name })"
        class="max-h-full max-w-full object-contain"
      />
      <AppEmptyState
        v-else
        fill
        surface="light"
        :title="t('upscaler.preview.emptyTitle')"
        :text="t('upscaler.preview.emptyText')"
      >
        <template #icon><ImageUpscale :size="16" /></template>
      </AppEmptyState>
    </div>
  </div>
</template>
