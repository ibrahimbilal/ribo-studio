export interface StoryflowElementShadow {
  enabled: boolean
  color: string
  blur: number
  offsetX: number
  offsetY: number
  opacity: number
}

export type StoryflowMediaFit = 'contain' | 'cover'

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function parseHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase()
  return fallback
}

export function defaultStoryflowElementShadow(): StoryflowElementShadow {
  return {
    enabled: false,
    color: '#00000040',
    blur: 12,
    offsetX: 0,
    offsetY: 4,
    opacity: 0.35,
  }
}

export function parseStoryflowElementShadow(raw: unknown): StoryflowElementShadow {
  const base = defaultStoryflowElementShadow()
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

export function parseStoryflowMediaFit(value: unknown, fallback: StoryflowMediaFit = 'contain'): StoryflowMediaFit {
  return value === 'cover' ? 'cover' : fallback
}

export function clampUnit01(value: number, fallback = 0.5): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(1, Math.max(0, value))
}