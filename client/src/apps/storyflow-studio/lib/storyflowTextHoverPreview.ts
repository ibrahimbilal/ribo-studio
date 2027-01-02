import { animationPresetById } from '../../../../../shared/storyflowAnimationPresets'
import type { ElementVisualState } from '../../../../../shared/storyflowAnimationTimeline'
import type { StoryflowTextElement } from '../../../../../shared/storyflowProject'
import {
  defaultStoryflowTextAnimation,
  storyflowTextUsesSplitAnimation,
  type StoryflowTextAnimationConfig,
} from '../../../../../shared/storyflowTextStyle'
import { splitStoryflowTextUnits } from '../../../../../shared/storyflowTextExportPaint'

/** Clone element so per-unit paint uses the hovered preset (shared paint reads `element.animation`). */
export function elementWithHoverAnimation(
  element: StoryflowTextElement,
  hoverState: ElementVisualState,
): StoryflowTextElement {
  const slot = hoverState.activeSlot === 'exit' ? 'exit' : 'entrance'
  const presetId = hoverState.presetId
  if (!presetId) return element
  return {
    ...element,
    animation: {
      ...element.animation,
      [slot]: {
        ...element.animation[slot],
        enabled: true,
        presetId,
        durationSec: hoverState.durationSec || element.animation[slot].durationSec,
        easing: hoverState.easing,
      },
    },
  }
}

export function entranceBeginSec(element: StoryflowTextElement): number {
  const { entrance } = element.animation
  return entrance.enabled ? entrance.startSec + entrance.delaySec : element.startTime
}

export function exitBeginSec(element: StoryflowTextElement): number {
  const { exit } = element.animation
  return exit.enabled ? exit.startSec : element.endTime
}

export function sceneTimeSecForHoverPreview(
  element: StoryflowTextElement,
  hoverState: ElementVisualState,
  elapsedSec: number,
): number {
  if (hoverState.activeSlot === 'exit' || hoverState.lifecycle === 'exit') {
    return exitBeginSec(element) + elapsedSec
  }
  return entranceBeginSec(element) + elapsedSec
}

export function textAnimationPreviewKind(
  appliesTo: StoryflowTextAnimationConfig['appliesTo'],
): 'entrance' | 'exit' {
  return appliesTo === 'exit' ? 'exit' : 'entrance'
}

export function elementVisualStateForTextSettingsPreview(
  element: StoryflowTextElement,
  kind: 'entrance' | 'exit',
): ElementVisualState | null {
  const slot = element.animation[kind]
  if (!slot.enabled || !slot.presetId) return null
  const preset = animationPresetById(slot.presetId)
  if (!preset || preset.kind !== kind) return null
  const durationSec = slot.durationSec || preset.defaultDurationSec
  if (kind === 'entrance') {
    return {
      lifecycle: 'entrance',
      activeSlot: 'entrance',
      presetId: slot.presetId,
      durationSec,
      easing: slot.easing,
      localSec: 0,
      opacityMultiplier: element.opacity,
      hidden: false,
      entranceComplete: false,
    }
  }
  return {
    lifecycle: 'exit',
    activeSlot: 'exit',
    presetId: slot.presetId,
    durationSec,
    easing: slot.easing,
    localSec: 0,
    opacityMultiplier: element.opacity,
    hidden: false,
    entranceComplete: true,
  }
}

function animatedUnitCount(element: StoryflowTextElement): number {
  const anim = element.textAnimation ?? defaultStoryflowTextAnimation()
  if (!storyflowTextUsesSplitAnimation(anim)) return 1
  const units = splitStoryflowTextUnits(element.content, anim.splitBy === 'none' ? 'letter' : anim.splitBy)
  return Math.max(1, units.filter((unit) => unit !== '\n').length)
}

/** Total wall-clock time for a one-shot settings preview (stagger + motion duration). */
export function textHoverPreviewDurationSec(
  element: StoryflowTextElement,
  hoverState: ElementVisualState,
): number {
  const anim = element.textAnimation ?? defaultStoryflowTextAnimation()
  const staggerSec = anim.staggerMs / 1000
  const unitCount = animatedUnitCount(element)
  return hoverState.durationSec + Math.max(0, unitCount - 1) * staggerSec
}