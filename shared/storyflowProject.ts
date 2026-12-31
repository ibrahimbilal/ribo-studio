import {
  defaultElementAnimation,
  parseAnimation,
  sanitizeAnimation,
  type ElementAnimationConfig,
} from './storyflowAnimation'
import {
  clampElementGeometry,
  parseStoryflowContentAlignH,
  parseStoryflowContentAlignV,
  STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT,
  type StoryflowContentAlignH,
  type StoryflowContentAlignV,
} from './storyflowLayout'
import {
  parseBackgroundMusic,
  parseContinuousVoiceover,
  ensureSceneVoiceovers,
  parseSceneVoiceovers,
  narrationClipsSorted,
  parseNarrationClip,
  type StoryflowBackgroundMusic,
  type StoryflowContinuousVoiceover,
  type StoryflowNarrationClip,
  type StoryflowSceneVoiceover,
  type StoryflowVoiceoverBinding,
} from './storyflowVoiceover'
import { storyflowSceneSegments } from './storyflowTimeline'
import type {
  StoryflowTextAnimationConfig,
  StoryflowTextShadow,
  StoryflowTextStroke,
} from './storyflowTextStyle'
import {
  defaultStoryflowTextAnimation,
  defaultStoryflowTextShadow,
  defaultStoryflowTextStroke,
  parseStoryflowTextAnimation,
  parseStoryflowTextShadow,
  parseStoryflowTextStroke,
} from './storyflowTextStyle'
import {
  clampTransitionDuration,
  DEFAULT_TRANSITION_DURATION_SEC,
  parseSceneTransition,
  type StoryflowSceneTransition,
} from './storyflowTransition'
import {
  catalogMediaAssetIdsFromElement,
  parseExtendedStoryflowElement,
  STORYFLOW_LEGACY_OBJECT_ELEMENT_KIND,
  type StoryflowAnimalElement,
  type StoryflowExtendedElement,
} from './storyflowElements'
import {
  parseStoryflowSoundFxClips,
  type StoryflowSoundFxClip,
} from './storyflowSoundFx'

export type {
  StoryflowChartDatum,
  StoryflowChartElement,
  StoryflowChartKind,
  StoryflowCharacterElement,
  StoryflowCharacterPose,
  StoryflowEffectElement,
  StoryflowEffectKind,
  StoryflowIconBadgeShape,
  StoryflowIconElement,
  StoryflowAnimalElement,
} from './storyflowElements'
export {
  createStoryflowAnimalElement,
  createStoryflowCharacterElement,
  createStoryflowChartElement,
  createStoryflowEffectElement,
  createStoryflowIconElement,
  defaultAnimalElementSettings,
  defaultCharacterElementSettings,
  defaultChartElementSettings,
  defaultEffectElementSettings,
  defaultIconElementSettings,
  STORYFLOW_CHART_KINDS,
  STORYFLOW_CHARACTER_POSES,
  STORYFLOW_ATMOSPHERIC_EFFECT_KINDS,
  STORYFLOW_EFFECT_BLEND_MODES,
  STORYFLOW_EFFECT_KINDS,
  STORYFLOW_ICON_BADGE_SHAPES,
} from './storyflowElements'
export type { StoryflowAtmosphericEffectKind, StoryflowEffectBlendMode } from './storyflowElements'
export {
  atmosphericEffectPreset,
  isStoryflowAtmosphericEffectKind,
  isStoryflowLegacyEffectKind,
  STORYFLOW_EFFECT_COLOR_SWATCHES,
  buildPreviewEffectElement,
} from './storyflowEffectPresets'
export type { StoryflowSoundFxClip, StoryflowSoundFxLinkedTrigger, StoryflowSoundFxSource } from './storyflowSoundFx'
export {
  defaultStoryflowSoundFxClip,
  parseStoryflowSoundFxClip,
  soundFxAssetIdsInDocument,
  soundFxClipAudioKey,
  soundFxClipMixDurationSec,
  STORYFLOW_MAX_SOUND_FX_CLIPS,
} from './storyflowSoundFx'
export type {
  StoryflowCatalogKind,
  StoryflowPhotyCharacterCatalogItem,
  StoryflowPhotyCharacterDefinition,
  StoryflowPhotyCharactersManifest,
  StoryflowPhotyAnimalCatalogItem,
  StoryflowPhotyAnimalsManifest,
  StoryflowSoundFxKitManifest,
  StoryflowSoundFxKitItem,
} from './storyflowCatalog'
export { storyflowCatalogItemFilePath, storyflowSoundFxCatalogAssetKey } from './storyflowCatalog'
export { resolveStoryflowSoundFxGlobalStartSec } from './storyflowAudioTimeline'
export {
  parseStoryflowAnimalsManifest,
  parseStoryflowCharactersManifest,
  parseStoryflowSoundFxKitManifest,
  parseStoryflowVisualPackManifest,
} from './storyflowCatalogParse'

export type {
  StoryflowBackgroundMusic,
  StoryflowContinuousVoiceover,
  StoryflowNarrationClip,
  StoryflowSceneVoiceover,
  StoryflowVoiceoverBinding,
} from './storyflowVoiceover'
export type { StoryflowSceneTransition } from './storyflowTransition'

export const STORYFLOW_DOCUMENT_VERSION = 2
/** Non-effect layers use z-index below this; effects default at or above (preview canvas hides negative z). */
export const STORYFLOW_EFFECT_Z_BASE = 10_000
export const STORYFLOW_CANVAS_COLOR = '#ffffff'

export function sceneBackgroundColor(scene: Pick<StoryflowScene, 'backgroundColor'>): string {
  const value = scene.backgroundColor
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) return value.trim().toLowerCase()
  return STORYFLOW_CANVAS_COLOR
}

function parseSceneBackgroundColor(raw: unknown): string {
  if (typeof raw !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(raw.trim())) return STORYFLOW_CANVAS_COLOR
  return raw.trim().toLowerCase()
}
export const STORYFLOW_EXPORT_WIDTH = 1920
export const STORYFLOW_EXPORT_HEIGHT = 1080
export const STORYFLOW_PORTRAIT_WIDTH = 1080
export const STORYFLOW_PORTRAIT_HEIGHT = 1920
export const STORYFLOW_EXPORT_4K_WIDTH = 3840
export const STORYFLOW_EXPORT_4K_HEIGHT = 2160
export const STORYFLOW_PORTRAIT_4K_WIDTH = 2160
export const STORYFLOW_PORTRAIT_4K_HEIGHT = 3840

export interface StoryflowAspectRatioDefinition {
  id: string
  hd: { width: number; height: number }
  uhd: { width: number; height: number }
}

export const STORYFLOW_ASPECT_RATIOS = [
  {
    id: '16:9',
    hd: { width: STORYFLOW_EXPORT_WIDTH, height: STORYFLOW_EXPORT_HEIGHT },
    uhd: { width: STORYFLOW_EXPORT_4K_WIDTH, height: STORYFLOW_EXPORT_4K_HEIGHT },
  },
  {
    id: '9:16',
    hd: { width: STORYFLOW_PORTRAIT_WIDTH, height: STORYFLOW_PORTRAIT_HEIGHT },
    uhd: { width: STORYFLOW_PORTRAIT_4K_WIDTH, height: STORYFLOW_PORTRAIT_4K_HEIGHT },
  },
  {
    id: '1:1',
    hd: { width: 1080, height: 1080 },
    uhd: { width: 2160, height: 2160 },
  },
  {
    id: '4:5',
    hd: { width: 1080, height: 1350 },
    uhd: { width: 2160, height: 2700 },
  },
  {
    id: '4:3',
    hd: { width: 1440, height: 1080 },
    uhd: { width: 2880, height: 2160 },
  },
  {
    id: '21:9',
    hd: { width: 2560, height: 1080 },
    uhd: { width: 5120, height: 2160 },
  },
] as const satisfies readonly StoryflowAspectRatioDefinition[]

export type StoryflowAspectRatioId = (typeof STORYFLOW_ASPECT_RATIOS)[number]['id']

const STORYFLOW_EXPORT_SIZE_PAIRS: ReadonlyArray<readonly [number, number]> = STORYFLOW_ASPECT_RATIOS.flatMap(
  (aspect) => [
    [aspect.hd.width, aspect.hd.height],
    [aspect.uhd.width, aspect.uhd.height],
  ],
)

export function storyflowAspectRatioById(id: string): (typeof STORYFLOW_ASPECT_RATIOS)[number] | undefined {
  return STORYFLOW_ASPECT_RATIOS.find((aspect) => aspect.id === id)
}

export function storyflowIsValidExportSize(width: number, height: number): boolean {
  return STORYFLOW_EXPORT_SIZE_PAIRS.some(([w, h]) => w === width && h === height)
}

export function storyflowExportIsUhd(width: number, height: number): boolean {
  return STORYFLOW_ASPECT_RATIOS.some((aspect) => aspect.uhd.width === width && aspect.uhd.height === height)
}

export function storyflowAspectRatioFromExport(
  exportSettings: Pick<StoryflowExportSettings, 'width' | 'height'>,
): StoryflowAspectRatioId {
  const { width, height } = exportSettings
  for (const aspect of STORYFLOW_ASPECT_RATIOS) {
    if (
      (aspect.hd.width === width && aspect.hd.height === height) ||
      (aspect.uhd.width === width && aspect.uhd.height === height)
    ) {
      return aspect.id
    }
  }
  const ratio = width / Math.max(1, height)
  let best: StoryflowAspectRatioId = '16:9'
  let bestDelta = Number.POSITIVE_INFINITY
  for (const aspect of STORYFLOW_ASPECT_RATIOS) {
    const target = aspect.hd.width / aspect.hd.height
    const delta = Math.abs(Math.log(ratio / target))
    if (delta < bestDelta) {
      bestDelta = delta
      best = aspect.id
    }
  }
  return best
}

export function storyflowExportSizeForAspect(
  aspect: StoryflowAspectRatioId,
  uhd: boolean,
): Pick<StoryflowExportSettings, 'width' | 'height'> {
  const definition = storyflowAspectRatioById(aspect) ?? STORYFLOW_ASPECT_RATIOS[0]!
  return uhd ? definition.uhd : definition.hd
}

export function storyflowResolutionOptionsForAspect(aspect: StoryflowAspectRatioId): Array<{
  width: number
  height: number
  label: string
}> {
  const definition = storyflowAspectRatioById(aspect) ?? STORYFLOW_ASPECT_RATIOS[0]!
  return [
    {
      width: definition.hd.width,
      height: definition.hd.height,
      label: `${definition.hd.width} × ${definition.hd.height}`,
    },
    {
      width: definition.uhd.width,
      height: definition.uhd.height,
      label: `${definition.uhd.width} × ${definition.uhd.height}`,
    },
  ]
}

function parseExportDimensions(raw: Record<string, unknown>): Pick<StoryflowExportSettings, 'width' | 'height'> {
  const width = Math.round(numberOr(raw.width, STORYFLOW_EXPORT_WIDTH))
  const height = Math.round(numberOr(raw.height, STORYFLOW_EXPORT_HEIGHT))
  if (storyflowIsValidExportSize(width, height)) return { width, height }
  return { width: STORYFLOW_EXPORT_WIDTH, height: STORYFLOW_EXPORT_HEIGHT }
}
export const STORYFLOW_DEFAULT_FPS = 30
export const STORYFLOW_MAX_SCENES = 50
export const STORYFLOW_MAX_ELEMENTS_PER_SCENE = 100
export const STORYFLOW_MAX_IMAGE_BYTES = 40 * 1024 * 1024
export const STORYFLOW_MAX_VIDEO_BYTES = 200 * 1024 * 1024
export const DEFAULT_SCENE_DURATION_SEC = 5
export const DEFAULT_STORYFLOW_PROJECT_NAME = 'Untitled story'
export const MIN_SCENE_DURATION_SEC = 0.5
export const MAX_SCENE_DURATION_SEC = 600
/** Matches scene duration number input step in StoryFlow. */
export const SCENE_DURATION_STEP_SEC = 0.5

export const STORYFLOW_FONT_FAMILIES = ['Inter', 'Montserrat', 'Oswald', 'Anton', 'Bebas Neue'] as const
export type StoryflowFontFamily = (typeof STORYFLOW_FONT_FAMILIES)[number]

export type StoryflowTextAlign = 'left' | 'center' | 'right'
export const STORYFLOW_SHAPE_KINDS = ['rect', 'ellipse', 'triangle', 'arrow', 'line'] as const
export type StoryflowShapeKind = (typeof STORYFLOW_SHAPE_KINDS)[number]

export function isStoryflowShapeKind(value: unknown): value is StoryflowShapeKind {
  return typeof value === 'string' && (STORYFLOW_SHAPE_KINDS as readonly string[]).includes(value)
}
export type StoryflowElementKind =
  | 'image'
  | 'video'
  | 'text'
  | 'shape'
  | 'icon'
  | 'chart'
  | 'effect'
  | 'character'
  | 'animal'

export interface StoryflowElementBase {
  id: string
  kind: StoryflowElementKind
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

export interface StoryflowImageElement extends StoryflowElementBase {
  kind: 'image'
  assetId: string
  sourceWidth: number
  sourceHeight: number
  alignH: StoryflowContentAlignH
  alignV: StoryflowContentAlignV
}

export interface StoryflowVideoElement extends StoryflowElementBase {
  kind: 'video'
  assetId: string
  sourceWidth: number
  sourceHeight: number
  sourceDurationSec: number
  alignH: StoryflowContentAlignH
  alignV: StoryflowContentAlignV
}

export type {
  StoryflowTextAnimationApplies,
  StoryflowTextAnimationConfig,
  StoryflowTextShadow,
  StoryflowTextSplitBy,
  StoryflowTextStaggerOrder,
  StoryflowTextStroke,
} from './storyflowTextStyle'

export {
  defaultStoryflowTextAnimation,
  defaultStoryflowTextShadow,
  defaultStoryflowTextStroke,
  parseStoryflowTextAnimation,
  parseStoryflowTextShadow,
  parseStoryflowTextStroke,
} from './storyflowTextStyle'

export interface StoryflowTextElement extends StoryflowElementBase {
  kind: 'text'
  content: string
  fontFamily: StoryflowFontFamily
  fontSize: number
  fontWeight: number
  color: string
  textAlign: StoryflowTextAlign
  textAnimation?: StoryflowTextAnimationConfig
  textShadow?: StoryflowTextShadow
  textStroke?: StoryflowTextStroke
}

export interface StoryflowShapeElement extends StoryflowElementBase {
  kind: 'shape'
  shapeKind: StoryflowShapeKind
  fill: string
  stroke: string
  strokeWidth: number
}

export type StoryflowElement =
  | StoryflowImageElement
  | StoryflowVideoElement
  | StoryflowTextElement
  | StoryflowShapeElement
  | StoryflowExtendedElement

export interface StoryflowScene {
  id: string
  name: string
  durationSec: number
  elements: StoryflowElement[]
  voiceovers: StoryflowSceneVoiceover[]
  /** Solid fill behind elements (and behind `backgroundAssetId` image). */
  backgroundColor?: string
  /** Full-scene background image from the project's background asset library. */
  backgroundAssetId?: string
  transition?: StoryflowSceneTransition
  transitionDurationSec?: number
}

export interface StoryflowExportSettings {
  width: number
  height: number
  fps: number
}

export interface StoryflowDocument {
  version: 2
  id: string
  name: string
  scenes: StoryflowScene[]
  activeSceneId: string
  export: StoryflowExportSettings
  updatedAt: number
  continuousVoiceover?: StoryflowContinuousVoiceover | null
  backgroundMusic?: StoryflowBackgroundMusic | null
  /** Image asset ids uploaded as scene backgrounds (IndexedDB refs). */
  backgroundAssetIds?: string[]
  /** Narration clips placed on the project timeline (not tied to a single scene). */
  narrationClips?: StoryflowNarrationClip[]
  /** Timeline sound-effect clips (catalog or uploaded audio). */
  soundFxClips?: StoryflowSoundFxClip[]
}

function newId(): string {
  return crypto.randomUUID()
}

function clampOpacity(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.min(1, Math.max(0, value))
}

function clampRotation(value: number): number {
  if (!Number.isFinite(value)) return 0
  let r = value % 360
  if (r > 180) r -= 360
  if (r < -180) r += 360
  return r
}

function clampSceneDuration(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SCENE_DURATION_SEC
  const clamped = Math.min(MAX_SCENE_DURATION_SEC, Math.max(MIN_SCENE_DURATION_SEC, value))
  const stepped = Math.round(clamped / SCENE_DURATION_STEP_SEC) * SCENE_DURATION_STEP_SEC
  return Number(stepped.toFixed(1))
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function parseFontFamily(value: unknown): StoryflowFontFamily {
  if (typeof value === 'string' && (STORYFLOW_FONT_FAMILIES as readonly string[]).includes(value)) {
    return value as StoryflowFontFamily
  }
  return 'Inter'
}

function parseTextAlign(value: unknown): StoryflowTextAlign {
  if (value === 'center' || value === 'right') return value
  return 'left'
}

function parseShapeKind(value: unknown): StoryflowShapeKind {
  return isStoryflowShapeKind(value) ? value : 'rect'
}

function parseElementBase(raw: Record<string, unknown>, durationSec: number): Omit<StoryflowElementBase, 'kind'> | null {
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  const geom = clampElementGeometry(
    numberOr(raw.x, 0),
    numberOr(raw.y, 0),
    numberOr(raw.width, 120),
    numberOr(raw.height, 80),
  )
  const startTime = Math.max(0, numberOr(raw.startTime, 0))
  const endTime = Math.min(durationSec, Math.max(startTime, numberOr(raw.endTime, durationSec)))
  const animation = sanitizeAnimation(parseAnimation(raw.animation, durationSec), durationSec, startTime, endTime)
  return {
    id: raw.id.trim(),
    x: geom.x,
    y: geom.y,
    width: geom.width,
    height: geom.height,
    rotation: clampRotation(numberOr(raw.rotation, 0)),
    opacity: clampOpacity(numberOr(raw.opacity, 1)),
    zIndex: Math.round(numberOr(raw.zIndex, 0)),
    startTime,
    endTime,
    animation,
  }
}

function parseElement(raw: unknown, durationSec: number): StoryflowElement | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  const base = parseElementBase(data, durationSec)
  if (!base) return null
  const kind = data.kind
  if (kind === 'image') {
    if (typeof data.assetId !== 'string' || !data.assetId.trim()) return null
    return {
      ...base,
      kind: 'image',
      assetId: data.assetId.trim(),
      sourceWidth: Math.max(1, Math.round(numberOr(data.sourceWidth, 1))),
      sourceHeight: Math.max(1, Math.round(numberOr(data.sourceHeight, 1))),
      alignH: parseStoryflowContentAlignH(data.alignH, STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignH),
      alignV: parseStoryflowContentAlignV(data.alignV, STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignV),
    }
  }
  if (kind === 'video') {
    if (typeof data.assetId !== 'string' || !data.assetId.trim()) return null
    return {
      ...base,
      kind: 'video',
      assetId: data.assetId.trim(),
      sourceWidth: Math.max(1, Math.round(numberOr(data.sourceWidth, 1))),
      sourceHeight: Math.max(1, Math.round(numberOr(data.sourceHeight, 1))),
      sourceDurationSec: Math.max(0.01, numberOr(data.sourceDurationSec, 1)),
      alignH: parseStoryflowContentAlignH(data.alignH, STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignH),
      alignV: parseStoryflowContentAlignV(data.alignV, STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignV),
    }
  }
  if (kind === 'text') {
    const el: StoryflowTextElement = {
      ...base,
      kind: 'text',
      content: typeof data.content === 'string' ? data.content : 'Text',
      fontFamily: parseFontFamily(data.fontFamily),
      fontSize: Math.min(400, Math.max(8, Math.round(numberOr(data.fontSize, 48)))),
      fontWeight: Math.min(900, Math.max(100, Math.round(numberOr(data.fontWeight, 600)))),
      color: typeof data.color === 'string' && data.color ? data.color : '#111827',
      textAlign: parseTextAlign(data.textAlign),
    }
    if (data.textAnimation !== undefined) {
      el.textAnimation = parseStoryflowTextAnimation(data.textAnimation)
    }
    if (data.textShadow !== undefined) {
      el.textShadow = parseStoryflowTextShadow(data.textShadow)
    }
    if (data.textStroke !== undefined) {
      el.textStroke = parseStoryflowTextStroke(data.textStroke)
    }
    return el
  }
  if (kind === 'shape') {
    return {
      ...base,
      kind: 'shape',
      shapeKind: parseShapeKind(data.shapeKind),
      fill: typeof data.fill === 'string' ? data.fill : '#e5e7eb',
      stroke: typeof data.stroke === 'string' ? data.stroke : '#9ca3af',
      strokeWidth: Math.min(48, Math.max(0, Math.round(numberOr(data.strokeWidth, 2)))),
    }
  }
  if (
    kind === 'icon' ||
    kind === 'chart' ||
    kind === 'effect' ||
    kind === 'character' ||
    kind === 'animal' ||
    kind === 'object'
  ) {
    // `object` is legacy on-disk only; parseExtendedStoryflowElement migrates to `animal`.
    return parseExtendedStoryflowElement(kind, data, base)
  }
  return null
}

function parseScene(raw: unknown): StoryflowScene | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (typeof data.id !== 'string' || !data.id.trim()) return null
  const durationSec = clampSceneDuration(numberOr(data.durationSec, DEFAULT_SCENE_DURATION_SEC))
  const elements: StoryflowElement[] = []
  if (Array.isArray(data.elements)) {
    for (const item of data.elements) {
      const el = parseElement(item, durationSec)
      if (el) elements.push(el)
    }
  }
  elements.sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id))
  const sceneId = data.id.trim()
  const voiceovers = parseSceneVoiceovers(sceneId, data.voiceovers, data.voiceover)
  const transition = parseSceneTransition(data.transition)
  const transitionDurationSec =
    transition === 'cut'
      ? 0
      : clampTransitionDuration(numberOr(data.transitionDurationSec, DEFAULT_TRANSITION_DURATION_SEC), durationSec)
  const backgroundAssetId =
    typeof data.backgroundAssetId === 'string' && data.backgroundAssetId.trim() ? data.backgroundAssetId.trim() : undefined
  const backgroundColor = parseSceneBackgroundColor(data.backgroundColor)
  return {
    id: sceneId,
    name: typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 80) : 'Scene',
    durationSec,
    elements,
    voiceovers,
    backgroundColor,
    ...(backgroundAssetId ? { backgroundAssetId } : {}),
    ...(transition !== 'cut' ? { transition, transitionDurationSec } : {}),
  }
}

export function createStoryflowScene(name = 'Scene'): StoryflowScene {
  const durationSec = DEFAULT_SCENE_DURATION_SEC
  return {
    id: newId(),
    name: name.slice(0, 80),
    durationSec,
    elements: [],
    voiceovers: [],
    backgroundColor: STORYFLOW_CANVAS_COLOR,
  }
}

export function createStoryflowDocument(name = DEFAULT_STORYFLOW_PROJECT_NAME): StoryflowDocument {
  const scene = createStoryflowScene('Scene 1')
  const now = Date.now()
  return {
    version: STORYFLOW_DOCUMENT_VERSION,
    id: newId(),
    name: name.slice(0, 80),
    scenes: [scene],
    activeSceneId: scene.id,
    export: {
      width: STORYFLOW_EXPORT_WIDTH,
      height: STORYFLOW_EXPORT_HEIGHT,
      fps: STORYFLOW_DEFAULT_FPS,
    },
    updatedAt: now,
    narrationClips: [],
    soundFxClips: [],
  }
}

function parseNarrationClipsList(raw: unknown): StoryflowNarrationClip[] {
  if (!Array.isArray(raw)) return []
  const list: StoryflowNarrationClip[] = []
  for (const item of raw) {
    const clip = parseNarrationClip(item)
    if (clip) list.push(clip)
  }
  return narrationClipsSorted(list)
}

function migrateLegacySceneVoiceoversToNarrationClips(
  scenes: StoryflowScene[],
  parsedNarration: StoryflowNarrationClip[],
): StoryflowNarrationClip[] {
  if (parsedNarration.length > 0) {
    for (const scene of scenes) scene.voiceovers = []
    return parsedNarration
  }
  const segments = storyflowSceneSegments(scenes)
  const migrated: StoryflowNarrationClip[] = []
  for (const scene of scenes) {
    ensureSceneVoiceovers(scene.id, scene)
    const segment = segments.find((item) => item.sceneId === scene.id)
    const sceneStart = segment?.startSec ?? 0
    for (const vo of scene.voiceovers) {
      migrated.push({
        ...vo,
        startOffsetSec: Math.max(0, sceneStart + vo.startOffsetSec),
      })
    }
    scene.voiceovers = []
  }
  return narrationClipsSorted(migrated)
}

export function parseStoryflowDocument(raw: unknown): StoryflowDocument | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (data.version !== 1 && data.version !== STORYFLOW_DOCUMENT_VERSION) return null
  if (typeof data.id !== 'string' || !data.id.trim()) return null
  const fallback = createStoryflowDocument()
  const scenes: StoryflowScene[] = []
  if (Array.isArray(data.scenes)) {
    for (const item of data.scenes) {
      const scene = parseScene(item)
      if (scene) scenes.push(scene)
    }
  }
  if (scenes.length === 0) scenes.push(createStoryflowScene('Scene 1'))
  let activeSceneId = typeof data.activeSceneId === 'string' ? data.activeSceneId : scenes[0]!.id
  if (!scenes.some((s) => s.id === activeSceneId)) activeSceneId = scenes[0]!.id
  const exp = data.export && typeof data.export === 'object' ? (data.export as Record<string, unknown>) : {}
  const continuousVoiceover = parseContinuousVoiceover(data.continuousVoiceover)
  const backgroundMusic = parseBackgroundMusic(data.backgroundMusic)
  const backgroundAssetIds = parseIdList(data.backgroundAssetIds)
  const narrationClips = migrateLegacySceneVoiceoversToNarrationClips(
    scenes,
    parseNarrationClipsList(data.narrationClips),
  )
  const soundFxClips = parseStoryflowSoundFxClips(data.soundFxClips)
  const document: StoryflowDocument = {
    version: STORYFLOW_DOCUMENT_VERSION,
    id: data.id.trim(),
    name:
      typeof data.name === 'string' && data.name.trim()
        ? data.name.trim().slice(0, 80)
        : DEFAULT_STORYFLOW_PROJECT_NAME,
    scenes: scenes.slice(0, STORYFLOW_MAX_SCENES),
    activeSceneId,
    export: {
      ...parseExportDimensions(exp),
      fps: Math.min(60, Math.max(24, Math.round(numberOr(exp.fps, STORYFLOW_DEFAULT_FPS)))),
    },
    updatedAt: numberOr(data.updatedAt, Date.now()),
    ...(continuousVoiceover ? { continuousVoiceover } : {}),
    ...(backgroundMusic ? { backgroundMusic } : {}),
    ...(backgroundAssetIds.length > 0 ? { backgroundAssetIds } : {}),
    narrationClips,
    ...(soundFxClips.length > 0 ? { soundFxClips } : {}),
  }
  for (const scene of document.scenes) {
    ensureSceneVoiceovers(scene.id, scene)
  }
  return document
}

function parseIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const ids: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string' || !item.trim()) continue
    const id = item.trim()
    if (!ids.includes(id)) ids.push(id)
  }
  return ids
}

function migrateLegacyObjectElementsInPlace(document: StoryflowDocument): void {
  for (const scene of document.scenes) {
    for (const el of scene.elements) {
      const rawKind = (el as { kind: string }).kind
      if (rawKind !== STORYFLOW_LEGACY_OBJECT_ELEMENT_KIND) continue
      ;(el as StoryflowAnimalElement).kind = 'animal'
    }
  }
}

/** Raise layers that used negative z-index so they are not hidden behind the editor background plane. */
function repairNegativeElementZIndex(scene: StoryflowScene): void {
  if (scene.elements.length === 0) return
  const minZ = Math.min(...scene.elements.map((e) => e.zIndex))
  if (minZ >= 0) return
  const shift = -minZ
  for (const el of scene.elements) el.zIndex += shift
}

export function normalizeStoryflowDocument(document: StoryflowDocument): StoryflowDocument {
  if (!document.narrationClips) document.narrationClips = []
  document.narrationClips = narrationClipsSorted(document.narrationClips)
  if (!document.soundFxClips) document.soundFxClips = []
  document.soundFxClips = parseStoryflowSoundFxClips(document.soundFxClips)
  migrateLegacyObjectElementsInPlace(document)
  for (const scene of document.scenes) {
    repairNegativeElementZIndex(scene)
    ensureSceneVoiceovers(scene.id, scene)
    if (scene.backgroundAssetId && !scene.backgroundAssetId.trim()) delete scene.backgroundAssetId
    scene.backgroundColor = sceneBackgroundColor(scene)
    for (const el of scene.elements) {
      if (el.kind !== 'video') continue
      const naturalEnd = videoElementClipEndTime(scene.durationSec, el.sourceDurationSec, el.startTime)
      if (el.endTime > naturalEnd + 0.001) el.endTime = naturalEnd
    }
  }
  if (document.backgroundAssetIds?.length) {
    document.backgroundAssetIds = parseIdList(document.backgroundAssetIds)
    if (document.backgroundAssetIds.length === 0) delete document.backgroundAssetIds
  }
  return document
}

export function assetIdsInDocument(doc: StoryflowDocument): string[] {
  const ids: string[] = []
  if (doc.backgroundAssetIds?.length) ids.push(...doc.backgroundAssetIds)
  for (const scene of doc.scenes) {
    if (scene.backgroundAssetId) ids.push(scene.backgroundAssetId)
    for (const el of scene.elements) {
      if ((el.kind === 'image' || el.kind === 'video') && el.assetId) ids.push(el.assetId)
      if (el.kind === 'character' || el.kind === 'animal') {
        ids.push(...catalogMediaAssetIdsFromElement(el))
      }
    }
  }
  return [...new Set(ids)]
}

export function activeScene(doc: StoryflowDocument): StoryflowScene {
  return doc.scenes.find((s) => s.id === doc.activeSceneId) ?? doc.scenes[0]!
}

export function nextZIndex(scene: StoryflowScene): number {
  if (scene.elements.length === 0) return 0
  return Math.max(...scene.elements.map((e) => e.zIndex)) + 1
}

/** Default z-index for new non-effect layers: stays below the effect band unless the user reorders. */
export function nextZIndexBelowEffects(scene: StoryflowScene): number {
  const nonEffects = scene.elements.filter((e) => e.kind !== 'effect')
  if (nonEffects.length === 0) return 0
  const next = Math.max(...nonEffects.map((e) => e.zIndex)) + 1
  if (next >= STORYFLOW_EFFECT_Z_BASE) return STORYFLOW_EFFECT_Z_BASE - 1
  const effects = scene.elements.filter((e) => e.kind === 'effect')
  if (effects.length === 0) return next
  const minEffectZ = Math.min(...effects.map((e) => e.zIndex))
  return next < minEffectZ ? next : STORYFLOW_EFFECT_Z_BASE - 1
}

/** Default z-index for new effects: top of the stack, above the content band. */
export function nextZIndexForEffect(scene: StoryflowScene): number {
  const effects = scene.elements.filter((e) => e.kind === 'effect')
  const nonEffects = scene.elements.filter((e) => e.kind !== 'effect')
  const maxNon = nonEffects.length ? Math.max(...nonEffects.map((e) => e.zIndex)) : -1
  const floor = Math.max(STORYFLOW_EFFECT_Z_BASE, maxNon + 1)
  if (effects.length === 0) return floor
  return Math.max(floor, Math.max(...effects.map((e) => e.zIndex)) + 1)
}

function touchSceneTiming(el: StoryflowElement, durationSec: number): void {
  el.startTime = 0
  el.endTime =
    el.kind === 'video'
      ? videoElementClipEndTime(durationSec, el.sourceDurationSec, 0)
      : durationSec
  el.animation = sanitizeAnimation(el.animation ?? defaultElementAnimation(), durationSec, el.startTime, el.endTime)
}

export function addScene(doc: StoryflowDocument, name?: string): StoryflowScene | null {
  if (doc.scenes.length >= STORYFLOW_MAX_SCENES) return null
  const scene = createStoryflowScene(name ?? `Scene ${doc.scenes.length + 1}`)
  doc.scenes.push(scene)
  doc.activeSceneId = scene.id
  return scene
}

export function duplicateScene(doc: StoryflowDocument, sceneId: string): StoryflowScene | null {
  const source = doc.scenes.find((s) => s.id === sceneId)
  if (!source || doc.scenes.length >= STORYFLOW_MAX_SCENES) return null
  const copy = createStoryflowScene(`${source.name} copy`)
  copy.durationSec = source.durationSec
  copy.voiceovers = []
  copy.elements = source.elements.map((el) => ({
    ...JSON.parse(JSON.stringify(el)) as StoryflowElement,
    id: newId(),
  }))
  for (const el of copy.elements) touchSceneTiming(el, copy.durationSec)
  if (source.backgroundAssetId) copy.backgroundAssetId = source.backgroundAssetId
  copy.backgroundColor = sceneBackgroundColor(source)
  doc.scenes.push(copy)
  doc.activeSceneId = copy.id
  return copy
}

export function deleteScene(doc: StoryflowDocument, sceneId: string): boolean {
  if (doc.scenes.length <= 1) return false
  const index = doc.scenes.findIndex((s) => s.id === sceneId)
  if (index === -1) return false
  doc.scenes.splice(index, 1)
  if (doc.activeSceneId === sceneId) {
    doc.activeSceneId = doc.scenes[Math.min(index, doc.scenes.length - 1)]!.id
  }
  return true
}

export function reorderScenes(doc: StoryflowDocument, fromIndex: number, toIndex: number): void {
  if (fromIndex < 0 || fromIndex >= doc.scenes.length) return
  if (toIndex < 0 || toIndex >= doc.scenes.length) return
  if (fromIndex === toIndex) return
  const [item] = doc.scenes.splice(fromIndex, 1)
  if (!item) return
  doc.scenes.splice(toIndex, 0, item)
}

export interface SceneDurationConflict {
  elementId: string
  kind: StoryflowElementKind
  endTime: number
}

export function sceneDurationConflicts(scene: StoryflowScene, durationSec: number): SceneDurationConflict[] {
  const next = clampSceneDuration(durationSec)
  const conflicts: SceneDurationConflict[] = []
  for (const el of scene.elements) {
    if (el.endTime > next + 0.001 || el.startTime > next) {
      conflicts.push({ elementId: el.id, kind: el.kind, endTime: el.endTime })
    }
  }
  return conflicts
}

export function setSceneDuration(scene: StoryflowScene, durationSec: number): void {
  const previousDuration = scene.durationSec
  scene.durationSec = clampSceneDuration(durationSec)
  for (const el of scene.elements) {
    el.startTime = Math.min(el.startTime, scene.durationSec)
    if (el.kind === 'video') {
      el.endTime = videoElementClipEndTime(scene.durationSec, el.sourceDurationSec, el.startTime)
    } else if (scene.durationSec > previousDuration) {
      el.endTime = scene.durationSec
    } else {
      el.endTime = Math.min(el.endTime, scene.durationSec)
    }
    el.animation = sanitizeAnimation(el.animation, scene.durationSec, el.startTime, el.endTime)
  }
}

export function createDefaultTextElement(
  scene: StoryflowScene,
  canvasW = STORYFLOW_EXPORT_WIDTH,
  canvasH = STORYFLOW_EXPORT_HEIGHT,
): StoryflowTextElement {
  const w = 640
  const h = 120
  const el: StoryflowTextElement = {
    id: newId(),
    kind: 'text',
    x: Math.round((canvasW - w) / 2),
    y: Math.round((canvasH - h) / 2),
    width: w,
    height: h,
    rotation: 0,
    opacity: 1,
    zIndex: nextZIndexBelowEffects(scene),
    startTime: 0,
    endTime: scene.durationSec,
    animation: defaultElementAnimation(),
    content: 'Your text here',
    fontFamily: 'Inter',
    fontSize: 48,
    fontWeight: 600,
    color: '#111827',
    textAlign: 'center',
    textAnimation: defaultStoryflowTextAnimation(),
    textShadow: defaultStoryflowTextShadow(),
    textStroke: defaultStoryflowTextStroke(),
  }
  return el
}

function defaultShapeSize(shapeKind: StoryflowShapeKind): { w: number; h: number } {
  switch (shapeKind) {
    case 'line':
      return { w: 480, h: 12 }
    case 'triangle':
      return { w: 260, h: 220 }
    case 'arrow':
      return { w: 360, h: 140 }
    case 'ellipse':
      return { w: 320, h: 200 }
    case 'rect':
    default:
      return { w: 320, h: 200 }
  }
}

export function createDefaultShapeElement(
  scene: StoryflowScene,
  shapeKind: StoryflowShapeKind = 'rect',
  canvasW = STORYFLOW_EXPORT_WIDTH,
  canvasH = STORYFLOW_EXPORT_HEIGHT,
): StoryflowShapeElement {
  const { w, h } = defaultShapeSize(shapeKind)
  const el: StoryflowShapeElement = {
    id: newId(),
    kind: 'shape',
    x: Math.round((canvasW - w) / 2),
    y: Math.round((canvasH - h) / 2),
    width: w,
    height: h,
    rotation: 0,
    opacity: 1,
    zIndex: nextZIndexBelowEffects(scene),
    startTime: 0,
    endTime: scene.durationSec,
    animation: defaultElementAnimation(),
    shapeKind,
    fill: '#dbeafe',
    stroke: '#3b82f6',
    strokeWidth: 2,
  }
  return el
}

export function createImageElement(
  scene: StoryflowScene,
  assetId: string,
  sourceWidth: number,
  sourceHeight: number,
  canvasW = STORYFLOW_EXPORT_WIDTH,
  canvasH = STORYFLOW_EXPORT_HEIGHT,
): StoryflowImageElement | null {
  if (scene.elements.length >= STORYFLOW_MAX_ELEMENTS_PER_SCENE) return null
  const maxW = canvasW * 0.6
  const maxH = canvasH * 0.6
  const scale = Math.min(1, maxW / sourceWidth, maxH / sourceHeight)
  const width = Math.max(32, Math.round(sourceWidth * scale))
  const height = Math.max(32, Math.round(sourceHeight * scale))
  const el: StoryflowImageElement = {
    id: newId(),
    kind: 'image',
    x: Math.round((canvasW - width) / 2),
    y: Math.round((canvasH - height) / 2),
    width,
    height,
    rotation: 0,
    opacity: 1,
    zIndex: nextZIndexBelowEffects(scene),
    startTime: 0,
    endTime: scene.durationSec,
    animation: defaultElementAnimation(),
    assetId,
    sourceWidth: Math.max(1, sourceWidth),
    sourceHeight: Math.max(1, sourceHeight),
    alignH: STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignH,
    alignV: STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignV,
  }
  return el
}

/** Scene-timeline end for a video layer: clip length follows source duration, not full scene. */
export function videoElementClipEndTime(
  sceneDurationSec: number,
  sourceDurationSec: number,
  startTime = 0,
): number {
  const clipSpan = Math.max(0.01, sourceDurationSec)
  return Math.min(sceneDurationSec, startTime + clipSpan)
}

export function createVideoElement(
  scene: StoryflowScene,
  assetId: string,
  sourceWidth: number,
  sourceHeight: number,
  sourceDurationSec: number,
  canvasW = STORYFLOW_EXPORT_WIDTH,
  canvasH = STORYFLOW_EXPORT_HEIGHT,
): StoryflowVideoElement | null {
  if (scene.elements.length >= STORYFLOW_MAX_ELEMENTS_PER_SCENE) return null
  const maxW = canvasW * 0.6
  const maxH = canvasH * 0.6
  const scale = Math.min(1, maxW / sourceWidth, maxH / sourceHeight)
  const width = Math.max(32, Math.round(sourceWidth * scale))
  const height = Math.max(32, Math.round(sourceHeight * scale))
  const el: StoryflowVideoElement = {
    id: newId(),
    kind: 'video',
    x: Math.round((canvasW - width) / 2),
    y: Math.round((canvasH - height) / 2),
    width,
    height,
    rotation: 0,
    opacity: 1,
    zIndex: nextZIndexBelowEffects(scene),
    startTime: 0,
    endTime: videoElementClipEndTime(scene.durationSec, sourceDurationSec, 0),
    animation: defaultElementAnimation(),
    assetId,
    sourceWidth: Math.max(1, sourceWidth),
    sourceHeight: Math.max(1, sourceHeight),
    sourceDurationSec: Math.max(0.01, sourceDurationSec),
    alignH: STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignH,
    alignV: STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT.alignV,
  }
  return el
}

export function addElement(scene: StoryflowScene, element: StoryflowElement): boolean {
  if (scene.elements.length >= STORYFLOW_MAX_ELEMENTS_PER_SCENE) return false
  scene.elements.push(element)
  scene.elements.sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id))
  return true
}

export function deleteElement(scene: StoryflowScene, elementId: string): boolean {
  const index = scene.elements.findIndex((e) => e.id === elementId)
  if (index === -1) return false
  scene.elements.splice(index, 1)
  return true
}

export function duplicateElement(scene: StoryflowScene, elementId: string): StoryflowElement | null {
  const source = scene.elements.find((e) => e.id === elementId)
  if (!source || scene.elements.length >= STORYFLOW_MAX_ELEMENTS_PER_SCENE) return null
  const copy = {
    ...(JSON.parse(JSON.stringify(source)) as StoryflowElement),
    id: newId(),
    x: source.x + 24,
    y: source.y + 24,
    zIndex: source.kind === 'effect' ? nextZIndexForEffect(scene) : nextZIndexBelowEffects(scene),
  }
  touchSceneTiming(copy, scene.durationSec)
  scene.elements.push(copy)
  scene.elements.sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id))
  return copy
}

export function moveElementLayer(scene: StoryflowScene, elementId: string, direction: 'up' | 'down'): void {
  const sorted = [...scene.elements].sort((a, b) => a.zIndex - b.zIndex)
  const index = sorted.findIndex((e) => e.id === elementId)
  if (index === -1) return
  const swapIndex = direction === 'up' ? index + 1 : index - 1
  if (swapIndex < 0 || swapIndex >= sorted.length) return
  const current = sorted[index]!
  const other = sorted[swapIndex]!
  const tmp = current.zIndex
  current.zIndex = other.zIndex
  other.zIndex = tmp
  scene.elements.sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id))
}

export function updateElementGeometry(
  scene: StoryflowScene,
  elementId: string,
  patch: Partial<Pick<StoryflowElement, 'x' | 'y' | 'width' | 'height' | 'rotation' | 'opacity'>>,
  canvasW = STORYFLOW_EXPORT_WIDTH,
  canvasH = STORYFLOW_EXPORT_HEIGHT,
): void {
  const el = scene.elements.find((e) => e.id === elementId)
  if (!el) return
  const geom = clampElementGeometry(
    patch.x ?? el.x,
    patch.y ?? el.y,
    patch.width ?? el.width,
    patch.height ?? el.height,
    canvasW,
    canvasH,
  )
  el.x = geom.x
  el.y = geom.y
  el.width = geom.width
  el.height = geom.height
  if (patch.rotation !== undefined) el.rotation = clampRotation(patch.rotation)
  if (patch.opacity !== undefined) el.opacity = clampOpacity(patch.opacity)
}