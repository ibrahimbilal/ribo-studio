import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createDefaultTextElement, type StoryflowScene } from '../../../../../shared/storyflowProject'
import {
  elementWithHoverAnimation,
  entranceBeginSec,
  sceneTimeSecForHoverPreview,
  shouldUseStoryflowTextPlayheadTime,
  storyflowTextEditorRestingSceneTimeSec,
  textHoverPreviewDurationSec,
} from './storyflowTextHoverPreview'

function sceneStub(): StoryflowScene {
  return {
    id: 'scene-1',
    name: 'Scene',
    durationSec: 5,
    backgroundAssetId: null,
    backgroundColor: '#000000',
    transition: { type: 'none', durationSec: 0 },
    elements: [],
  }
}

describe('storyflowTextHoverPreview', () => {
  it('applies hovered preset onto a cloned element animation slot', () => {
    const scene = sceneStub()
    const el = createDefaultTextElement(scene, 1920, 1080)
    const hoverState = {
      lifecycle: 'entrance' as const,
      activeSlot: 'entrance' as const,
      presetId: 'animate__fadeInUp',
      durationSec: 0.8,
      easing: 'ease-out' as const,
      localSec: 0,
      opacityMultiplier: 1,
      hidden: false,
      entranceComplete: false,
    }
    const cloned = elementWithHoverAnimation(el, hoverState)
    assert.equal(cloned.animation.entrance.enabled, true)
    assert.equal(cloned.animation.entrance.presetId, 'animate__fadeInUp')
    assert.equal(cloned.animation.entrance.durationSec, 0.8)
  })

  it('advances scene time from entrance begin while previewing entrance', () => {
    const scene = sceneStub()
    const el = createDefaultTextElement(scene, 1920, 1080)
    el.animation.entrance.enabled = true
    el.animation.entrance.startSec = 1.2
    el.animation.entrance.delaySec = 0.3
    const hoverState = {
      lifecycle: 'entrance' as const,
      activeSlot: 'entrance' as const,
      presetId: 'animate__fadeIn',
      durationSec: 0.5,
      easing: 'ease' as const,
      localSec: 0,
      opacityMultiplier: 1,
      hidden: false,
      entranceComplete: false,
    }
    assert.equal(entranceBeginSec(el), 1.5)
    assert.ok(Math.abs(sceneTimeSecForHoverPreview(el, hoverState, 0.4) - 1.9) < 0.0001)
  })

  it('does not follow playhead time when playback is paused', () => {
    assert.equal(shouldUseStoryflowTextPlayheadTime(false), false)
    assert.equal(shouldUseStoryflowTextPlayheadTime(true), true)
  })

  it('resting scene time is after entrance and stagger at playhead zero', () => {
    const scene = sceneStub()
    const el = createDefaultTextElement(scene, 1920, 1080)
    el.startTime = 0
    el.endTime = 5
    el.content = 'abcd'
    el.animation.entrance.enabled = true
    el.animation.entrance.startSec = 0
    el.animation.entrance.delaySec = 0
    el.animation.entrance.durationSec = 0.5
    el.animation.entrance.presetId = 'animate__fadeIn'
    el.textAnimation = {
      splitBy: 'letter',
      staggerMs: 100,
      order: 'forward',
      appliesTo: 'entrance',
    }
    const resting = storyflowTextEditorRestingSceneTimeSec(el)
    assert.ok(resting > 0.5 + 3 * 0.1)
    assert.ok(resting <= el.endTime)
  })

  it('includes stagger in one-shot preview duration', () => {
    const scene = sceneStub()
    const el = createDefaultTextElement(scene, 1920, 1080)
    el.content = 'abcd'
    el.textAnimation = {
      splitBy: 'letter',
      staggerMs: 100,
      order: 'forward',
      appliesTo: 'entrance',
    }
    const hoverState = {
      lifecycle: 'entrance' as const,
      activeSlot: 'entrance' as const,
      presetId: 'animate__fadeIn',
      durationSec: 0.5,
      easing: 'ease' as const,
      localSec: 0,
      opacityMultiplier: 1,
      hidden: false,
      entranceComplete: false,
    }
    assert.ok(Math.abs(textHoverPreviewDurationSec(el, hoverState) - 0.8) < 0.0001)
  })
})