import { defaultElementAnimation } from './storyflowAnimation'
import type { StoryflowEffectElement, StoryflowEffectKind, StoryflowAtmosphericEffectKind } from './storyflowElements'
import {
  defaultEffectElementSettings,
  STORYFLOW_ATMOSPHERIC_EFFECT_KINDS,
  STORYFLOW_LEGACY_EFFECT_KINDS,
} from './storyflowElements'

export { STORYFLOW_LEGACY_EFFECT_KINDS }
export type StoryflowLegacyEffectKind = (typeof STORYFLOW_LEGACY_EFFECT_KINDS)[number]

export function isStoryflowAtmosphericEffectKind(kind: StoryflowEffectKind): kind is StoryflowAtmosphericEffectKind {
  return (STORYFLOW_ATMOSPHERIC_EFFECT_KINDS as readonly string[]).includes(kind)
}

export function isStoryflowLegacyEffectKind(kind: StoryflowEffectKind): kind is StoryflowLegacyEffectKind {
  return (STORYFLOW_LEGACY_EFFECT_KINDS as readonly string[]).includes(kind)
}

/** Suggested defaults when adding or switching atmospheric effect types. */
export function atmosphericEffectPreset(kind: StoryflowAtmosphericEffectKind): Partial<StoryflowEffectElement> {
  const base: Partial<StoryflowEffectElement> = {
    x: 0,
    y: 0,
    intensity: 0.7,
    speed: 1,
    scale: 1,
    softness: 0.55,
    windAngleDeg: 0,
    blendMode: 'screen',
    variation: 0.35,
    patternSeed: 1,
  }
  switch (kind) {
    case 'rain':
      return { ...base, color: '#b8c9e8', intensity: 0.65, speed: 1.4, windAngleDeg: 12, blendMode: 'screen', softness: 0.35, scale: 1 }
    case 'snow':
      return { ...base, color: '#f8fafc', intensity: 0.75, speed: 0.65, windAngleDeg: -8, blendMode: 'screen', softness: 0.75, scale: 1.1 }
    case 'clouds':
      return { ...base, color: '#e2e8f0', intensity: 0.55, speed: 0.35, windAngleDeg: 0, blendMode: 'normal', softness: 0.85, scale: 1.2 }
    case 'smoke':
      return { ...base, color: '#cbd5e1', intensity: 0.5, speed: 0.45, windAngleDeg: 6, blendMode: 'screen', softness: 0.9, scale: 1.15, variation: 0.5 }
    case 'thunder':
      return {
        ...base,
        color: '#dbeafe',
        intensity: 0.85,
        speed: 1,
        windAngleDeg: 0,
        blendMode: 'screen',
        softness: 0.4,
        scale: 1,
        flashIntensity: 0.9,
        strikeFrequency: 8,
        variation: 0.4,
      }
    case 'fog':
      return { ...base, color: '#f1f5f9', intensity: 0.6, speed: 0.3, windAngleDeg: 4, blendMode: 'normal', softness: 0.92, scale: 1.25 }
    case 'embers':
      return { ...base, color: '#fb923c', intensity: 0.8, speed: 0.9, windAngleDeg: 18, blendMode: 'lighter', softness: 0.65, scale: 1 }
    case 'dust':
      return { ...base, color: '#fef3c7', intensity: 0.55, speed: 0.25, windAngleDeg: -5, blendMode: 'screen', softness: 0.8, scale: 1.3, variation: 0.45 }
    case 'sunbeams':
      return { ...base, color: '#fde68a', intensity: 0.7, speed: 0.4, windAngleDeg: -28, blendMode: 'screen', softness: 0.7, scale: 1.1 }
    case 'confetti':
      return { ...base, color: '#f472b6', intensity: 0.85, speed: 1.1, windAngleDeg: 22, blendMode: 'normal', softness: 0.2, scale: 1, variation: 0.6 }
    default:
      return base
  }
}

/** Picker thumbnail + preview element built from atmospheric presets. */
export function buildPreviewEffectElement(
  kind: StoryflowAtmosphericEffectKind,
  width: number,
  height: number,
): StoryflowEffectElement {
  const preset = atmosphericEffectPreset(kind)
  const base = defaultEffectElementSettings()
  return {
    kind: 'effect',
    id: `preview-${kind}`,
    x: 0,
    y: 0,
    width,
    height,
    rotation: 0,
    opacity: 1,
    zIndex: 0,
    startTime: 0,
    endTime: 10,
    animation: defaultElementAnimation(),
    ...base,
    ...preset,
    effectKind: kind,
  }
}

export const STORYFLOW_EFFECT_COLOR_SWATCHES = [
  '#f8fafc',
  '#e2e8f0',
  '#94a3b8',
  '#fde68a',
  '#fb923c',
  '#f472b6',
  '#38bdf8',
  '#a78bfa',
] as const