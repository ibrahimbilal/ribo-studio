import type { ElementAnimationConfig } from './storyflowAnimation'
import {
  parseStoryflowContentAlignH,
  parseStoryflowContentAlignV,
  STORYFLOW_ICON_CONTENT_ALIGN_DEFAULT,
  STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT,
  type StoryflowContentAlignH,
  type StoryflowContentAlignV,
} from './storyflowLayout'
import {
  clampUnit01,
  defaultStoryflowElementShadow,
  parseStoryflowElementShadow,
  parseStoryflowMediaFit,
  type StoryflowElementShadow,
  type StoryflowMediaFit,
} from './storyflowVisualCommon'

export type { StoryflowElementShadow, StoryflowMediaFit }

export interface StoryflowElementBaseFields {
  id: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  opacity: number
  zIndex: number
  startTime: number
  endTime: number
  animation: ElementAnimationConfig
}

export const STORYFLOW_ICON_BADGE_SHAPES = ['none', 'circle', 'rounded'] as const
export type StoryflowIconBadgeShape = (typeof STORYFLOW_ICON_BADGE_SHAPES)[number]

export const STORYFLOW_CHART_KINDS = ['bar', 'line', 'pie', 'donut', 'progress'] as const
export type StoryflowChartKind = (typeof STORYFLOW_CHART_KINDS)[number]

export interface StoryflowChartDatum {
  label: string
  value: number
  color?: string
}

export const STORYFLOW_ATMOSPHERIC_EFFECT_KINDS = [
  'rain',
  'snow',
  'clouds',
  'smoke',
  'thunder',
  'fog',
  'embers',
  'dust',
  'sunbeams',
  'confetti',
] as const
export type StoryflowAtmosphericEffectKind = (typeof STORYFLOW_ATMOSPHERIC_EFFECT_KINDS)[number]

/** Legacy overlay kinds kept for safe load of older projects. */
export const STORYFLOW_LEGACY_EFFECT_KINDS = [
  'spotlight',
  'highlight',
  'glow',
  'underline',
  'particles',
  'highlight-box',
  'circle-draw',
  'underline-draw',
  'vignette',
  'blur',
] as const

export const STORYFLOW_EFFECT_KINDS = [...STORYFLOW_ATMOSPHERIC_EFFECT_KINDS, ...STORYFLOW_LEGACY_EFFECT_KINDS] as const
export type StoryflowEffectKind = (typeof STORYFLOW_EFFECT_KINDS)[number]

export const STORYFLOW_EFFECT_BLEND_MODES = ['normal', 'screen', 'lighter', 'multiply', 'overlay'] as const
export type StoryflowEffectBlendMode = (typeof STORYFLOW_EFFECT_BLEND_MODES)[number]

const EFFECT_KIND_ALIASES: Record<string, StoryflowEffectKind> = {
  rain: 'rain',
  snow: 'snow',
  clouds: 'clouds',
  smoke: 'smoke',
  thunder: 'thunder',
  fog: 'fog',
  embers: 'embers',
  dust: 'dust',
  sunbeams: 'sunbeams',
  confetti: 'confetti',
  highlight: 'highlight',
  'highlight-box': 'highlight-box',
  underline: 'underline',
  'underline-draw': 'underline-draw',
  spotlight: 'spotlight',
  glow: 'glow',
  particles: 'particles',
  'circle-draw': 'circle-draw',
  vignette: 'vignette',
  blur: 'blur',
}

export const STORYFLOW_CHARACTER_POSES = ['neutral', 'pointing', 'thinking', 'happy', 'working'] as const
export type StoryflowCharacterPose = (typeof STORYFLOW_CHARACTER_POSES)[number]

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function parseHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase()
  return fallback
}

function parseBadgeShape(value: unknown): StoryflowIconBadgeShape {
  if (value === 'circle' || value === 'rounded') return value
  return 'none'
}

function parseChartKind(value: unknown): StoryflowChartKind {
  if (typeof value === 'string' && (STORYFLOW_CHART_KINDS as readonly string[]).includes(value)) {
    return value as StoryflowChartKind
  }
  if (value === 'kpi') return 'progress'
  return 'bar'
}

function parseEffectBlendMode(value: unknown, fallback: StoryflowEffectBlendMode): StoryflowEffectBlendMode {
  if (typeof value === 'string' && (STORYFLOW_EFFECT_BLEND_MODES as readonly string[]).includes(value)) {
    return value as StoryflowEffectBlendMode
  }
  return fallback
}

function parseEffectKind(value: unknown): StoryflowEffectKind {
  if (typeof value === 'string') {
    const mapped = EFFECT_KIND_ALIASES[value]
    if (mapped) return mapped
  }
  return 'rain'
}

function parseCharacterPose(value: unknown): StoryflowCharacterPose {
  if (typeof value === 'string' && (STORYFLOW_CHARACTER_POSES as readonly string[]).includes(value)) {
    return value as StoryflowCharacterPose
  }
  return 'neutral'
}

function parseChartData(raw: unknown): StoryflowChartDatum[] {
  if (!Array.isArray(raw)) return []
  const rows: StoryflowChartDatum[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const data = item as Record<string, unknown>
    const label = typeof data.label === 'string' && data.label.trim() ? data.label.trim().slice(0, 80) : 'Item'
    const value = Math.max(0, numberOr(data.value, 0))
    const color =
      typeof data.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.color.trim())
        ? data.color.trim().toLowerCase()
        : undefined
    rows.push(color ? { label, value, color } : { label, value })
    if (rows.length >= 32) break
  }
  return rows
}

function parsePalette(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const colors: string[] = []
  for (const item of raw) {
    const color = parseHexColor(item, '')
    if (color) colors.push(color)
    if (colors.length >= 16) break
  }
  return colors
}

export interface StoryflowIconElement extends StoryflowElementBaseFields {
  kind: 'icon'
  iconId: string
  color: string
  strokeWidth: number
  alignH: StoryflowContentAlignH
  alignV: StoryflowContentAlignV
  badgeShape: StoryflowIconBadgeShape
  badgeFill: string
  badgePadding: number
  shadow: StoryflowElementShadow
  drawReveal: boolean
}

export interface StoryflowChartElement extends StoryflowElementBaseFields {
  kind: 'chart'
  chartKind: StoryflowChartKind
  title: string
  titleColor: string
  data: StoryflowChartDatum[]
  palette: string[]
  showLabels: boolean
  showGrid: boolean
  animateReveal: boolean
}

export interface StoryflowEffectElement extends StoryflowElementBaseFields {
  kind: 'effect'
  effectKind: StoryflowEffectKind
  color: string
  intensity: number
  speed: number
  windAngleDeg: number
  scale: number
  softness: number
  blendMode: StoryflowEffectBlendMode
  patternSeed: number
  /** Organic motion amount (smoke, fog, embers, dust, confetti, thunder branch jitter). */
  variation: number
  /** Thunder full-screen flash strength (0–1). */
  flashIntensity: number
  /** Thunder strikes per minute (approx). */
  strikeFrequency: number
}

export interface StoryflowCharacterElement extends StoryflowElementBaseFields {
  kind: 'character'
  catalogId?: string
  assetId?: string
  pose: StoryflowCharacterPose
  flipX: boolean
  accentColor: string
  alignH: StoryflowContentAlignH
  alignV: StoryflowContentAlignV
  shadow: StoryflowElementShadow
}

export interface StoryflowAnimalElement extends StoryflowElementBaseFields {
  kind: 'animal'
  catalogId?: string
  assetId?: string
  flipX: boolean
  flipY: boolean
  fit: StoryflowMediaFit
  accentColor: string
  alignH: StoryflowContentAlignH
  alignV: StoryflowContentAlignV
  shadow: StoryflowElementShadow
  outlineColor: string
}

/** @deprecated Use `StoryflowAnimalElement`. Legacy projects may still carry `kind: 'object'` until normalized. */
export interface StoryflowObjectElement extends Omit<StoryflowAnimalElement, 'kind'> {
  kind: 'object'
}

export type StoryflowExtendedElement =
  | StoryflowIconElement
  | StoryflowChartElement
  | StoryflowEffectElement
  | StoryflowCharacterElement
  | StoryflowAnimalElement
  | StoryflowObjectElement

export const DEFAULT_STORYFLOW_ICON_ID = 'star'

export function defaultIconElementSettings(): Pick<
  StoryflowIconElement,
  | 'iconId'
  | 'color'
  | 'strokeWidth'
  | 'alignH'
  | 'alignV'
  | 'badgeShape'
  | 'badgeFill'
  | 'badgePadding'
  | 'shadow'
  | 'drawReveal'
> {
  return {
    iconId: DEFAULT_STORYFLOW_ICON_ID,
    color: '#1f2937',
    strokeWidth: 2,
    alignH: STORYFLOW_ICON_CONTENT_ALIGN_DEFAULT.alignH,
    alignV: STORYFLOW_ICON_CONTENT_ALIGN_DEFAULT.alignV,
    badgeShape: 'none',
    badgeFill: '#3b82f6',
    badgePadding: 8,
    shadow: defaultStoryflowElementShadow(),
    drawReveal: false,
  }
}

export function defaultChartElementSettings(): Pick<
  StoryflowChartElement,
  'chartKind' | 'title' | 'titleColor' | 'data' | 'palette' | 'showLabels' | 'showGrid' | 'animateReveal'
> {
  return {
    chartKind: 'bar',
    title: '',
    titleColor: '#111827',
    data: [
      { label: 'A', value: 40 },
      { label: 'B', value: 65 },
      { label: 'C', value: 28 },
    ],
    palette: ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444'],
    showLabels: true,
    showGrid: true,
    animateReveal: true,
  }
}

export function defaultEffectExtendedFields(): Pick<
  StoryflowEffectElement,
  | 'windAngleDeg'
  | 'scale'
  | 'softness'
  | 'blendMode'
  | 'patternSeed'
  | 'variation'
  | 'flashIntensity'
  | 'strikeFrequency'
> {
  return {
    windAngleDeg: 0,
    scale: 1,
    softness: 0.55,
    blendMode: 'screen',
    patternSeed: 1,
    variation: 0.35,
    flashIntensity: 0.85,
    strikeFrequency: 8,
  }
}

export function defaultEffectElementSettings(): Pick<
  StoryflowEffectElement,
  'effectKind' | 'color' | 'intensity' | 'speed'
> &
  ReturnType<typeof defaultEffectExtendedFields> {
  return {
    effectKind: 'rain',
    color: '#94a3b8',
    intensity: 0.7,
    speed: 1,
    ...defaultEffectExtendedFields(),
  }
}

export function defaultCharacterElementSettings(): Pick<
  StoryflowCharacterElement,
  'pose' | 'flipX' | 'accentColor' | 'alignH' | 'alignV' | 'shadow'
> {
  return {
    pose: 'neutral',
    flipX: false,
    accentColor: '#3b82f6',
    alignH: STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignH,
    alignV: STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignV,
    shadow: defaultStoryflowElementShadow(),
  }
}

export function defaultAnimalElementSettings(): Pick<
  StoryflowAnimalElement,
  'flipX' | 'flipY' | 'fit' | 'accentColor' | 'alignH' | 'alignV' | 'shadow' | 'outlineColor'
> {
  return {
    flipX: false,
    flipY: false,
    fit: 'contain',
    accentColor: '#3b82f6',
    alignH: STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignH,
    alignV: STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignV,
    shadow: defaultStoryflowElementShadow(),
    outlineColor: '#000000',
  }
}

/** @deprecated Use `defaultAnimalElementSettings`. */
export const defaultObjectElementSettings = defaultAnimalElementSettings

export function parseExtendedStoryflowElement(
  kind: string,
  data: Record<string, unknown>,
  base: StoryflowElementBaseFields,
): StoryflowExtendedElement | null {
  if (kind === 'icon') {
    const iconId =
      typeof data.iconId === 'string' && data.iconId.trim() ? data.iconId.trim().slice(0, 120) : DEFAULT_STORYFLOW_ICON_ID
    const defaults = defaultIconElementSettings()
    return {
      ...base,
      kind: 'icon',
      iconId,
      color: parseHexColor(data.color, defaults.color),
      strokeWidth: Math.min(24, Math.max(0, numberOr(data.strokeWidth, defaults.strokeWidth))),
      alignH: parseStoryflowContentAlignH(data.alignH, defaults.alignH),
      alignV: parseStoryflowContentAlignV(data.alignV, defaults.alignV),
      badgeShape: parseBadgeShape(data.badgeShape),
      badgeFill: parseHexColor(data.badgeFill, defaults.badgeFill),
      badgePadding: Math.min(48, Math.max(0, numberOr(data.badgePadding, defaults.badgePadding))),
      shadow: parseStoryflowElementShadow(data.shadow),
      drawReveal: data.drawReveal === true,
    }
  }
  if (kind === 'chart') {
    const defaults = defaultChartElementSettings()
    const palette = parsePalette(data.palette)
    return {
      ...base,
      kind: 'chart',
      chartKind: parseChartKind(data.chartKind ?? data.chartType),
      title: typeof data.title === 'string' ? data.title.slice(0, 120) : defaults.title,
      titleColor: parseHexColor(data.titleColor, defaults.titleColor),
      data: parseChartData(data.data ?? data.items),
      palette: palette.length > 0 ? palette : defaults.palette,
      showLabels: data.showLabels !== false,
      showGrid: data.showGrid !== false,
      animateReveal: data.animateReveal !== false,
    }
  }
  if (kind === 'effect') {
    const defaults = defaultEffectElementSettings()
    const effectKind = parseEffectKind(data.effectKind ?? data.effectType)
    return {
      ...base,
      kind: 'effect',
      effectKind,
      color: parseHexColor(data.color, defaults.color),
      intensity: clampUnit01(numberOr(data.intensity, defaults.intensity)),
      speed: Math.min(8, Math.max(0.1, numberOr(data.speed, defaults.speed))),
      windAngleDeg: Math.min(60, Math.max(-60, numberOr(data.windAngleDeg ?? data.windAngle, defaults.windAngleDeg))),
      scale: Math.min(2.5, Math.max(0.4, numberOr(data.scale, defaults.scale))),
      softness: clampUnit01(numberOr(data.softness, defaults.softness)),
      blendMode: parseEffectBlendMode(data.blendMode, defaults.blendMode),
      patternSeed: Math.min(999_999, Math.max(1, Math.floor(numberOr(data.patternSeed ?? data.seed, defaults.patternSeed)))),
      variation: clampUnit01(numberOr(data.variation ?? data.turbulence, defaults.variation)),
      flashIntensity: clampUnit01(numberOr(data.flashIntensity, defaults.flashIntensity)),
      strikeFrequency: Math.min(24, Math.max(0.5, numberOr(data.strikeFrequency, defaults.strikeFrequency))),
    }
  }
  if (kind === 'character') {
    const catalogId = typeof data.catalogId === 'string' && data.catalogId.trim() ? data.catalogId.trim() : undefined
    const assetId = typeof data.assetId === 'string' && data.assetId.trim() ? data.assetId.trim() : undefined
    if (!catalogId && !assetId) return null
    const defaults = defaultCharacterElementSettings()
    return {
      ...base,
      kind: 'character',
      ...(catalogId ? { catalogId } : {}),
      ...(assetId ? { assetId } : {}),
      pose: parseCharacterPose(data.pose),
      flipX: data.flipX === true,
      accentColor: parseHexColor(data.accentColor, defaults.accentColor),
      alignH: parseStoryflowContentAlignH(data.alignH, defaults.alignH),
      alignV: parseStoryflowContentAlignV(data.alignV, defaults.alignV),
      shadow: parseStoryflowElementShadow(data.shadow),
    }
  }
  if (kind === 'animal' || kind === 'object') {
    const catalogId = typeof data.catalogId === 'string' && data.catalogId.trim() ? data.catalogId.trim() : undefined
    const assetId = typeof data.assetId === 'string' && data.assetId.trim() ? data.assetId.trim() : undefined
    if (!catalogId && !assetId) return null
    const defaults = defaultAnimalElementSettings()
    return {
      ...base,
      kind: 'animal',
      ...(catalogId ? { catalogId } : {}),
      ...(assetId ? { assetId } : {}),
      flipX: data.flipX === true,
      flipY: data.flipY === true,
      fit: parseStoryflowMediaFit(data.fit, defaults.fit),
      accentColor: parseHexColor(data.accentColor, defaults.accentColor),
      alignH: parseStoryflowContentAlignH(data.alignH, defaults.alignH),
      alignV: parseStoryflowContentAlignV(data.alignV, defaults.alignV),
      shadow: parseStoryflowElementShadow(data.shadow),
      outlineColor: parseHexColor(data.outlineColor, defaults.outlineColor),
    }
  }
  return null
}

export type StoryflowElementGeometry = Omit<StoryflowElementBaseFields, 'id'> & { animation?: ElementAnimationConfig }

export function createStoryflowIconElement(base: StoryflowElementGeometry & { id: string }): StoryflowIconElement {
  return { kind: 'icon', ...base, ...defaultIconElementSettings() }
}

export function createStoryflowChartElement(base: StoryflowElementGeometry & { id: string }): StoryflowChartElement {
  return { kind: 'chart', ...base, ...defaultChartElementSettings() }
}

export function createStoryflowEffectElement(base: StoryflowElementGeometry & { id: string }): StoryflowEffectElement {
  return { kind: 'effect', ...base, ...defaultEffectElementSettings() }
}

export function createStoryflowCharacterElement(
  base: StoryflowElementGeometry & { id: string },
  catalogId?: string,
  assetId?: string,
): StoryflowCharacterElement | null {
  if (!catalogId?.trim() && !assetId?.trim()) return null
  return {
    kind: 'character',
    ...base,
    ...defaultCharacterElementSettings(),
    ...(catalogId?.trim() ? { catalogId: catalogId.trim() } : {}),
    ...(assetId?.trim() ? { assetId: assetId.trim() } : {}),
  }
}

export function createStoryflowAnimalElement(
  base: StoryflowElementGeometry & { id: string },
  catalogId?: string,
  assetId?: string,
): StoryflowAnimalElement | null {
  if (!catalogId?.trim() && !assetId?.trim()) return null
  return {
    kind: 'animal',
    ...base,
    ...defaultAnimalElementSettings(),
    ...(catalogId?.trim() ? { catalogId: catalogId.trim() } : {}),
    ...(assetId?.trim() ? { assetId: assetId.trim() } : {}),
  }
}

/** @deprecated Use `createStoryflowAnimalElement`. */
export function createStoryflowObjectElement(
  base: StoryflowElementGeometry & { id: string },
  catalogId?: string,
  assetId?: string,
): StoryflowObjectElement | null {
  const animal = createStoryflowAnimalElement(base, catalogId, assetId)
  if (!animal) return null
  return { ...animal, kind: 'object' }
}

export function catalogMediaAssetIdsFromElement(el: StoryflowExtendedElement): string[] {
  if (el.kind === 'character' || el.kind === 'animal' || el.kind === 'object') {
    return el.assetId ? [el.assetId] : []
  }
  return []
}