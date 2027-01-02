import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { ElementVisualState } from './storyflowAnimationTimeline'
import { defaultElementAnimation } from './storyflowAnimation'
import type { StoryflowTextElement } from './storyflowProject'
import { exportElementPaint } from './storyflowExportPaint'
import {
  applyStoryflowTextShadowForExport,
  computeStoryflowTextUnitStates,
  paintStoryflowTextForExport,
  storyflowTextElementWrapperPaint,
  storyflowTextLineAnchorX,
} from './storyflowTextExportPaint'

class MockMeasure {
  measureWidth(text: string) {
    return text.length * 8
  }
}

type Matrix2d = [number, number, number, number, number, number]

function multiplyMatrix(a: Matrix2d, b: Matrix2d): Matrix2d {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ]
}

function applyMatrix(m: Matrix2d, x: number, y: number): { x: number; y: number } {
  return {
    x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5],
  }
}

function mockCtx(): CanvasRenderingContext2D & {
  fillTextCalls: Array<{ text: string; x: number; y: number; deviceX: number; deviceY: number; direction: string }>
  strokeTextCalls: Array<{ text: string; x: number; y: number }>
  shadowColor: string
  shadowBlur: number
  shadowOffsetX: number
  shadowOffsetY: number
  lineJoin: string
  lineWidth: number
  direction: string
  matrix: Matrix2d
  stack: Matrix2d[]
} {
  const state = {
    fillTextCalls: [] as Array<{
      text: string
      x: number
      y: number
      deviceX: number
      deviceY: number
      direction: string
    }>,
    strokeTextCalls: [] as Array<{ text: string; x: number; y: number }>,
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    lineJoin: 'miter',
    lineWidth: 1,
    direction: 'ltr',
    globalAlpha: 1,
    fillStyle: '#000',
    font: '',
    textBaseline: 'alphabetic',
    textAlign: 'left',
    matrix: [1, 0, 0, 1, 0, 0] as Matrix2d,
    stack: [] as Matrix2d[],
  }
  return {
    ...state,
    save() {
      state.stack.push([...state.matrix] as Matrix2d)
    },
    restore() {
      const popped = state.stack.pop()
      if (popped) state.matrix = popped
    },
    beginPath() {},
    rect() {},
    clip() {},
    translate(tx: number, ty: number) {
      state.matrix = multiplyMatrix(state.matrix, [1, 0, 0, 1, tx, ty])
    },
    rotate() {},
    scale(sx: number, sy: number) {
      state.matrix = multiplyMatrix(state.matrix, [sx, 0, 0, sy ?? sx, 0, 0])
    },
    measureText(text: string) {
      return { width: text.length * 8 }
    },
    fillText(text: string, x: number, y: number) {
      const mapped = applyMatrix(state.matrix, x, y)
      state.fillTextCalls.push({
        text,
        x,
        y,
        deviceX: mapped.x,
        deviceY: mapped.y,
        direction: state.direction,
      })
    },
    strokeText(text: string, x: number, y: number) {
      state.strokeTextCalls.push({ text, x, y })
    },
    set fillStyle(v: string) {
      state.fillStyle = v
    },
    get fillStyle() {
      return state.fillStyle
    },
    set font(v: string) {
      state.font = v
    },
    get font() {
      return state.font
    },
    set textBaseline(v: CanvasTextBaseline) {
      state.textBaseline = v
    },
    get textBaseline() {
      return state.textBaseline as CanvasTextBaseline
    },
    set textAlign(v: CanvasTextAlign) {
      state.textAlign = v
    },
    get textAlign() {
      return state.textAlign as CanvasTextAlign
    },
    set globalAlpha(v: number) {
      state.globalAlpha = v
    },
    get globalAlpha() {
      return state.globalAlpha
    },
    set shadowColor(v: string) {
      state.shadowColor = v
    },
    get shadowColor() {
      return state.shadowColor
    },
    set shadowBlur(v: number) {
      state.shadowBlur = v
    },
    get shadowBlur() {
      return state.shadowBlur
    },
    set shadowOffsetX(v: number) {
      state.shadowOffsetX = v
    },
    get shadowOffsetX() {
      return state.shadowOffsetX
    },
    set shadowOffsetY(v: number) {
      state.shadowOffsetY = v
    },
    get shadowOffsetY() {
      return state.shadowOffsetY
    },
    set lineJoin(v: CanvasLineJoin) {
      state.lineJoin = v
    },
    get lineJoin() {
      return state.lineJoin as CanvasLineJoin
    },
    set lineWidth(v: number) {
      state.lineWidth = v
    },
    get lineWidth() {
      return state.lineWidth
    },
    set direction(v: CanvasDirection) {
      state.direction = v
    },
    get direction() {
      return state.direction as CanvasDirection
    },
    set strokeStyle(_v: string) {},
    get strokeStyle() {
      return '#000'
    },
  } as unknown as CanvasRenderingContext2D & typeof state
}

function animState(presetId: string, slot: 'entrance' | 'exit', localSec: number): ElementVisualState {
  return {
    lifecycle: slot,
    activeSlot: slot,
    presetId,
    durationSec: 1,
    easing: 'ease-out',
    localSec,
    opacityMultiplier: 1,
    hidden: false,
    entranceComplete: slot === 'exit',
  }
}

function applyExportElementBoxTransform(
  ctx: ReturnType<typeof mockCtx>,
  paint: ReturnType<typeof exportElementPaint>,
  width: number,
  height: number,
): void {
  const centerX = 0 + width / 2
  const centerY = 0 + height / 2
  ctx.translate(centerX, centerY)
  ctx.translate(paint.translateX * width, paint.translateY * height)
  ctx.scale(paint.scale, paint.scale)
  ctx.translate(-width / 2, -height / 2)
}

function holdState(): ElementVisualState {
  return {
    lifecycle: 'hold',
    activeSlot: 'none',
    presetId: null,
    durationSec: 0,
    easing: 'ease',
    localSec: 0,
    opacityMultiplier: 1,
    hidden: false,
    entranceComplete: true,
  }
}

describe('storyflow text export paint', () => {
  it('paints per-letter units when split animation enabled', () => {
    const element: StoryflowTextElement = {
      id: 'tx1',
      kind: 'text',
      x: 0,
      y: 0,
      width: 300,
      height: 120,
      rotation: 0,
      opacity: 1,
      zIndex: 0,
      startTime: 0,
      endTime: 5,
      animation: defaultElementAnimation(),
      content: 'abc',
      fontFamily: 'Inter',
      fontSize: 24,
      fontWeight: 600,
      color: '#111827',
      textAlign: 'left',
      textAnimation: { splitBy: 'letter', staggerMs: 50, order: 'forward', appliesTo: 'both' },
    }
    const layout = { width: 300, height: 120, layoutScale: 1, measure: new MockMeasure() }
    const computed = computeStoryflowTextUnitStates(element, 5, 5, layout)
    assert.equal(computed.units.length, 3)

    const ctx = mockCtx()
    paintStoryflowTextForExport(ctx, element, holdState(), {
      width: 300,
      height: 120,
      layoutScale: 1,
      sceneTimeSec: 5,
      sceneDurationSec: 5,
      measure: new MockMeasure(),
    })
    assert.equal(ctx.fillTextCalls.length, 3)
  })

  it('applies shadow and stroke context props', () => {
    const element: StoryflowTextElement = {
      id: 'tx2',
      kind: 'text',
      x: 0,
      y: 0,
      width: 300,
      height: 120,
      rotation: 0,
      opacity: 1,
      zIndex: 0,
      startTime: 0,
      endTime: 5,
      animation: defaultElementAnimation(),
      content: 'Hi',
      fontFamily: 'Inter',
      fontSize: 24,
      fontWeight: 600,
      color: '#111827',
      textAlign: 'left',
      textStroke: { enabled: true, color: '#000000', width: 2 },
      textShadow: { enabled: true, color: '#000000', blur: 8, offsetX: 0, offsetY: 4, opacity: 0.6 },
    }
    const ctx = mockCtx()
    paintStoryflowTextForExport(ctx, element, holdState(), {
      width: 300,
      height: 120,
      layoutScale: 1,
      sceneTimeSec: 0,
      sceneDurationSec: 5,
      measure: new MockMeasure(),
    })
    assert.equal(ctx.strokeTextCalls.length, 1)
    assert.equal(ctx.lineJoin, 'round')
    assert.ok(ctx.lineWidth > 0)
    applyStoryflowTextShadowForExport(ctx, element, 1)
    assert.ok(ctx.shadowBlur > 0)
    assert.notEqual(ctx.shadowColor, 'transparent')
  })

  it('applies slide entrance motion once via wrapper (not inside text paint)', () => {
    const width = 400
    const height = 120
    const padding = 4
    const element: StoryflowTextElement = {
      id: 'tx-slide',
      kind: 'text',
      x: 0,
      y: 0,
      width,
      height,
      rotation: 0,
      opacity: 1,
      zIndex: 0,
      startTime: 0,
      endTime: 5,
      animation: {
        entrance: {
          enabled: true,
          presetId: 'fadeInUp',
          startSec: 0,
          durationSec: 1,
          delaySec: 0,
          easing: 'ease-out',
        },
        exit: { enabled: false, presetId: 'fadeOut', startSec: 5, durationSec: 0.5, delaySec: 0, easing: 'ease' },
      },
      content: 'Slide',
      fontFamily: 'Inter',
      fontSize: 32,
      fontWeight: 600,
      color: '#111827',
      textAlign: 'left',
    }
    const state = animState('fadeInUp', 'entrance', 0.5)
    const wrapper = storyflowTextElementWrapperPaint(element, state)
    const motion = exportElementPaint(state, 1)
    assert.equal(wrapper.translateY, motion.translateY)

    const textY = height / 2
    const textX = padding
    const ctx = mockCtx()
    applyExportElementBoxTransform(ctx, wrapper, width, height)
    paintStoryflowTextForExport(ctx, element, state, {
      width,
      height,
      layoutScale: 1,
      sceneTimeSec: 0.5,
      sceneDurationSec: 5,
      measure: new MockMeasure(),
    })
    assert.equal(ctx.fillTextCalls.length, 1)
    const deviceY = ctx.fillTextCalls[0]!.deviceY
    const expectedY = textY + motion.translateY * height
    assert.ok(Math.abs(deviceY - expectedY) < 0.01, `expected y ${expectedY}, got ${deviceY}`)
    assert.ok(
      Math.abs(deviceY - textY) > 0.05,
      'mid entrance should offset plain text from rest position exactly once',
    )
  })

  it('anchors non-split lines for left, center, and right alignments', () => {
    const width = 300
    const height = 100
    const base = {
      id: 'align',
      kind: 'text' as const,
      x: 0,
      y: 0,
      width,
      height,
      rotation: 0,
      opacity: 1,
      zIndex: 0,
      startTime: 0,
      endTime: 5,
      animation: defaultElementAnimation(),
      content: 'Line',
      fontFamily: 'Inter' as const,
      fontSize: 24,
      fontWeight: 600,
      color: '#111',
    }
    for (const textAlign of ['left', 'center', 'right'] as const) {
      const element: StoryflowTextElement = { ...base, textAlign }
      const expectedX = storyflowTextLineAnchorX(element, width, 1)
      const ctx = mockCtx()
      paintStoryflowTextForExport(ctx, element, holdState(), {
        width,
        height,
        layoutScale: 1,
        sceneTimeSec: 0,
        sceneDurationSec: 5,
        measure: new MockMeasure(),
      })
      assert.equal(ctx.fillTextCalls[0]!.x, expectedX, textAlign)
    }
  })

  it('sets rtl direction for joining-script plain text', () => {
    const element: StoryflowTextElement = {
      id: 'rtl-plain',
      kind: 'text',
      x: 0,
      y: 0,
      width: 320,
      height: 120,
      rotation: 0,
      opacity: 1,
      zIndex: 0,
      startTime: 0,
      endTime: 5,
      animation: defaultElementAnimation(),
      content: 'مرحبا',
      fontFamily: 'Inter',
      fontSize: 28,
      fontWeight: 600,
      color: '#111',
      textAlign: 'right',
    }
    const ctx = mockCtx()
    paintStoryflowTextForExport(ctx, element, holdState(), {
      width: 320,
      height: 120,
      layoutScale: 1,
      sceneTimeSec: 0,
      sceneDurationSec: 5,
      measure: new MockMeasure(),
    })
    assert.equal(ctx.fillTextCalls[0]!.direction, 'rtl')
    assert.equal(ctx.fillTextCalls[0]!.x, storyflowTextLineAnchorX(element, 320, 1))
  })

  it('lays out split units with row alignment (including rtl)', () => {
    const layout = { width: 200, height: 80, layoutScale: 1, measure: new MockMeasure() }
    const ltr = computeStoryflowTextUnitStates(
      {
        ...baseTextForAlign(),
        content: 'ab cd',
        textAlign: 'center',
        textAnimation: { splitBy: 'word', staggerMs: 50, order: 'forward', appliesTo: 'both' },
      },
      5,
      5,
      layout,
    )
    assert.ok(ltr.units[0]!.x > 4)

    const rtl = computeStoryflowTextUnitStates(
      {
        ...baseTextForAlign(),
        content: 'مرحبا بالعالم',
        textAlign: 'right',
        textAnimation: { splitBy: 'word', staggerMs: 50, order: 'forward', appliesTo: 'both' },
      },
      5,
      5,
      layout,
    )
    assert.equal(rtl.direction, 'rtl')
    assert.ok(rtl.units[0]!.x > 4)
  })
})

function baseTextForAlign(): StoryflowTextElement {
  return {
    id: 'align-split',
    kind: 'text',
    x: 0,
    y: 0,
    width: 200,
    height: 80,
    rotation: 0,
    opacity: 1,
    zIndex: 0,
    startTime: 0,
    endTime: 5,
    animation: defaultElementAnimation(),
    content: '',
    fontFamily: 'Inter',
    fontSize: 24,
    fontWeight: 600,
    color: '#111',
    textAlign: 'left',
  }
}