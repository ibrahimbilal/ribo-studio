export type AnimationPresetCategory =
  | 'fade'
  | 'slide'
  | 'zoom'
  | 'bounce'
  | 'back'
  | 'rotate'
  | 'flip'
  | 'lightspeed'
  | 'attention'
  | 'special'

export interface AnimationPresetDef {
  id: string
  label: string
  category: AnimationPresetCategory
  kind: 'entrance' | 'exit'
  /** Animate.css class without animate__ prefix */
  animateClass: string
  defaultDurationSec: number
  /** Hide element before entrance animation starts */
  entryHidesBeforeStart: boolean
}

function presetLabel(animateClass: string): string {
  const spaced = animateClass.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

function defaultDurationSec(animateClass: string): number {
  if (animateClass === 'hinge') return 2
  if (animateClass === 'heartBeat') return 1.3
  if (animateClass === 'bounceIn' || animateClass === 'bounceOut') return 0.75
  return 1
}

function entryHidesBeforeStart(category: AnimationPresetCategory, kind: 'entrance' | 'exit'): boolean {
  if (kind === 'exit') return false
  return category !== 'attention'
}

function defs(
  kind: 'entrance' | 'exit',
  category: AnimationPresetCategory,
  animateClasses: string[],
): AnimationPresetDef[] {
  return animateClasses.map((animateClass) => ({
    id: animateClass,
    label: presetLabel(animateClass),
    category,
    kind,
    animateClass,
    defaultDurationSec: defaultDurationSec(animateClass),
    entryHidesBeforeStart: entryHidesBeforeStart(category, kind),
  }))
}

/** All Animate.css v4 animations grouped like the library (see animate.css imports). */
const ENTRANCE: AnimationPresetDef[] = [
  ...defs('entrance', 'attention', [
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
  ]),
  ...defs('entrance', 'back', ['backInDown', 'backInLeft', 'backInRight', 'backInUp']),
  ...defs('entrance', 'bounce', ['bounceIn', 'bounceInDown', 'bounceInLeft', 'bounceInRight', 'bounceInUp']),
  ...defs('entrance', 'fade', [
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
  ]),
  ...defs('entrance', 'flip', ['flip', 'flipInX', 'flipInY']),
  ...defs('entrance', 'lightspeed', ['lightSpeedInLeft', 'lightSpeedInRight']),
  ...defs('entrance', 'rotate', [
    'rotateIn',
    'rotateInDownLeft',
    'rotateInDownRight',
    'rotateInUpLeft',
    'rotateInUpRight',
  ]),
  ...defs('entrance', 'special', ['jackInTheBox', 'rollIn']),
  ...defs('entrance', 'slide', ['slideInDown', 'slideInLeft', 'slideInRight', 'slideInUp']),
  ...defs('entrance', 'zoom', ['zoomIn', 'zoomInDown', 'zoomInLeft', 'zoomInRight', 'zoomInUp']),
]

const EXIT: AnimationPresetDef[] = [
  ...defs('exit', 'back', ['backOutDown', 'backOutLeft', 'backOutRight', 'backOutUp']),
  ...defs('exit', 'bounce', ['bounceOut', 'bounceOutDown', 'bounceOutLeft', 'bounceOutRight', 'bounceOutUp']),
  ...defs('exit', 'fade', [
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
  ]),
  ...defs('exit', 'flip', ['flipOutX', 'flipOutY']),
  ...defs('exit', 'lightspeed', ['lightSpeedOutLeft', 'lightSpeedOutRight']),
  ...defs('exit', 'rotate', [
    'rotateOut',
    'rotateOutDownLeft',
    'rotateOutDownRight',
    'rotateOutUpLeft',
    'rotateOutUpRight',
  ]),
  ...defs('exit', 'special', ['hinge', 'rollOut']),
  ...defs('exit', 'slide', ['slideOutDown', 'slideOutLeft', 'slideOutRight', 'slideOutUp']),
  ...defs('exit', 'zoom', ['zoomOut', 'zoomOutDown', 'zoomOutLeft', 'zoomOutRight', 'zoomOutUp']),
]

export const ENTRANCE_ANIMATION_PRESETS = ENTRANCE
export const EXIT_ANIMATION_PRESETS = EXIT

const byId = new Map<string, AnimationPresetDef>()
for (const preset of [...ENTRANCE, ...EXIT]) byId.set(preset.id, preset)

export function animationPresetById(id: string | null | undefined): AnimationPresetDef | null {
  if (!id) return null
  return byId.get(id) ?? null
}

export function animateCssClass(presetId: string | null): string | null {
  const preset = animationPresetById(presetId)
  return preset ? `animate__${preset.animateClass}` : null
}

export const ANIMATION_EASING_OPTIONS = ['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out'] as const
export type AnimationEasing = (typeof ANIMATION_EASING_OPTIONS)[number]

export function parseAnimationEasing(value: unknown): AnimationEasing {
  if (typeof value === 'string' && (ANIMATION_EASING_OPTIONS as readonly string[]).includes(value)) {
    return value as AnimationEasing
  }
  return 'ease'
}

export const ANIMATION_PRESET_CATEGORY_ORDER: AnimationPresetCategory[] = [
  'fade',
  'slide',
  'zoom',
  'bounce',
  'back',
  'rotate',
  'flip',
  'lightspeed',
  'attention',
  'special',
]

export function animationPresetsByCategory(
  list: AnimationPresetDef[],
): Map<AnimationPresetCategory, AnimationPresetDef[]> {
  const map = new Map<AnimationPresetCategory, AnimationPresetDef[]>()
  for (const category of ANIMATION_PRESET_CATEGORY_ORDER) {
    map.set(category, [])
  }
  for (const preset of list) {
    const items = map.get(preset.category) ?? []
    items.push(preset)
    map.set(preset.category, items)
  }
  return map
}