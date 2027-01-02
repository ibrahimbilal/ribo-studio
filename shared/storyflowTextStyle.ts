function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function parseHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase()
  return fallback
}

export const STORYFLOW_TEXT_SPLIT_BY = ['none', 'word', 'letter'] as const
export type StoryflowTextSplitBy = (typeof STORYFLOW_TEXT_SPLIT_BY)[number]

export const STORYFLOW_TEXT_STAGGER_ORDERS = ['forward', 'reverse', 'center', 'random'] as const
export type StoryflowTextStaggerOrder = (typeof STORYFLOW_TEXT_STAGGER_ORDERS)[number]

export const STORYFLOW_TEXT_ANIMATION_APPLIES = ['entrance', 'exit', 'both'] as const
export type StoryflowTextAnimationApplies = (typeof STORYFLOW_TEXT_ANIMATION_APPLIES)[number]

export interface StoryflowTextAnimationConfig {
  splitBy: StoryflowTextSplitBy
  staggerMs: number
  order: StoryflowTextStaggerOrder
  appliesTo: StoryflowTextAnimationApplies
}

export interface StoryflowTextShadow {
  enabled: boolean
  color: string
  blur: number
  offsetX: number
  offsetY: number
  opacity: number
}

export interface StoryflowTextStroke {
  enabled: boolean
  color: string
  width: number
}

export const STORYFLOW_TEXT_STAGGER_MS_MIN = 0
export const STORYFLOW_TEXT_STAGGER_MS_MAX = 2000
export const STORYFLOW_TEXT_STROKE_WIDTH_MAX = 20

export function defaultStoryflowTextAnimation(): StoryflowTextAnimationConfig {
  return {
    splitBy: 'none',
    staggerMs: 50,
    order: 'forward',
    appliesTo: 'both',
  }
}

export function defaultStoryflowTextShadow(): StoryflowTextShadow {
  return {
    enabled: false,
    color: '#000000',
    blur: 8,
    offsetX: 0,
    offsetY: 4,
    opacity: 0.6,
  }
}

export function defaultStoryflowTextStroke(): StoryflowTextStroke {
  return {
    enabled: false,
    color: '#000000',
    width: 2,
  }
}

function parseSplitBy(value: unknown): StoryflowTextSplitBy {
  if (value === 'word' || value === 'letter') return value
  return 'none'
}

function parseStaggerOrder(value: unknown): StoryflowTextStaggerOrder {
  if (
    value === 'reverse' ||
    value === 'center' ||
    value === 'random' ||
    value === 'forward'
  ) {
    return value
  }
  return 'forward'
}

function parseAppliesTo(value: unknown): StoryflowTextAnimationApplies {
  if (value === 'entrance' || value === 'exit') return value
  return 'both'
}

export function parseStoryflowTextAnimation(raw: unknown): StoryflowTextAnimationConfig {
  const base = defaultStoryflowTextAnimation()
  if (!raw || typeof raw !== 'object') return base
  const data = raw as Record<string, unknown>
  return {
    splitBy: parseSplitBy(data.splitBy),
    staggerMs: Math.min(
      STORYFLOW_TEXT_STAGGER_MS_MAX,
      Math.max(STORYFLOW_TEXT_STAGGER_MS_MIN, Math.round(numberOr(data.staggerMs, base.staggerMs))),
    ),
    order: parseStaggerOrder(data.order),
    appliesTo: parseAppliesTo(data.appliesTo),
  }
}

export function parseStoryflowTextShadow(raw: unknown): StoryflowTextShadow {
  const base = defaultStoryflowTextShadow()
  if (!raw || typeof raw !== 'object') return base
  const data = raw as Record<string, unknown>
  return {
    enabled: data.enabled === true,
    color: parseHexColor(data.color, base.color),
    blur: Math.min(80, Math.max(0, numberOr(data.blur, base.blur))),
    offsetX: Math.min(120, Math.max(-120, numberOr(data.offsetX, base.offsetX))),
    offsetY: Math.min(120, Math.max(-120, numberOr(data.offsetY, base.offsetY))),
    opacity: Math.min(1, Math.max(0, numberOr(data.opacity, base.opacity))),
  }
}

export function parseStoryflowTextStroke(raw: unknown): StoryflowTextStroke {
  const base = defaultStoryflowTextStroke()
  if (!raw || typeof raw !== 'object') return base
  const data = raw as Record<string, unknown>
  return {
    enabled: data.enabled === true,
    color: parseHexColor(data.color, base.color),
    width: Math.min(
      STORYFLOW_TEXT_STROKE_WIDTH_MAX,
      Math.max(0, numberOr(data.width, base.width)),
    ),
  }
}

/** Arabic / Hebrew / extended Arabic blocks and joining scripts that must not be split per grapheme. */
const JOINING_SCRIPT_RE =
  /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/

export function storyflowTextHasJoiningScript(content: string): boolean {
  return JOINING_SCRIPT_RE.test(content)
}

export function storyflowTextIsRtl(content: string): boolean {
  return storyflowTextHasJoiningScript(content)
}

/** Effective split mode (`letter` falls back to `word` for joining scripts). */
export function storyflowTextEffectiveSplitBy(
  content: string,
  splitBy: StoryflowTextSplitBy,
): StoryflowTextSplitBy {
  if (splitBy === 'letter' && storyflowTextHasJoiningScript(content)) return 'word'
  return splitBy
}

export function storyflowTextUsesSplitAnimation(config: StoryflowTextAnimationConfig): boolean {
  return config.splitBy !== 'none'
}

export function storyflowTextShadowPaintColor(shadow: StoryflowTextShadow): string {
  const raw = shadow.color.trim()
  const clampedOpacity = Math.min(1, Math.max(0, shadow.opacity))
  if (raw.startsWith('#')) {
    const hex = raw.slice(1)
    if (hex.length === 6) {
      const a = Math.round(clampedOpacity * 255)
        .toString(16)
        .padStart(2, '0')
      return `#${hex}${a}`
    }
  }
  return raw
}