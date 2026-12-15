import { animationPresetById, parseAnimationEasing, type AnimationEasing } from './storyflowAnimationPresets'

export const MIN_ANIMATION_DURATION_SEC = 0.05
export const MAX_ANIMATION_DURATION_SEC = 30
export const MAX_ANIMATION_DELAY_SEC = 60

export interface ElementAnimationSlot {
  enabled: boolean
  presetId: string | null
  startSec: number
  durationSec: number
  delaySec: number
  easing: AnimationEasing
}

export interface ElementAnimationConfig {
  entrance: ElementAnimationSlot
  exit: ElementAnimationSlot
}

function clampDuration(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(MAX_ANIMATION_DURATION_SEC, Math.max(MIN_ANIMATION_DURATION_SEC, value))
}

function clampDelay(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(MAX_ANIMATION_DELAY_SEC, Math.max(0, value))
}

function clampTime(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(max, Math.max(0, value))
}

function defaultSlot(kind: 'entrance' | 'exit'): ElementAnimationSlot {
  const fallbackPreset = kind === 'entrance' ? 'fadeIn' : 'fadeOut'
  const preset = animationPresetById(fallbackPreset)
  return {
    enabled: false,
    presetId: fallbackPreset,
    startSec: 0,
    durationSec: preset?.defaultDurationSec ?? 1,
    delaySec: 0,
    easing: 'ease',
  }
}

export function defaultElementAnimation(): ElementAnimationConfig {
  return {
    entrance: defaultSlot('entrance'),
    exit: { ...defaultSlot('exit'), delaySec: 0 },
  }
}

function parseSlot(raw: unknown, kind: 'entrance' | 'exit', sceneDurationSec: number): ElementAnimationSlot {
  const base = defaultSlot(kind)
  if (!raw || typeof raw !== 'object') return base
  const data = raw as Record<string, unknown>
  const presetId = typeof data.presetId === 'string' && animationPresetById(data.presetId) ? data.presetId : base.presetId
  const preset = animationPresetById(presetId)
  const durationSec = clampDuration(
    typeof data.durationSec === 'number' ? data.durationSec : base.durationSec,
    preset?.defaultDurationSec ?? base.durationSec,
  )
  return {
    enabled: data.enabled === true,
    presetId,
    startSec: clampTime(typeof data.startSec === 'number' ? data.startSec : base.startSec, sceneDurationSec),
    durationSec,
    delaySec: kind === 'entrance' ? clampDelay(typeof data.delaySec === 'number' ? data.delaySec : 0) : 0,
    easing: parseAnimationEasing(data.easing),
  }
}

export function parseAnimation(raw: unknown, sceneDurationSec: number): ElementAnimationConfig {
  if (!raw || typeof raw !== 'object') return defaultElementAnimation()
  const data = raw as Record<string, unknown>
  return {
    entrance: parseSlot(data.entrance, 'entrance', sceneDurationSec),
    exit: parseSlot(data.exit, 'exit', sceneDurationSec),
  }
}

export function sanitizeAnimation(
  animation: ElementAnimationConfig,
  sceneDurationSec: number,
  elementStart: number,
  elementEnd: number,
): ElementAnimationConfig {
  const entrance = { ...animation.entrance }
  const exit = { ...animation.exit }
  const windowEnd = Math.min(elementEnd, sceneDurationSec)

  entrance.startSec = clampTime(entrance.startSec, windowEnd)
  entrance.delaySec = clampDelay(entrance.delaySec)
  entrance.durationSec = clampDuration(entrance.durationSec, entrance.durationSec)
  const entranceBegin = entrance.startSec + entrance.delaySec
  if (entranceBegin + entrance.durationSec > windowEnd && entrance.enabled) {
    entrance.durationSec = Math.max(MIN_ANIMATION_DURATION_SEC, windowEnd - entranceBegin)
  }

  exit.durationSec = clampDuration(exit.durationSec, exit.durationSec)
  const maxExitStart = Math.max(elementStart, windowEnd - exit.durationSec)
  exit.startSec = clampTime(exit.startSec, maxExitStart)
  if (exit.enabled && exit.startSec + exit.durationSec > windowEnd) {
    exit.durationSec = Math.max(MIN_ANIMATION_DURATION_SEC, windowEnd - exit.startSec)
    exit.startSec = Math.max(elementStart, Math.min(exit.startSec, windowEnd - exit.durationSec))
  }
  if (exit.enabled && exit.startSec < entranceBegin + entrance.durationSec) {
    exit.startSec = Math.min(windowEnd, entranceBegin + entrance.durationSec)
  }

  if (entrance.enabled && entrance.startSec < elementStart) entrance.startSec = elementStart

  return { entrance, exit }
}