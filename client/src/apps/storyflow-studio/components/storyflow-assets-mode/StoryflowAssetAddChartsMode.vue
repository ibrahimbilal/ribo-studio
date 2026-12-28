<script setup lang="ts">
import { STORYFLOW_CHART_KINDS, type StoryflowChartKind } from '@shared/storyflowProject'
import { Button } from '@/components/shadcn/button'
import { useI18n } from '../../../../i18n'
import { STORYFLOW_CHART_KIND_ICONS } from '../../lib/storyflowChartKindIcons'
import { useStoryflowStore } from '../../stores/storyflow'

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

function onPickChart(chartKind: StoryflowChartKind): void {
  store.addChart(chartKind)
  emit('close')
}
</script>

<template>
  <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.charts.pickHint') }}</p>
  <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
    <Button
      v-for="kind in STORYFLOW_CHART_KINDS"
      :key="kind"
      type="button"
      variant="ghost"
      class="h-auto min-h-0 flex flex-col items-center gap-1.5 py-3 text-center"
      @click="onPickChart(kind)"
    >
      <component :is="STORYFLOW_CHART_KIND_ICONS[kind]" class="size-6 shrink-0" aria-hidden="true" />
      <span class="text-sm font-semibold capitalize leading-tight">{{ t(`storyflow.charts.kind.${kind}`) }}</span>
    </Button>
  </div>
</template>