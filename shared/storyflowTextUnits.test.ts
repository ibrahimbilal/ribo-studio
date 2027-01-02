import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseStoryflowDocument } from './storyflowProject'
import {
  parseStoryflowTextAnimation,
  parseStoryflowTextShadow,
  parseStoryflowTextStroke,
  storyflowTextEffectiveSplitBy,
  storyflowTextHasJoiningScript,
} from './storyflowTextStyle'
import {
  computeStoryflowTextUnitStates,
  splitStoryflowTextUnits,
  storyflowSeededRandom,
} from './storyflowTextUnits'
import type { StoryflowTextElement } from './storyflowProject'
import { defaultElementAnimation } from './storyflowAnimation'

const LEGACY_TEXT_DOC = {
  version: 2,
  id: 'legacy-text',
  name: 'Legacy',
  scenes: [
    {
      id: 's1',
      name: 'Scene',
      durationSec: 5,
      elements: [
        {
          id: 't1',
          kind: 'text',
          x: 0,
          y: 0,
          width: 400,
          height: 120,
          rotation: 0,
          opacity: 1,
          zIndex: 0,
          startTime: 0,
          endTime: 5,
          animation: { entrance: { enabled: false }, exit: { enabled: false } },
          content: 'Hello',
          fontFamily: 'Inter',
          fontSize: 32,
          fontWeight: 600,
          color: '#111827',
          textAlign: 'left',
        },
      ],
      voiceovers: [],
    },
  ],
  activeSceneId: 's1',
  export: { width: 1920, height: 1080, fps: 30 },
  updatedAt: 1,
}

function monospaceMeasure(charWidth = 10) {
  return {
    measureWidth(text: string) {
      if (text === '\n') return 0
      return [...text].length * charWidth
    },
  }
}

function baseTextElement(overrides: Partial<StoryflowTextElement> = {}): StoryflowTextElement {
  return {
    id: 'el-text-1',
    kind: 'text',
    x: 0,
    y: 0,
    width: 400,
    height: 160,
    rotation: 0,
    opacity: 1,
    zIndex: 0,
    startTime: 0,
    endTime: 5,
    animation: defaultElementAnimation(),
    content: 'Hi',
    fontFamily: 'Inter',
    fontSize: 32,
    fontWeight: 600,
    color: '#111827',
    textAlign: 'left',
    ...overrides,
  }
}

describe('storyflow text style parse', () => {
  it('defaults textAnimation when absent', () => {
    const anim = parseStoryflowTextAnimation(undefined)
    assert.equal(anim.splitBy, 'none')
    assert.equal(anim.staggerMs, 50)
    assert.equal(anim.order, 'forward')
    assert.equal(anim.appliesTo, 'both')
  })

  it('clamps stagger and stroke width', () => {
    const anim = parseStoryflowTextAnimation({ splitBy: 'word', staggerMs: 9000 })
    assert.equal(anim.staggerMs, 2000)
    const stroke = parseStoryflowTextStroke({ enabled: true, width: 99 })
    assert.equal(stroke.width, 20)
    const shadow = parseStoryflowTextShadow({ enabled: true, opacity: 2, blur: -3 })
    assert.equal(shadow.opacity, 1)
    assert.equal(shadow.blur, 0)
  })

  it('loads legacy text without optional fields', () => {
    const doc = parseStoryflowDocument(LEGACY_TEXT_DOC)
    const el = doc!.scenes[0]!.elements[0]!
    assert.equal(el.kind, 'text')
    if (el.kind === 'text') {
      assert.equal(el.textAnimation, undefined)
      assert.equal(el.textShadow, undefined)
      assert.equal(el.textStroke, undefined)
    }
  })
})

describe('storyflow text splitting', () => {
  it('splits words and preserves spaces', () => {
    const units = splitStoryflowTextUnits('a b', 'word')
    assert.deepEqual(units, ['a', ' ', 'b'])
  })

  it('splits letters and emoji as graphemes', () => {
    const units = splitStoryflowTextUnits('A🙂', 'letter')
    assert.equal(units.length, 2)
    assert.equal(units[0], 'A')
    assert.equal(units[1], '🙂')
  })

  it('preserves newlines as separate units', () => {
    const units = splitStoryflowTextUnits('a\nb', 'word')
    assert.ok(units.includes('\n'))
  })

  it('falls back letter split to words for Arabic script', () => {
    const arabic = 'مرحبا بالعالم'
    assert.ok(storyflowTextHasJoiningScript(arabic))
    assert.equal(storyflowTextEffectiveSplitBy(arabic, 'letter'), 'word')
    const units = splitStoryflowTextUnits(arabic, 'letter')
    assert.ok(units.length >= 2)
    assert.ok(units.some((u) => u.trim().length > 1 || u.includes('مرحبا') || u === ' '))
  })
})

describe('storyflow text stagger timing', () => {
  it('staggers entrance starts by rank', () => {
    const element = baseTextElement({
      content: 'a b c',
      textAnimation: { splitBy: 'word', staggerMs: 100, order: 'forward', appliesTo: 'entrance' },
      animation: {
        entrance: {
          enabled: true,
          presetId: 'fadeIn',
          startSec: 0,
          durationSec: 0.5,
          delaySec: 0,
          easing: 'ease',
        },
        exit: { enabled: false, presetId: 'fadeOut', startSec: 5, durationSec: 0.5, delaySec: 0, easing: 'ease' },
      },
    })
    const layout = { width: 400, height: 160, layoutScale: 1, measure: monospaceMeasure(20) }
    const early = computeStoryflowTextUnitStates(element, 0.05, 5, layout)
    const later = computeStoryflowTextUnitStates(element, 0.15, 5, layout)
    assert.equal(early.units[0]!.opacity > 0, true)
    assert.equal(later.units[1]!.opacity > early.units[1]!.opacity, true)
  })

  it('ends exit so last unit finishes at exit end', () => {
    const element = baseTextElement({
      content: 'ab',
      textAnimation: { splitBy: 'letter', staggerMs: 100, order: 'forward', appliesTo: 'exit' },
      animation: {
        entrance: { enabled: false, presetId: 'fadeIn', startSec: 0, durationSec: 0.5, delaySec: 0, easing: 'ease' },
        exit: {
          enabled: true,
          presetId: 'fadeOut',
          startSec: 4,
          durationSec: 0.5,
          delaySec: 0,
          easing: 'ease',
        },
      },
      endTime: 5,
    })
    const layout = { width: 400, height: 160, layoutScale: 1, measure: monospaceMeasure(20) }
    const t = 4.45
    const state = computeStoryflowTextUnitStates(element, t, 5, layout)
    assert.equal(state.units.length, 2)
    assert.ok(state.units[0]!.opacity < 1)
    assert.ok(state.units[1]!.opacity > state.units[0]!.opacity)
  })

  it('uses deterministic random order', () => {
    const a = storyflowSeededRandom('seed-a')
    const b = storyflowSeededRandom('seed-a')
    const seqA = [a(), a(), a()]
    const seqB = [b(), b(), b()]
    assert.deepEqual(seqA, seqB)
  })

  it('animates Arabic words right-to-left for forward order', () => {
    const element = baseTextElement({
      id: 'arabic-id',
      content: 'واحد اثنان',
      textAnimation: { splitBy: 'letter', staggerMs: 200, order: 'forward', appliesTo: 'entrance' },
      animation: {
        entrance: {
          enabled: true,
          presetId: 'fadeIn',
          startSec: 0,
          durationSec: 0.4,
          delaySec: 0,
          easing: 'linear',
        },
        exit: { enabled: false, presetId: 'fadeOut', startSec: 5, durationSec: 0.5, delaySec: 0, easing: 'ease' },
      },
    })
    const layout = { width: 500, height: 160, layoutScale: 1, measure: monospaceMeasure(12) }
    const atStart = computeStoryflowTextUnitStates(element, 0.05, 5, layout)
    assert.equal(atStart.direction, 'rtl')
    const visible = atStart.units.filter((u) => u.opacity > 0)
    assert.equal(visible.length, 1)
    const rightmost = atStart.units.reduce((best, u) => (u.x > best.x ? u : best), atStart.units[0]!)
    assert.equal(visible[0]!.text, rightmost.text)
  })
})