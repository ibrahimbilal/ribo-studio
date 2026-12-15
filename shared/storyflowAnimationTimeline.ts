import { animationPresetById } from './storyflowAnimationPresets'
import type { ElementAnimationConfig } from './storyflowAnimation'

export type ElementLifecycle =
  | 'hidden'
  | 'preEntrance'
  | 'entrance'
  | 'hold'
  | 'exit'
  | 'afterExit'

export type ActiveAnimationSlot = 'none' | 'entrance' | 'exit'

export interface ElementTimelineInput {
  startTime: number
  endTime: number
  opacity: number
  animation: ElementAnimationConfig
}

export interface ElementVisualState {
  lifecycle: ElementLifecycle
  activeSlot: ActiveAnimationSlot
  presetId: string | null
  durationSec: number
  easing: string
  /** Seconds into the active animation at sceneTime */
  localSec: number
  /** Multiply element base opacity */
  opacityMultiplier: number
  /** When true, element should not be painted */
  hidden: boolean
  /** Completed entrance; show without anim class in hold */
  entranceComplete: boolean
}

export function elementVisualStateAt(
  sceneTimeSec: number,
  sceneDurationSec: number,
  element: ElementTimelineInput,
): ElementVisualState {
  const baseOpacity = Math.max(0, Math.min(1, element.opacity))
  const hiddenBase: ElementVisualState = {
    lifecycle: 'hidden',
    activeSlot: 'none',
    presetId: null,
    durationSec: 0,
    easing: 'ease',
    localSec: 0,
    opacityMultiplier: 0,
    hidden: true,
    entranceComplete: false,
  }

  if (sceneTimeSec < element.startTime || sceneTimeSec > element.endTime) {
    return hiddenBase
  }

  const { entrance, exit } = element.animation
  const entranceBegin = entrance.enabled ? entrance.startSec + entrance.delaySec : element.startTime
  const entranceEnd = entrance.enabled ? entranceBegin + entrance.durationSec : element.startTime
  const exitBegin = exit.enabled ? exit.startSec : element.endTime + 1
  const exitEnd = exit.enabled ? exitBegin + exit.durationSec : element.endTime + 1

  if (exit.enabled && sceneTimeSec >= exitEnd) {
    return { ...hiddenBase, lifecycle: 'afterExit' }
  }

  if (exit.enabled && sceneTimeSec >= exitBegin && sceneTimeSec < exitEnd) {
    return {
      lifecycle: 'exit',
      activeSlot: 'exit',
      presetId: exit.presetId,
      durationSec: exit.durationSec,
      easing: exit.easing,
      localSec: sceneTimeSec - exitBegin,
      opacityMultiplier: baseOpacity,
      hidden: false,
      entranceComplete: true,
    }
  }

  if (entrance.enabled && sceneTimeSec < entranceBegin) {
    const preset = animationPresetById(entrance.presetId)
    return {
      lifecycle: 'preEntrance',
      activeSlot: 'none',
      presetId: entrance.presetId,
      durationSec: entrance.durationSec,
      easing: entrance.easing,
      localSec: 0,
      opacityMultiplier: preset?.entryHidesBeforeStart ? 0 : baseOpacity,
      hidden: preset?.entryHidesBeforeStart ?? true,
      entranceComplete: false,
    }
  }

  if (entrance.enabled && sceneTimeSec >= entranceBegin && sceneTimeSec < entranceEnd) {
    return {
      lifecycle: 'entrance',
      activeSlot: 'entrance',
      presetId: entrance.presetId,
      durationSec: entrance.durationSec,
      easing: entrance.easing,
      localSec: sceneTimeSec - entranceBegin,
      opacityMultiplier: baseOpacity,
      hidden: false,
      entranceComplete: false,
    }
  }

  return {
    lifecycle: 'hold',
    activeSlot: 'none',
    presetId: null,
    durationSec: 0,
    easing: 'ease',
    localSec: 0,
    opacityMultiplier: baseOpacity,
    hidden: false,
    entranceComplete: entrance.enabled ? sceneTimeSec >= entranceEnd : true,
  }
}

export function advancePlaybackClock(timeSec: number, deltaSec: number, sceneDurationSec: number, loop: boolean): number {
  if (sceneDurationSec <= 0) return 0
  let next = timeSec + deltaSec
  if (next >= sceneDurationSec) {
    if (loop) return next % sceneDurationSec
    return sceneDurationSec
  }
  return Math.max(0, next)
}

export function seekPlaybackClock(timeSec: number, sceneDurationSec: number): number {
  if (sceneDurationSec <= 0) return 0
  return Math.min(sceneDurationSec, Math.max(0, timeSec))
}