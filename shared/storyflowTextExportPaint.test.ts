import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { ElementVisualState } from './storyflowAnimationTimeline'
import { defaultElementAnimation } from './storyflowAnimation'
import type { StoryflowTextElement } from './storyflowProject'
import {
  applyStoryflowTextShadowForExport,
  computeStoryflowTextUnitStates,
  paintStoryflowTextForExport,
} from './storyflowTextExportPaint'

class MockMeasure {
  measureWidth(text: string) {
    return text.length * 8
  }
}

function mockCtx(): CanvasRenderingContext2D & {
  fillTextCalls: Array<{ text: string; x: number; y: number }>
  strokeTextCalls: Array<{ text: string; x: number; y: number }>
  shadowColor: string
  shadowBlur: number
  shadowOffsetX: number
  shadowOffsetY: number
  lineJoin: string
  lineWidth: number
  direction: string
} {
  const state = {
    fillTextCalls: [] as Array<{ text: string; x: number; y: number }>,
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
  }
  return {
    ...state,
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    clip() {},
    translate() {},
    rotate() {},
    scale() {},
    measureText(text: string) {
      return { width: text.length * 8 }
    },
    fillText(text: string, x: number, y: number) {
      state.fillTextCalls.push({ text, x, y })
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
})