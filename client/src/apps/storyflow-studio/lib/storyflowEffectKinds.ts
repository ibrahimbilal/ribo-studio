import type { StoryflowEffectKind } from '@shared/storyflowElements'

/** Effect kinds exposed in the add-asset dialog (Batch 2). */
export const STORYFLOW_EFFECT_ADD_KINDS = [
  'spotlight',
  'highlight',
  'glow',
  'underline',
  'particles',
] as const satisfies readonly StoryflowEffectKind[]

export type StoryflowEffectAddKind = (typeof STORYFLOW_EFFECT_ADD_KINDS)[number]

/** Map extended / legacy effect kinds to the paint implementation used in preview + export. */
export function storyflowEffectPaintKind(kind: StoryflowEffectKind): StoryflowEffectAddKind {
  switch (kind) {
    case 'highlight':
    case 'highlight-box':
      return 'highlight'
    case 'underline':
    case 'underline-draw':
      return 'underline'
    case 'spotlight':
    case 'vignette':
      return 'spotlight'
    case 'glow':
      return 'glow'
    case 'particles':
    case 'circle-draw':
      return 'particles'
    case 'blur':
      return 'glow'
    default:
      return 'spotlight'
  }
}

export function effectLocalTimeSec(sceneLocalTimeSec: number, elementStartTime: number, speed: number): number {
  return Math.max(0, sceneLocalTimeSec - elementStartTime) * Math.max(0.1, speed)
}