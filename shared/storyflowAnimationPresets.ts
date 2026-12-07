export type AnimationPresetCategory = 'fade' | 'slide' | 'zoom' | 'bounce' | 'back'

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

const ENTRANCE: AnimationPresetDef[] = [
  { id: 'fadeIn', label: 'Fade In', category: 'fade', kind: 'entrance', animateClass: 'fadeIn', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'fadeInUp', label: 'Fade In Up', category: 'fade', kind: 'entrance', animateClass: 'fadeInUp', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'fadeInDown', label: 'Fade In Down', category: 'fade', kind: 'entrance', animateClass: 'fadeInDown', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'fadeInLeft', label: 'Fade In Left', category: 'fade', kind: 'entrance', animateClass: 'fadeInLeft', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'fadeInRight', label: 'Fade In Right', category: 'fade', kind: 'entrance', animateClass: 'fadeInRight', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'slideInUp', label: 'Slide In Up', category: 'slide', kind: 'entrance', animateClass: 'slideInUp', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'slideInDown', label: 'Slide In Down', category: 'slide', kind: 'entrance', animateClass: 'slideInDown', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'slideInLeft', label: 'Slide In Left', category: 'slide', kind: 'entrance', animateClass: 'slideInLeft', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'slideInRight', label: 'Slide In Right', category: 'slide', kind: 'entrance', animateClass: 'slideInRight', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'zoomIn', label: 'Zoom In', category: 'zoom', kind: 'entrance', animateClass: 'zoomIn', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'zoomInUp', label: 'Zoom In Up', category: 'zoom', kind: 'entrance', animateClass: 'zoomInUp', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'zoomInDown', label: 'Zoom In Down', category: 'zoom', kind: 'entrance', animateClass: 'zoomInDown', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'zoomInLeft', label: 'Zoom In Left', category: 'zoom', kind: 'entrance', animateClass: 'zoomInLeft', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'zoomInRight', label: 'Zoom In Right', category: 'zoom', kind: 'entrance', animateClass: 'zoomInRight', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'bounceIn', label: 'Bounce In', category: 'bounce', kind: 'entrance', animateClass: 'bounceIn', defaultDurationSec: 0.75, entryHidesBeforeStart: true },
  { id: 'bounceInUp', label: 'Bounce In Up', category: 'bounce', kind: 'entrance', animateClass: 'bounceInUp', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'bounceInDown', label: 'Bounce In Down', category: 'bounce', kind: 'entrance', animateClass: 'bounceInDown', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'bounceInLeft', label: 'Bounce In Left', category: 'bounce', kind: 'entrance', animateClass: 'bounceInLeft', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'bounceInRight', label: 'Bounce In Right', category: 'bounce', kind: 'entrance', animateClass: 'bounceInRight', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'backInUp', label: 'Back In Up', category: 'back', kind: 'entrance', animateClass: 'backInUp', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'backInDown', label: 'Back In Down', category: 'back', kind: 'entrance', animateClass: 'backInDown', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'backInLeft', label: 'Back In Left', category: 'back', kind: 'entrance', animateClass: 'backInLeft', defaultDurationSec: 1, entryHidesBeforeStart: true },
  { id: 'backInRight', label: 'Back In Right', category: 'back', kind: 'entrance', animateClass: 'backInRight', defaultDurationSec: 1, entryHidesBeforeStart: true },
]

const EXIT: AnimationPresetDef[] = [
  { id: 'fadeOut', label: 'Fade Out', category: 'fade', kind: 'exit', animateClass: 'fadeOut', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'fadeOutUp', label: 'Fade Out Up', category: 'fade', kind: 'exit', animateClass: 'fadeOutUp', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'fadeOutDown', label: 'Fade Out Down', category: 'fade', kind: 'exit', animateClass: 'fadeOutDown', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'fadeOutLeft', label: 'Fade Out Left', category: 'fade', kind: 'exit', animateClass: 'fadeOutLeft', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'fadeOutRight', label: 'Fade Out Right', category: 'fade', kind: 'exit', animateClass: 'fadeOutRight', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'slideOutUp', label: 'Slide Out Up', category: 'slide', kind: 'exit', animateClass: 'slideOutUp', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'slideOutDown', label: 'Slide Out Down', category: 'slide', kind: 'exit', animateClass: 'slideOutDown', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'slideOutLeft', label: 'Slide Out Left', category: 'slide', kind: 'exit', animateClass: 'slideOutLeft', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'slideOutRight', label: 'Slide Out Right', category: 'slide', kind: 'exit', animateClass: 'slideOutRight', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'zoomOut', label: 'Zoom Out', category: 'zoom', kind: 'exit', animateClass: 'zoomOut', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'zoomOutUp', label: 'Zoom Out Up', category: 'zoom', kind: 'exit', animateClass: 'zoomOutUp', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'zoomOutDown', label: 'Zoom Out Down', category: 'zoom', kind: 'exit', animateClass: 'zoomOutDown', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'zoomOutLeft', label: 'Zoom Out Left', category: 'zoom', kind: 'exit', animateClass: 'zoomOutLeft', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'zoomOutRight', label: 'Zoom Out Right', category: 'zoom', kind: 'exit', animateClass: 'zoomOutRight', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'bounceOut', label: 'Bounce Out', category: 'bounce', kind: 'exit', animateClass: 'bounceOut', defaultDurationSec: 0.75, entryHidesBeforeStart: false },
  { id: 'backOutUp', label: 'Back Out Up', category: 'back', kind: 'exit', animateClass: 'backOutUp', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'backOutDown', label: 'Back Out Down', category: 'back', kind: 'exit', animateClass: 'backOutDown', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'backOutLeft', label: 'Back Out Left', category: 'back', kind: 'exit', animateClass: 'backOutLeft', defaultDurationSec: 1, entryHidesBeforeStart: false },
  { id: 'backOutRight', label: 'Back Out Right', category: 'back', kind: 'exit', animateClass: 'backOutRight', defaultDurationSec: 1, entryHidesBeforeStart: false },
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