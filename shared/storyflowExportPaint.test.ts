import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { exportElementPaint } from './storyflowExportPaint'
import type { ElementVisualState } from './storyflowAnimationTimeline'

function animState(presetId: string, slot: 'entrance' | 'exit', localSec: number, durationSec = 1): ElementVisualState {
  return {
    lifecycle: slot,
    activeSlot: slot,
    presetId,
    durationSec,
    easing: 'ease-out',
    localSec,
    opacityMultiplier: 1,
    hidden: false,
    entranceComplete: slot === 'exit',
  }
}

describe('storyflow export element paint', () => {
  it('moves fade in up from below at mid animation', () => {
    const paint = exportElementPaint(animState('fadeInUp', 'entrance', 0.5), 1)
    assert.ok(paint.translateY > 0.2)
    assert.ok(paint.opacity > 0.2 && paint.opacity < 1)
  })

  it('moves fade out up toward above at mid animation', () => {
    const paint = exportElementPaint(animState('fadeOutUp', 'exit', 0.5), 1)
    assert.ok(paint.translateY < -0.2)
  })

  it('moves fade in down from above at mid animation', () => {
    const paint = exportElementPaint(animState('fadeInDown', 'entrance', 0.5), 1)
    assert.ok(paint.translateY < -0.2)
  })

  it('does not square element base opacity already in opacityMultiplier', () => {
    const hold: ElementVisualState = {
      lifecycle: 'hold',
      activeSlot: 'none',
      presetId: null,
      durationSec: 0,
      easing: 'ease',
      localSec: 0,
      opacityMultiplier: 0.5,
      hidden: false,
      entranceComplete: true,
    }
    const paint = exportElementPaint(hold, 0.5)
    assert.equal(paint.opacity, 0.5)
  })
})