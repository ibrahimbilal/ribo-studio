import { animationPresetById } from './storyflowAnimationPresets'
import type { ElementVisualState } from './storyflowAnimationTimeline'

export interface ExportElementPaint {
  opacity: number
  /** Offset as a fraction of element width (positive = right). */
  translateX: number
  /** Offset as a fraction of element height (positive = down). */
  translateY: number
  scale: number
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function easeAnimation(progress: number, easing: string): number {
  const t = clamp01(progress)
  if (easing === 'linear') return t
  if (easing === 'ease-in') return t * t
  if (easing === 'ease-out') return 1 - (1 - t) ** 2
  if (easing === 'ease-in-out') return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
}

type MotionDir = 'Up' | 'Down' | 'Left' | 'Right'

interface MotionKeyframe {
  opacity: number
  translateX: number
  translateY: number
  scale: number
}

const REST: MotionKeyframe = { opacity: 1, translateX: 0, translateY: 0, scale: 1 }

function lerpKeyframe(from: MotionKeyframe, to: MotionKeyframe, t: number): MotionKeyframe {
  return {
    opacity: from.opacity + (to.opacity - from.opacity) * t,
    translateX: from.translateX + (to.translateX - from.translateX) * t,
    translateY: from.translateY + (to.translateY - from.translateY) * t,
    scale: from.scale + (to.scale - from.scale) * t,
  }
}

function directionVector(dir: MotionDir, entering: boolean): { x: number; y: number } {
  switch (dir) {
    case 'Up':
      return { x: 0, y: entering ? 1 : -1 }
    case 'Down':
      return { x: 0, y: entering ? -1 : 1 }
    case 'Left':
      return { x: entering ? -1 : 1, y: 0 }
    case 'Right':
      return { x: entering ? 1 : -1, y: 0 }
    default:
      return { x: 0, y: 0 }
  }
}

function parseMotionDirection(animateClass: string): MotionDir | null {
  if (animateClass.endsWith('Up')) return 'Up'
  if (animateClass.endsWith('Down')) return 'Down'
  if (animateClass.endsWith('Left')) return 'Left'
  if (animateClass.endsWith('Right')) return 'Right'
  return null
}

/** Keyframes aligned with Animate.css 4.x (translate %, zoom scale). */
function keyframesForAnimateClass(animateClass: string): { from: MotionKeyframe; to: MotionKeyframe } {
  const entering = animateClass.includes('In')
  const dir = parseMotionDirection(animateClass)
  const offset = dir ? directionVector(dir, entering) : { x: 0, y: 0 }

  if (animateClass.startsWith('fadeIn')) {
    return {
      from: { opacity: 0, translateX: offset.x, translateY: offset.y, scale: 1 },
      to: REST,
    }
  }
  if (animateClass.startsWith('fadeOut')) {
    return {
      from: REST,
      to: { opacity: 0, translateX: offset.x, translateY: offset.y, scale: 1 },
    }
  }
  if (animateClass.startsWith('slideIn')) {
    return {
      from: { opacity: 1, translateX: offset.x, translateY: offset.y, scale: 1 },
      to: REST,
    }
  }
  if (animateClass.startsWith('slideOut')) {
    return {
      from: REST,
      to: { opacity: 1, translateX: offset.x, translateY: offset.y, scale: 1 },
    }
  }
  if (animateClass.startsWith('zoomIn')) {
    const from: MotionKeyframe = {
      opacity: 0,
      translateX: dir ? offset.x * 0.25 : 0,
      translateY: dir ? offset.y * 0.25 : 0,
      scale: 0.3,
    }
    return { from, to: REST }
  }
  if (animateClass.startsWith('zoomOut')) {
    return {
      from: REST,
      to: {
        opacity: 0,
        translateX: dir ? offset.x * 0.25 : 0,
        translateY: dir ? offset.y * 0.25 : 0,
        scale: 0.3,
      },
    }
  }
  if (animateClass.startsWith('bounceIn') || animateClass.startsWith('backIn')) {
    return {
      from: { opacity: 0, translateX: offset.x, translateY: offset.y, scale: 0.3 },
      to: REST,
    }
  }
  if (animateClass.startsWith('bounceOut') || animateClass.startsWith('backOut')) {
    return {
      from: REST,
      to: { opacity: 0, translateX: offset.x, translateY: offset.y, scale: 0.3 },
    }
  }

  if (entering) {
    return { from: { opacity: 0, translateX: 0, translateY: 0, scale: 1 }, to: REST }
  }
  return { from: REST, to: { opacity: 0, translateX: 0, translateY: 0, scale: 1 } }
}

function paintFromMotion(
  keyframes: { from: MotionKeyframe; to: MotionKeyframe },
  easedProgress: number,
): ExportElementPaint {
  const frame = lerpKeyframe(keyframes.from, keyframes.to, easedProgress)
  return {
    opacity: clamp01(frame.opacity),
    translateX: frame.translateX,
    translateY: frame.translateY,
    scale: Math.max(0.01, frame.scale),
  }
}

export function exportElementPaint(state: ElementVisualState, _elementOpacity: number): ExportElementPaint {
  if (state.hidden) {
    return { opacity: 0, translateX: 0, translateY: 0, scale: 1 }
  }

  // opacityMultiplier from elementVisualStateAt already includes element base opacity (same as preview).
  const baseOpacity = clamp01(state.opacityMultiplier)
  let paint: ExportElementPaint = {
    opacity: baseOpacity,
    translateX: 0,
    translateY: 0,
    scale: 1,
  }

  if (state.lifecycle === 'preEntrance') {
    const preset = animationPresetById(state.presetId)
    if (preset?.entryHidesBeforeStart) {
      return { opacity: 0, translateX: 0, translateY: 0, scale: 1 }
    }
    return paint
  }

  if (state.activeSlot === 'entrance' || state.activeSlot === 'exit') {
    const preset = animationPresetById(state.presetId)
    const animateClass = preset?.animateClass ?? 'fadeIn'
    const duration = Math.max(0.001, state.durationSec)
    const progress = easeAnimation(state.localSec / duration, state.easing)
    const motion = paintFromMotion(keyframesForAnimateClass(animateClass), progress)
    paint = {
      opacity: clamp01(baseOpacity * motion.opacity),
      translateX: motion.translateX,
      translateY: motion.translateY,
      scale: motion.scale,
    }
  }

  return paint
}

/** @deprecated Use exportElementPaint for canvas export. */
export function exportElementOpacityMultiplier(state: ElementVisualState, elementOpacity: number): number {
  return exportElementPaint(state, elementOpacity).opacity
}