import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ENTRANCE_ANIMATION_PRESETS,
  EXIT_ANIMATION_PRESETS,
  animationPresetById,
} from './storyflowAnimationPresets'

/** Class names from animate.css v4 source imports (excluding _base). */
const ANIMATE_CSS_ENTRANCE = [
  'bounce',
  'flash',
  'pulse',
  'rubberBand',
  'shakeX',
  'shakeY',
  'headShake',
  'swing',
  'tada',
  'wobble',
  'jello',
  'heartBeat',
  'backInDown',
  'backInLeft',
  'backInRight',
  'backInUp',
  'bounceIn',
  'bounceInDown',
  'bounceInLeft',
  'bounceInRight',
  'bounceInUp',
  'fadeIn',
  'fadeInDown',
  'fadeInDownBig',
  'fadeInLeft',
  'fadeInLeftBig',
  'fadeInRight',
  'fadeInRightBig',
  'fadeInUp',
  'fadeInUpBig',
  'fadeInTopLeft',
  'fadeInTopRight',
  'fadeInBottomLeft',
  'fadeInBottomRight',
  'flip',
  'flipInX',
  'flipInY',
  'lightSpeedInLeft',
  'lightSpeedInRight',
  'rotateIn',
  'rotateInDownLeft',
  'rotateInDownRight',
  'rotateInUpLeft',
  'rotateInUpRight',
  'jackInTheBox',
  'rollIn',
  'slideInDown',
  'slideInLeft',
  'slideInRight',
  'slideInUp',
  'zoomIn',
  'zoomInDown',
  'zoomInLeft',
  'zoomInRight',
  'zoomInUp',
] as const

const ANIMATE_CSS_EXIT = [
  'backOutDown',
  'backOutLeft',
  'backOutRight',
  'backOutUp',
  'bounceOut',
  'bounceOutDown',
  'bounceOutLeft',
  'bounceOutRight',
  'bounceOutUp',
  'fadeOut',
  'fadeOutDown',
  'fadeOutDownBig',
  'fadeOutLeft',
  'fadeOutLeftBig',
  'fadeOutRight',
  'fadeOutRightBig',
  'fadeOutUp',
  'fadeOutUpBig',
  'fadeOutTopLeft',
  'fadeOutTopRight',
  'fadeOutBottomRight',
  'fadeOutBottomLeft',
  'flipOutX',
  'flipOutY',
  'lightSpeedOutLeft',
  'lightSpeedOutRight',
  'rotateOut',
  'rotateOutDownLeft',
  'rotateOutDownRight',
  'rotateOutUpLeft',
  'rotateOutUpRight',
  'hinge',
  'rollOut',
  'slideOutDown',
  'slideOutLeft',
  'slideOutRight',
  'slideOutUp',
  'zoomOut',
  'zoomOutDown',
  'zoomOutLeft',
  'zoomOutRight',
  'zoomOutUp',
] as const

describe('storyflowAnimationPresets', () => {
  it('registers every Animate.css entrance and exit class', () => {
    const entranceIds = new Set(ENTRANCE_ANIMATION_PRESETS.map((p) => p.id))
    const exitIds = new Set(EXIT_ANIMATION_PRESETS.map((p) => p.id))
    for (const id of ANIMATE_CSS_ENTRANCE) {
      assert.ok(entranceIds.has(id), `missing entrance preset ${id}`)
      assert.equal(animationPresetById(id)?.kind, 'entrance')
    }
    for (const id of ANIMATE_CSS_EXIT) {
      assert.ok(exitIds.has(id), `missing exit preset ${id}`)
      assert.equal(animationPresetById(id)?.kind, 'exit')
    }
    assert.equal(entranceIds.size, ANIMATE_CSS_ENTRANCE.length)
    assert.equal(exitIds.size, ANIMATE_CSS_EXIT.length)
  })
})