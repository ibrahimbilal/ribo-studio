import type { StoryflowChartDatum, StoryflowChartKind } from '@shared/storyflowProject'

export const STORYFLOW_CHART_PALETTE_PRESETS: string[][] = [
  ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444'],
  ['#6366f1', '#ec4899', '#14b8a6', '#f97316'],
  ['#0ea5e9', '#8b5cf6', '#84cc16', '#e11d48'],
  ['#1f2937', '#6b7280', '#9ca3af', '#d1d5db'],
]

/** Vertical layout for progress charts (~52px per row plus title/chrome). */
export function storyflowProgressChartHeight(rowCount: number): number {
  return 48 + Math.max(1, rowCount) * 52
}

export function starterChartData(kind: StoryflowChartKind): StoryflowChartDatum[] {
  switch (kind) {
    case 'line':
      return [
        { label: 'Q1', value: 32 },
        { label: 'Q2', value: 48 },
        { label: 'Q3', value: 44 },
        { label: 'Q4', value: 62 },
      ]
    case 'pie':
    case 'donut':
      return [
        { label: 'Mobile', value: 45 },
        { label: 'Desktop', value: 35 },
        { label: 'Tablet', value: 20 },
      ]
    case 'progress':
      return [
        { label: 'Completion', value: 72 },
        { label: 'Quality', value: 45 },
      ]
    case 'bar':
    default:
      return [
        { label: 'Alpha', value: 40 },
        { label: 'Beta', value: 65 },
        { label: 'Gamma', value: 28 },
      ]
  }
}