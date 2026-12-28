import type { StoryflowEffectBlendMode, StoryflowEffectKind } from '@shared/storyflowElements'
import { isStoryflowAtmosphericEffectKind, isStoryflowLegacyEffectKind } from '@shared/storyflowEffectPresets'
import { STORYFLOW_ATMOSPHERIC_EFFECT_KINDS } from '@shared/storyflowElements'

/** Full-screen atmospheric effects exposed in the asset picker. */
export const STORYFLOW_EFFECT_ADD_KINDS = [...STORYFLOW_ATMOSPHERIC_EFFECT_KINDS] as const

export type StoryflowEffectAddKind = (typeof STORYFLOW_EFFECT_ADD_KINDS)[number]

export { effectLocalTimeSec } from '@shared/storyflowEffectMath'

/** i18n key for timeline labels (legacy kinds keep their own names). */
export function storyflowEffectLabelKind(kind: StoryflowEffectKind): StoryflowEffectKind {
  if (isStoryflowAtmosphericEffectKind(kind) || isStoryflowLegacyEffectKind(kind)) return kind
  return 'rain'
}

/** @deprecated Use storyflowEffectLabelKind; kept for imports during migration. */
export function storyflowEffectPaintKind(kind: StoryflowEffectKind): StoryflowEffectKind {
  return storyflowEffectLabelKind(kind)
}

/** CSS `mix-blend-mode` for live canvas preview (export uses Canvas2D composite on the shared frame). */
export function storyflowEffectCssBlendMode(mode: StoryflowEffectBlendMode): string {
  switch (mode) {
    case 'screen':
      return 'screen'
    case 'lighter':
      return 'plus-lighter'
    case 'multiply':
      return 'multiply'
    case 'overlay':
      return 'overlay'
    default:
      return 'normal'
  }
}