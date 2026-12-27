import type { StoryflowChartKind } from '@shared/storyflowProject'
import {
  ChartIcon,
  ChartLineIcon,
  ChartRingIcon,
  PieChartIcon,
  Loading04Icon,
} from '@hugeicons/core-free-icons'
import type { Component } from 'vue'
import { createHugeicon } from '@/lib/hugeiconsShim'

export const STORYFLOW_CHART_KIND_ICONS: Record<StoryflowChartKind, Component> = {
  bar: createHugeicon(ChartIcon, 'Chart'),
  line: createHugeicon(ChartLineIcon, 'ChartLine'),
  pie: createHugeicon(PieChartIcon, 'PieChart'),
  donut: createHugeicon(ChartRingIcon, 'ChartRing'),
  progress: createHugeicon(Loading04Icon, 'Loading04'),
}