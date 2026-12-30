import type { ElementVisualState } from './storyflowAnimationTimeline'
import { exportElementPaint } from './storyflowExportPaint'
import type { StoryflowTextElement } from './storyflowProject'
import {
  storyflowTextIsRtl,
  storyflowTextShadowPaintColor,
  storyflowTextUsesSplitAnimation,
} from './storyflowTextStyle'
import {
  computeStoryflowTextUnitStates,
  type StoryflowTextMeasure,
  type StoryflowTextUnitPaint,
} from './storyflowTextUnits'

export type { StoryflowTextMeasure, StoryflowTextUnitPaint } from './storyflowTextUnits'
export { computeStoryflowTextUnitStates, splitStoryflowTextUnits, storyflowSeededRandom } from './storyflowTextUnits'

/** Horizontal anchor for a full line (matches legacy export `fillText` positions). */
export function storyflowTextLineAnchorX(
  element: StoryflowTextElement,
  boxWidth: number,
  layoutScale: number,
): number {
  const padding = 4 * layoutScale
  const align = element.textAlign
  if (align === 'center') return boxWidth / 2
  if (align === 'right') return boxWidth - padding
  return padding
}

export interface StoryflowTextExportPaintOptions {
  width: number
  height: number
  layoutScale: number
  sceneTimeSec: number
  sceneDurationSec: number
  measure: StoryflowTextMeasure
}

function configureTextContext(
  ctx: CanvasRenderingContext2D,
  element: StoryflowTextElement,
  layoutScale: number,
): void {
  const fontSize = Math.max(1, element.fontSize * layoutScale)
  ctx.fillStyle = element.color
  ctx.font = `${element.fontWeight} ${fontSize}px ${element.fontFamily}`
  ctx.textBaseline = 'middle'
  const align = element.textAlign
  ctx.textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'
}

function applyTextShadow(
  ctx: CanvasRenderingContext2D,
  element: StoryflowTextElement,
  layoutScale: number,
): void {
  const shadow = element.textShadow
  if (!shadow?.enabled) return
  ctx.shadowColor = storyflowTextShadowPaintColor(shadow)
  ctx.shadowBlur = shadow.blur * layoutScale
  ctx.shadowOffsetX = shadow.offsetX * layoutScale
  ctx.shadowOffsetY = shadow.offsetY * layoutScale
}

function clearTextShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
}

function unitTextWidth(ctx: CanvasRenderingContext2D, text: string): number {
  return ctx.measureText(text).width
}

function unitMotionPivotX(
  element: StoryflowTextElement,
  unit: StoryflowTextUnitPaint,
  ctx: CanvasRenderingContext2D,
): number {
  const w = unitTextWidth(ctx, unit.text)
  if (element.textAlign === 'center') return unit.x + w / 2
  if (element.textAlign === 'right') return unit.x + w
  return unit.x
}

function drawUnitText(
  ctx: CanvasRenderingContext2D,
  element: StoryflowTextElement,
  unit: StoryflowTextUnitPaint,
  boxWidth: number,
  boxHeight: number,
  layoutScale: number,
  withShadow: boolean,
): void {
  if (unit.hidden || unit.opacity <= 0.0001) return
  const stroke = element.textStroke

  ctx.save()
  ctx.textAlign = 'left'
  ctx.globalAlpha = unit.opacity * ctx.globalAlpha
  const w = boxWidth
  const h = boxHeight
  const cx = unitMotionPivotX(element, unit, ctx)
  const cy = unit.y
  ctx.translate(cx + unit.translateX * w, cy + unit.translateY * h)
  ctx.scale(unit.scale, unit.scale)
  ctx.translate(-cx, -cy)

  if (stroke?.enabled && stroke.width > 0) {
    ctx.lineJoin = 'round'
    ctx.lineWidth = stroke.width * layoutScale
    ctx.strokeStyle = stroke.color
    clearTextShadow(ctx)
    ctx.strokeText(unit.text, unit.x, unit.y)
  }

  if (withShadow) applyTextShadow(ctx, element, layoutScale)
  ctx.fillText(unit.text, unit.x, unit.y)
  clearTextShadow(ctx)
  ctx.restore()
}

/**
 * Paints a StoryFlow text element for MP4 export (canvas 2D).
 * Entrance/exit motion is per-unit when {@link StoryflowTextElement.textAnimation.splitBy} is not `none`.
 */
/** Element box transform during export when per-unit text animation is active. */
export function storyflowTextElementWrapperPaint(
  element: StoryflowTextElement,
  visualState: ElementVisualState,
): ReturnType<typeof exportElementPaint> {
  if (element.textAnimation && storyflowTextUsesSplitAnimation(element.textAnimation)) {
    const paint = exportElementPaint(visualState, element.opacity)
    return {
      opacity: paint.opacity,
      translateX: 0,
      translateY: 0,
      scale: 1,
    }
  }
  return exportElementPaint(visualState, element.opacity)
}

export function paintStoryflowTextForExport(
  ctx: CanvasRenderingContext2D,
  element: StoryflowTextElement,
  visualState: ElementVisualState,
  options: StoryflowTextExportPaintOptions,
): void {
  const { width, height, layoutScale, sceneTimeSec, sceneDurationSec, measure } = options
  const anim = element.textAnimation
  const usesSplit = anim ? storyflowTextUsesSplitAnimation(anim) : false

  configureTextContext(ctx, element, layoutScale)
  const padding = 4 * layoutScale

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()

  if (!usesSplit) {
    const fontSize = Math.max(1, element.fontSize * layoutScale)
    const lineHeight = fontSize * 1.2
    const lines = element.content.split(/\r?\n/)
    const blockHeight = lines.length * lineHeight
    let textY = height / 2 - blockHeight / 2 + lineHeight / 2
    const align = element.textAlign
    const textX = align === 'center' ? width / 2 : align === 'right' ? width - padding : padding
    const maxTextWidth = Math.max(0, width - padding * 2)
    const direction = ctx.direction
    if (storyflowTextIsRtl(element.content)) {
      ctx.direction = 'rtl'
    }

    for (const line of lines) {
      ctx.save()
      if (element.textStroke?.enabled && element.textStroke.width > 0) {
        ctx.lineJoin = 'round'
        ctx.lineWidth = element.textStroke.width * layoutScale
        ctx.strokeStyle = element.textStroke.color
        clearTextShadow(ctx)
        ctx.strokeText(line, textX, textY, maxTextWidth)
      }
      const shadowOn = element.textShadow?.enabled === true
      if (shadowOn) applyTextShadow(ctx, element, layoutScale)
      ctx.fillText(line, textX, textY, maxTextWidth)
      clearTextShadow(ctx)
      ctx.restore()
      textY += lineHeight
    }
    ctx.direction = direction
    ctx.restore()
    return
  }

  const result = computeStoryflowTextUnitStates(element, sceneTimeSec, sceneDurationSec, {
    width,
    height,
    layoutScale,
    measure,
  })
  ctx.direction = result.direction

  const shadowOn = element.textShadow?.enabled === true
  for (const unit of result.units) {
    drawUnitText(ctx, element, unit, width, height, layoutScale, shadowOn)
  }

  ctx.restore()
}

/** @internal Hook for tests to observe canvas state after painting. */
export function applyStoryflowTextShadowForExport(
  ctx: CanvasRenderingContext2D,
  element: StoryflowTextElement,
  layoutScale: number,
): void {
  applyTextShadow(ctx, element, layoutScale)
}