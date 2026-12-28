import type { ElementVisualState } from '@shared/storyflowAnimationTimeline'
import type { StoryflowIconElement } from '@shared/storyflowProject'
import type { StoryflowElementShadow } from '@shared/storyflowVisualCommon'
import {
  extractStoryflowIconStrokePaths,
  parseStoryflowIconViewBox,
  type StoryflowIconViewBox,
} from '@shared/storyflowIconSvg'
import { storyflowContentAlignOffset } from '@shared/storyflowLayout'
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
  const offsetX = storyflowContentAlignOffset(boxW, size, element.alignH)
  const offsetY = storyflowContentAlignOffset(boxH, size, element.alignV)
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
