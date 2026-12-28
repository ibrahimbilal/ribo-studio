import type { ElementVisualState } from '@shared/storyflowAnimationTimeline'
import type { StoryflowChartElement } from '@shared/storyflowProject'
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, TitleComponent } from 'echarts/components'
import type { EChartsCoreOption } from 'echarts/core'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { contentRevealProgress } from './storyflowVisualPaint'

let echartsRegistered = false

export function ensureStoryflowEcharts(): void {
  if (echartsRegistered) return
  echarts.use([CanvasRenderer, BarChart, LineChart, PieChart, GridComponent, TitleComponent])
  echartsRegistered = true
}

function chartColor(element: StoryflowChartElement, index: number): string {
  const row = element.data[index]
  if (row?.color) return row.color
  const palette = element.palette.length ? element.palette : ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444']
  return palette[index % palette.length]!
}

function formatAxisValue(value: number): string {
  if (!Number.isFinite(value)) return ''
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

const valueAxisLabel = {
  color: '#6b7280',
  fontSize: 10,
  formatter: (value: number) => formatAxisValue(value),
}

function finiteRows(element: StoryflowChartElement): { row: (typeof element.data)[number]; index: number }[] {
  return element.data
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => Number.isFinite(row.value))
}

export function storyflowChartReveal(
  element: StoryflowChartElement,
  visualState: ElementVisualState | null,
): number {
  return visualState ? contentRevealProgress(visualState, element.animateReveal) : 1
}

export function buildStoryflowChartOption(
  element: StoryflowChartElement,
  reveal = 1,
): EChartsCoreOption {
  const rows = finiteRows(element)
  const title = element.title.trim().slice(0, 80)
  const base: EChartsCoreOption = {
    animation: false,
    backgroundColor: 'transparent',
    title: title
      ? {
          text: title,
          left: 'center',
          top: 4,
          textStyle: { color: element.titleColor, fontSize: 14, fontWeight: 600 },
        }
      : undefined,
    grid: { left: 16, right: 12, top: title ? 36 : 12, bottom: element.showLabels ? 28 : 12, containLabel: true },
  }

  if (rows.length === 0) return base

  if (element.chartKind === 'progress') {
    const labels = rows.map(({ row, index }) =>
      element.showLabels ? `${row.label} · ${Math.round(Math.min(1, row.value / 100) * reveal * 100)}%` : row.label,
    )
    return {
      ...base,
      grid: { left: 12, right: 12, top: title ? 36 : 8, bottom: 8, containLabel: true },
      xAxis: { type: 'value', max: 100, show: false, splitLine: { show: false } },
      yAxis: {
        type: 'category',
        data: labels.map((l) => l.slice(0, 40)),
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: element.showLabels
          ? { color: '#374151', fontSize: 12, fontWeight: 500 }
          : { show: false },
      },
      series: [
        {
          type: 'bar',
          data: rows.map(({ row, index }) => ({
            value: Math.min(100, Math.max(0, row.value)) * reveal,
            itemStyle: { color: chartColor(element, index), borderRadius: 999 },
          })),
          barWidth: 18,
          showBackground: true,
          backgroundStyle: { color: '#e5e7eb', borderRadius: 999 },
          label: { show: false },
        },
      ],
    }
  }

  if (element.chartKind === 'pie' || element.chartKind === 'donut') {
    const total = rows.reduce((sum, { row }) => sum + row.value, 0) || 1
    let swept = 0
    const sweepLimit = reveal * total
    const pieData = rows.map(({ row, index }) => {
      let value = row.value
      if (reveal < 1) {
        const sliceStart = swept
        swept += row.value
        if (sliceStart >= sweepLimit) value = 0
        else value = Math.min(row.value, sweepLimit - sliceStart)
      }
      return {
        name: row.label.slice(0, 24),
        value,
        itemStyle: { color: chartColor(element, index) },
      }
    })
    return {
      ...base,
      tooltip: { show: false },
      series: [
        {
          type: 'pie',
          radius: element.chartKind === 'donut' ? ['38%', '62%'] : '62%',
          center: ['50%', title ? '56%' : '50%'],
          data: pieData,
          label: element.showLabels
            ? { color: '#6b7280', fontSize: 10, formatter: '{b}' }
            : { show: false },
          labelLine: { show: element.showLabels, length: 8, length2: 6 },
        },
      ],
    }
  }

  const categories = rows.map(({ row }) => row.label.slice(0, 12))
  const values = rows.map(({ row }) => row.value * reveal)
  const colors = rows.map(({ index }) => chartColor(element, index))
  const maxVal = Math.max(1, ...rows.map(({ row }) => row.value))

  if (element.chartKind === 'line') {
    return {
      ...base,
      xAxis: {
        type: 'category',
        data: categories,
        axisLine: { lineStyle: { color: '#e5e7eb' } },
        axisTick: { show: false },
        axisLabel: element.showLabels ? { color: '#6b7280', fontSize: 10 } : { show: false },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: maxVal,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: element.showGrid, lineStyle: { color: '#e5e7eb' } },
        axisLabel: valueAxisLabel,
      },
      series: [
        {
          type: 'line',
          data: values,
          smooth: false,
          symbol: 'circle',
          symbolSize: 8,
          lineStyle: { width: 2.5, color: colors[0] },
          itemStyle: {
            color: (params: { dataIndex?: number }) => colors[params.dataIndex ?? 0] ?? colors[0],
          },
        },
      ],
    }
  }

  return {
    ...base,
    xAxis: {
      type: 'category',
      data: categories,
      axisLine: { lineStyle: { color: '#e5e7eb' } },
      axisTick: { show: false },
      axisLabel: element.showLabels ? { color: '#6b7280', fontSize: 10 } : { show: false },
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: maxVal,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: element.showGrid, lineStyle: { color: '#e5e7eb' } },
      axisLabel: valueAxisLabel,
    },
    series: [
      {
        type: 'bar',
        data: values.map((value, dataIndex) => ({
          value,
          itemStyle: { color: colors[dataIndex], borderRadius: [3, 3, 0, 0] },
        })),
        barMaxWidth: 48,
        barCategoryGap: '30%',
      },
    ],
  }
}

let chartScratchCanvas: HTMLCanvasElement | null = null
let chartScratchInstance: ReturnType<typeof echarts.init> | null = null

export function paintStoryflowChart(
  ctx: CanvasRenderingContext2D,
  element: StoryflowChartElement,
  boxW: number,
  boxH: number,
  visualState: ElementVisualState | null,
): void {
  ensureStoryflowEcharts()
  const cssW = Math.max(1, Math.round(boxW))
  const cssH = Math.max(1, Math.round(boxH))
  if (!chartScratchCanvas) chartScratchCanvas = document.createElement('canvas')
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  chartScratchCanvas.width = Math.max(1, Math.round(cssW * dpr))
  chartScratchCanvas.height = Math.max(1, Math.round(cssH * dpr))

  if (!chartScratchInstance) {
    chartScratchInstance = echarts.init(chartScratchCanvas, undefined, {
      renderer: 'canvas',
      width: cssW,
      height: cssH,
      devicePixelRatio: dpr,
    })
  } else {
    chartScratchInstance.resize({ width: cssW, height: cssH })
  }

  const reveal = storyflowChartReveal(element, visualState)
  chartScratchInstance.setOption(buildStoryflowChartOption(element, reveal), { notMerge: true, lazyUpdate: false })
  ctx.drawImage(chartScratchCanvas, 0, 0, cssW, cssH)
}