<script setup lang="ts">
import { elementVisualStateAt, type ElementVisualState } from '@shared/storyflowAnimationTimeline'
import type { StoryflowChartElement } from '@shared/storyflowProject'
import { computed } from 'vue'
import VChart from 'vue-echarts'
import {
  buildStoryflowChartOption,
  ensureStoryflowEcharts,
  storyflowChartReveal,
} from '../lib/storyflowChartEcharts'

ensureStoryflowEcharts()

const props = defineProps<{
  chart: StoryflowChartElement
  layoutScale: number
  sceneDurationSec: number
  sceneLocalTimeSec: number
  previewActive: boolean
  hoverState: ElementVisualState | null
}>()

function visualState(): ElementVisualState | null {
  if (props.hoverState) return props.hoverState
  if (!props.previewActive) return null
  return elementVisualStateAt(props.sceneLocalTimeSec, props.sceneDurationSec, props.chart)
}

const cssSize = computed(() => ({
  width: `${props.chart.width * props.layoutScale}px`,
  height: `${props.chart.height * props.layoutScale}px`,
}))

const chartOption = computed(() =>
  buildStoryflowChartOption(props.chart, storyflowChartReveal(props.chart, visualState())),
)
</script>

<template>
  <VChart
    class="pointer-events-none"
    :style="cssSize"
    :option="chartOption"
    autoresize
    :init-options="{ renderer: 'canvas' }"
  />
</template>