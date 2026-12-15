import { animateCssClass } from './storyflowAnimationPresets'
import type { ElementVisualState } from './storyflowAnimationTimeline'

export interface AnimationPresentation {
  classNames: string[]
  style: Record<string, string>
  hidden: boolean
}

/** Deterministic DOM presentation for preview and export (paused at sceneTime via negative delay). */
export function presentationForElement(
  state: ElementVisualState,
  playing: boolean,
  reducedMotion: boolean,
): AnimationPresentation {
  if (state.hidden) {
    return {
      classNames: [],
      style: { opacity: '0', visibility: 'hidden', pointerEvents: 'none' },
      hidden: true,
    }
  }

  if (reducedMotion) {
    return {
      classNames: [],
      style: {
        opacity: String(state.opacityMultiplier),
        visibility: 'visible',
      },
      hidden: false,
    }
  }

  if (state.lifecycle === 'hold' || (state.lifecycle === 'preEntrance' && !state.hidden && state.opacityMultiplier > 0)) {
    return {
      classNames: [],
      style: { opacity: String(state.opacityMultiplier), visibility: 'visible' },
      hidden: false,
    }
  }

  if (state.activeSlot === 'none' && state.lifecycle === 'preEntrance') {
    return {
      classNames: [],
      style: { opacity: '0', visibility: 'hidden' },
      hidden: true,
    }
  }

  const presetClass = animateCssClass(state.presetId)
  if (!presetClass || state.activeSlot === 'none') {
    if (state.entranceComplete) {
      return {
        classNames: [],
        style: { opacity: String(state.opacityMultiplier), visibility: 'visible' },
        hidden: false,
      }
    }
    return {
      classNames: [],
      style: { opacity: String(state.opacityMultiplier), visibility: 'visible' },
      hidden: false,
    }
  }

  const durationMs = Math.max(1, state.durationSec * 1000)
  const localMs = Math.max(0, Math.min(durationMs, state.localSec * 1000))
  return {
    classNames: ['animate__animated', presetClass],
    style: {
      opacity: String(state.opacityMultiplier),
      visibility: 'visible',
      animationDuration: `${durationMs}ms`,
      animationTimingFunction: state.easing,
      animationFillMode: 'both',
      animationPlayState: playing ? 'running' : 'paused',
      animationDelay: `${-localMs}ms`,
    },
    hidden: false,
  }
}