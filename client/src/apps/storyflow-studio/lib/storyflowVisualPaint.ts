import type { ElementVisualState } from '@shared/storyflowAnimationTimeline'
import type { StoryflowChartElement, StoryflowIconElement } from '@shared/storyflowProject'
import type { StoryflowElementShadow } from '@shared/storyflowVisualCommon'
import {
  extractStoryflowIconStrokePaths,
  parseStoryflowIconViewBox,
  type StoryflowIconViewBox,
} from '@shared/storyflowIconSvg'
import { storyflowBuiltinIconById, storyflowBuiltinIconSvg } from './storyflowBuiltinIcons'
import { getStoryflowIconRaster } from './storyflowIconRasterCache'

export function contentRevealProgress(state: ElementVisualState, enabled: boolean): number {
  if (!enabled) return 1
  if (state.lifecycle === 'preEntrance' || state.hidden) return 0
  if (state.activeSlot === 'entrance' && state.durationSec > 0) {
    return Math.min(1, Math.max(0, state.localSec / state.durationSec))
  }
  return 1
}

function shadowPaintColor(shadow: StoryflowElementShadow): string {
  const raw = shadow.color.trim()
  const clampedOpacity = Math.min(1, Math.max(0, shadow.opacity))
  if (raw.startsWith('#')) {
    const hex = raw.slice(1)
    if (hex.length === 8) {
      const rgb = hex.slice(0, 6)
      const a = Math.round((parseInt(hex.slice(6, 8), 16) / 255) * clampedOpacity * 255)
      return `#${rgb}${a.toString(16).padStart(2, '0')}`
    }
    if (hex.length === 6) {
      const a = Math.round(clampedOpacity * 255)
      return `#${hex}${a.toString(16).padStart(2, '0')}`
    }
  }
  return raw
}

function applyShadow(ctx: CanvasRenderingContext2D, shadow: StoryflowElementShadow, scale: number): void {
  if (!shadow.enabled) return
  ctx.shadowColor = shadowPaintColor(shadow)
  ctx.shadowBlur = shadow.blur * scale
  ctx.shadowOffsetX = shadow.offsetX * scale
  ctx.shadowOffsetY = shadow.offsetY * scale
}

function clearShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shape: StoryflowIconElement['badgeShape'],
  fill: string,
  padding: number,
): void {
  if (shape === 'none') return
  const pad = Math.max(0, padding)
  const x = pad
  const y = pad
  const w = width - pad * 2
  const h = height - pad * 2
  ctx.fillStyle = fill
  ctx.beginPath()
  if (shape === 'circle') {
    ctx.ellipse(width / 2, height / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
  } else {
    const r = Math.min(24, Math.min(w, h) * 0.22)
    ctx.roundRect(x, y, w, h, r)
  }
  ctx.fill()
}

function paintIconRasterReveal(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  viewBox: StoryflowIconViewBox,
  reveal: number,
): void {
  const [minX, minY, vbWidth, vbHeight] = viewBox
  const clamped = Math.min(1, Math.max(0, reveal))
  if (clamped <= 0.001) return
  if (clamped < 0.999) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(minX, minY, vbWidth * clamped, vbHeight)
    ctx.clip()
    ctx.drawImage(image, minX, minY, vbWidth, vbHeight)
    ctx.restore()
    return
  }
  ctx.drawImage(image, minX, minY, vbWidth, vbHeight)
}

function strokePaths(
  ctx: CanvasRenderingContext2D,
  paths: string[],
  reveal: number,
  strokeWidth: number,
  color: string,
): void {
  ctx.strokeStyle = color
  ctx.lineWidth = strokeWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const clamped = Math.min(1, Math.max(0, reveal))
  for (const d of paths) {
    const path = new Path2D(d)
    if (clamped >= 0.999) {
      ctx.stroke(path)
      continue
    }
    if (clamped <= 0.001) continue
    ctx.save()
    ctx.setLineDash([1e6])
    ctx.lineDashOffset = 1e6 * (1 - clamped)
    ctx.stroke(path)
    ctx.restore()
  }
}

export function paintStoryflowIcon(
  ctx: CanvasRenderingContext2D,
  element: StoryflowIconElement,
  boxW: number,
  boxH: number,
  layoutScale: number,
  visualState: ElementVisualState | null,
): void {
  if (!storyflowBuiltinIconById(element.iconId)) return
  const svgMarkup = storyflowBuiltinIconSvg(element.iconId)
  if (!svgMarkup) return
  const viewBox = parseStoryflowIconViewBox(svgMarkup)
  const strokePathsDs = extractStoryflowIconStrokePaths(svgMarkup)
  const raster = getStoryflowIconRaster(element.iconId, element.color, element.strokeWidth)
  const reveal = visualState ? contentRevealProgress(visualState, element.drawReveal) : 1

  ctx.save()

  drawBadge(ctx, boxW, boxH, element.badgeShape, element.badgeFill, element.badgePadding * layoutScale)

  const inset = Math.min(boxW, boxH) * 0.12
  const size = Math.min(boxW, boxH) - inset * 2
  const offsetX = (boxW - size) / 2
  const offsetY = (boxH - size) / 2
  const vbSpan = Math.max(viewBox[2], viewBox[3])
  const scale = size / vbSpan
  ctx.translate(offsetX, offsetY)
  ctx.scale(scale, scale)
  ctx.translate(-viewBox[0], -viewBox[1])

  const drawVector = (): void => {
    if (strokePathsDs.length > 0) {
      if (element.shadow.enabled) {
        applyShadow(ctx, element.shadow, layoutScale)
        strokePaths(ctx, strokePathsDs, reveal, element.strokeWidth, element.color)
        clearShadow(ctx)
      }
      strokePaths(ctx, strokePathsDs, reveal, element.strokeWidth, element.color)
      return
    }
    if (!raster) return
    if (element.shadow.enabled) {
      applyShadow(ctx, element.shadow, layoutScale)
      paintIconRasterReveal(ctx, raster, viewBox, reveal)
      clearShadow(ctx)
    }
    paintIconRasterReveal(ctx, raster, viewBox, reveal)
  }

  drawVector()
  ctx.restore()
}

function chartColor(element: StoryflowChartElement, index: number): string {
  const row = element.data[index]
  if (row?.color) return row.color
  const palette = element.palette.length ? element.palette : ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444']
  return palette[index % palette.length]!
}

function drawChartTitle(ctx: CanvasRenderingContext2D, title: string, width: number, layoutScale: number): number {
  if (!title.trim()) return 8 * layoutScale
  const fontSize = Math.max(10, 14 * layoutScale)
  ctx.fillStyle = '#111827'
  ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillText(title.trim().slice(0, 80), width / 2, 0, width - 8)
  return fontSize + 10 * layoutScale
}

export function paintStoryflowChart(
  ctx: CanvasRenderingContext2D,
  element: StoryflowChartElement,
  boxW: number,
  boxH: number,
  layoutScale: number,
  visualState: ElementVisualState | null,
): void {
  const data = element.data.filter((row) => Number.isFinite(row.value))
  if (data.length === 0) return
  const reveal = visualState ? contentRevealProgress(visualState, element.animateReveal) : 1
  const top = drawChartTitle(ctx, element.title, boxW, layoutScale)
  const chartTop = top
  const chartH = Math.max(1, boxH - chartTop - 8 * layoutScale)
  const chartW = boxW
  const maxVal = Math.max(1, ...data.map((row) => row.value))

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, chartTop, chartW, chartH)
  ctx.clip()

  if (element.chartKind === 'progress') {
    const progressRows = element.data
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => Number.isFinite(row.value))
    if (progressRows.length === 0) {
      ctx.restore()
      return
    }
    const padX = 12 * layoutScale
    const trackW = chartW - padX * 2
    const labelSize = 12 * layoutScale
    const labelGap = 4 * layoutScale
    const rowCount = progressRows.length
    const rowBand = chartH / rowCount

    progressRows.forEach(({ row, index }, visualIndex) => {
      const pct = Math.min(1, row.value / 100)
      const bandTop = chartTop + visualIndex * rowBand
      const labelBlock = element.showLabels ? labelSize + labelGap : 0
      const innerH = rowBand - labelBlock
      const barH = Math.max(10 * layoutScale, Math.min(innerH * 0.55, 32 * layoutScale))
      let barY = bandTop + labelBlock + (innerH - barH) / 2

      if (element.showLabels) {
        ctx.fillStyle = '#374151'
        ctx.font = `500 ${labelSize}px Inter, system-ui, sans-serif`
        ctx.textAlign = 'left'
        ctx.textBaseline = 'top'
        ctx.fillText(
          `${row.label} · ${Math.round(pct * 100)}%`,
          padX,
          bandTop + 2 * layoutScale,
          trackW,
        )
      }

      const radius = barH / 2
      ctx.fillStyle = '#e5e7eb'
      ctx.beginPath()
      ctx.roundRect(padX, barY, trackW, barH, radius)
      ctx.fill()
      const fillW = Math.max(0, trackW * pct * reveal)
      ctx.fillStyle = chartColor(element, index)
      ctx.beginPath()
      ctx.roundRect(padX, barY, fillW, barH, radius)
      ctx.fill()
    })
    ctx.restore()
    return
  }

  if (element.chartKind === 'pie' || element.chartKind === 'donut') {
    const cx = chartW / 2
    const cy = chartTop + chartH / 2
    const radius = Math.min(chartW, chartH) * 0.38
    const inner = element.chartKind === 'donut' ? radius * 0.55 : 0
    const total = data.reduce((sum, row) => sum + row.value, 0) || 1
    let angle = -Math.PI / 2
    const sweepLimit = reveal * Math.PI * 2
    let swept = 0
    data.forEach((row, index) => {
      const slice = (row.value / total) * Math.PI * 2
      if (swept >= sweepLimit) return
      const drawSlice = Math.min(slice, sweepLimit - swept)
      ctx.fillStyle = chartColor(element, index)
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.arc(cx, cy, radius, angle, angle + drawSlice)
      ctx.closePath()
      ctx.fill()
      angle += slice
      swept += drawSlice
    })
    if (inner > 0) {
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(cx, cy, inner, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    return
  }

  const padL = 16 * layoutScale
  const padR = 12 * layoutScale
  const padB = element.showLabels ? 22 * layoutScale : 8 * layoutScale
  const innerW = chartW - padL - padR
  const innerH = chartH - padB - 4 * layoutScale
  const originY = chartTop + innerH

  if (element.showGrid) {
    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 1
    for (let i = 0; i <= 4; i += 1) {
      const y = originY - (innerH * i) / 4
      ctx.beginPath()
      ctx.moveTo(padL, y)
      ctx.lineTo(padL + innerW, y)
      ctx.stroke()
    }
  }

  if (element.chartKind === 'line') {
    const step = innerW / Math.max(1, data.length - 1)
    ctx.strokeStyle = chartColor(element, 0)
    ctx.lineWidth = 2.5 * layoutScale
    ctx.lineJoin = 'round'
    ctx.beginPath()
    data.forEach((row, index) => {
      const x = padL + step * index
      const y = originY - (row.value / maxVal) * innerH * reveal
      if (index === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    if (reveal < 1) {
      ctx.save()
      ctx.setLineDash([1e6])
      ctx.lineDashOffset = 1e6 * (1 - reveal)
    }
    ctx.stroke()
    if (reveal < 1) ctx.restore()
    data.forEach((row, index) => {
      const x = padL + step * index
      const y = originY - (row.value / maxVal) * innerH * reveal
      ctx.fillStyle = chartColor(element, index)
      ctx.beginPath()
      ctx.arc(x, y, 4 * layoutScale, 0, Math.PI * 2)
      ctx.fill()
    })
  } else {
    const barGap = 6 * layoutScale
    const barW = (innerW - barGap * (data.length - 1)) / data.length
    data.forEach((row, index) => {
      const h = (row.value / maxVal) * innerH * reveal
      const x = padL + index * (barW + barGap)
      const y = originY - h
      ctx.fillStyle = chartColor(element, index)
      ctx.beginPath()
      ctx.roundRect(x, y, barW, h, 3 * layoutScale)
      ctx.fill()
    })
  }

  if (element.showLabels) {
    ctx.fillStyle = '#6b7280'
    ctx.font = `500 ${10 * layoutScale}px Inter, system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    if (element.chartKind === 'line') {
      const step = innerW / Math.max(1, data.length - 1)
      data.forEach((row, index) => {
        const x = padL + step * index
        ctx.fillText(row.label.slice(0, 12), x, originY + 4 * layoutScale, step)
      })
    } else {
      const barGap = 6 * layoutScale
      const barW = (innerW - barGap * (data.length - 1)) / data.length
      data.forEach((row, index) => {
        const x = padL + index * (barW + barGap) + barW / 2
        ctx.fillText(row.label.slice(0, 12), x, originY + 4 * layoutScale, barW + barGap)
      })
    }
  }

  ctx.restore()
}