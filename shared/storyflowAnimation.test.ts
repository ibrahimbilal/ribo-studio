import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { defaultElementAnimation, parseAnimation, sanitizeAnimation } from './storyflowAnimation'
import {
  advancePlaybackClock,
  elementVisualStateAt,
  seekPlaybackClock,
  type ElementTimelineInput,
} from './storyflowAnimationTimeline'
import { parseStoryflowDocument, createDefaultTextElement, createStoryflowScene } from './storyflowProject'

function sampleElement(overrides: Partial<ElementTimelineInput> = {}): ElementTimelineInput {
  const base = defaultElementAnimation()
  base.entrance.enabled = true
  base.entrance.presetId = 'fadeIn'
  base.entrance.startSec = 0
  base.entrance.delaySec = 0
  base.entrance.durationSec = 0.8
  base.exit.enabled = true
  base.exit.presetId = 'fadeOut'
  base.exit.startSec = 18
  base.exit.durationSec = 0.8
  return {
    startTime: 0,
    endTime: 20,
    opacity: 1,
    animation: base,
    ...overrides,
  }
}

describe('storyflow animation config', () => {
  it('provides safe defaults', () => {
    const anim = defaultElementAnimation()
    assert.equal(anim.entrance.enabled, false)
    assert.equal(anim.exit.enabled, false)
  })

  it('round-trips through parse', () => {
    const raw = defaultElementAnimation()
    raw.entrance.enabled = true
    const parsed = parseAnimation(raw, 20)
    assert.equal(parsed.entrance.enabled, true)
  })
})

describe('element visual state', () => {
  it('hides before entrance when preset requires it', () => {
    const el = sampleElement()
    const at = elementVisualStateAt(0.2, 20, el)
    assert.equal(at.lifecycle, 'entrance')
    assert.equal(at.activeSlot, 'entrance')
  })

  it('holds after entrance until exit', () => {
    const el = sampleElement()
    const at = elementVisualStateAt(5, 20, el)
    assert.equal(at.lifecycle, 'hold')
    assert.equal(at.hidden, false)
  })

  it('runs exit at configured time', () => {
    const el = sampleElement()
    const at = elementVisualStateAt(18.2, 20, el)
    assert.equal(at.lifecycle, 'exit')
    assert.equal(at.activeSlot, 'exit')
  })

  it('keeps static elements visible without animation', () => {
    const anim = defaultElementAnimation()
    const at = elementVisualStateAt(3, 10, {
      startTime: 0,
      endTime: 10,
      opacity: 1,
      animation: anim,
    })
    assert.equal(at.lifecycle, 'hold')
    assert.equal(at.hidden, false)
  })

  it('is deterministic for the same timestamp', () => {
    const el = sampleElement()
    const a = elementVisualStateAt(2.5, 20, el)
    const b = elementVisualStateAt(2.5, 20, el)
    assert.deepEqual(a, b)
  })

  it('supports multiple elements independently', () => {
    const a = sampleElement()
    const bAnim = defaultElementAnimation()
    bAnim.entrance.enabled = true
    bAnim.entrance.startSec = 3
    bAnim.entrance.durationSec = 1
    const b = sampleElement({ animation: bAnim })
    assert.equal(elementVisualStateAt(0.4, 20, a).lifecycle, 'entrance')
    assert.equal(elementVisualStateAt(1, 20, b).lifecycle, 'preEntrance')
    assert.equal(elementVisualStateAt(3.5, 20, b).lifecycle, 'entrance')
  })
})

describe('playback clock', () => {
  it('seeks within bounds', () => {
    assert.equal(seekPlaybackClock(25, 20), 20)
    assert.equal(seekPlaybackClock(-2, 20), 0)
  })

  it('advances and stops at scene end', () => {
    assert.equal(advancePlaybackClock(19.5, 0.6, 20, false), 20)
  })

  it('loops when enabled', () => {
    assert.equal(advancePlaybackClock(19.5, 1, 20, true), 0.5)
  })
})

describe('backward compatibility', () => {
  it('parses legacy v1 element without animation field', () => {
    const scene = createStoryflowScene()
    const text = createDefaultTextElement(scene)
    const legacy = JSON.parse(JSON.stringify(text)) as Record<string, unknown>
    delete legacy.animation
    const doc = {
      version: 1,
      id: 'p1',
      name: 'Untitled story',
      scenes: [{ id: 's1', name: 'Scene', durationSec: 5, elements: [legacy] }],
      activeSceneId: 's1',
      export: { width: 1920, height: 1080, fps: 30 },
      updatedAt: 1,
    }
    const parsed = parseStoryflowDocument(doc)
    assert.ok(parsed)
    assert.equal(parsed!.scenes[0]!.elements[0]!.animation.entrance.enabled, false)
  })

  it('sanitizes exit when scene shortens', () => {
    const anim = defaultElementAnimation()
    anim.exit.enabled = true
    anim.exit.startSec = 8
    anim.exit.durationSec = 2
    const next = sanitizeAnimation(anim, 5, 0, 5)
    assert.ok(next.exit.startSec <= 5)
    assert.ok(next.exit.startSec + next.exit.durationSec <= 5)
  })
})