const DEFAULT_CANVAS_W = 1920
const DEFAULT_CANVAS_H = 1080

export function clampUnit(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function clampElementGeometry(
  x: number,
  y: number,
  width: number,
  height: number,
  canvasW = DEFAULT_CANVAS_W,
  canvasH = DEFAULT_CANVAS_H,
): { x: number; y: number; width: number; height: number } {
  const w = clampUnit(width, 8, canvasW)
  const h = clampUnit(height, 8, canvasH)
  const maxX = canvasW - w
  const maxY = canvasH - h
  return {
    x: clampUnit(x, 0, maxX),
    y: clampUnit(y, 0, maxY),
    width: w,
    height: h,
  }
}

export function alignElementCenterHorizontal(
  width: number,
  canvasW = DEFAULT_CANVAS_W,
): number {
  return Math.round((canvasW - width) / 2)
}

export function alignElementCenterVertical(
  height: number,
  canvasH = DEFAULT_CANVAS_H,
): number {
  return Math.round((canvasH - height) / 2)
}

export type StoryflowContentAlignH = 'left' | 'center' | 'right'
export type StoryflowContentAlignV = 'top' | 'center' | 'bottom'

/** Nine-grid cell ids (same layout as thumbnail badge anchors). */
export type StoryflowContentAlignCell =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'

export const STORYFLOW_CONTENT_ALIGN_GRID: StoryflowContentAlignCell[] = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
]

const CONTENT_ALIGN_BY_CELL: Record<
  StoryflowContentAlignCell,
  { alignH: StoryflowContentAlignH; alignV: StoryflowContentAlignV }
> = {
  'top-left': { alignH: 'left', alignV: 'top' },
  'top-center': { alignH: 'center', alignV: 'top' },
  'top-right': { alignH: 'right', alignV: 'top' },
  'middle-left': { alignH: 'left', alignV: 'center' },
  center: { alignH: 'center', alignV: 'center' },
  'middle-right': { alignH: 'right', alignV: 'center' },
  'bottom-left': { alignH: 'left', alignV: 'bottom' },
  'bottom-center': { alignH: 'center', alignV: 'bottom' },
  'bottom-right': { alignH: 'right', alignV: 'bottom' },
}

export const STORYFLOW_MEDIA_CONTENT_ALIGN_DEFAULT: {
  alignH: StoryflowContentAlignH
  alignV: StoryflowContentAlignV
} = {
  alignH: 'center',
  alignV: 'center',
}

export const STORYFLOW_ICON_CONTENT_ALIGN_DEFAULT: {
  alignH: StoryflowContentAlignH
  alignV: StoryflowContentAlignV
} = {
  alignH: 'left',
  alignV: 'top',
}

export function parseStoryflowContentAlignH(
  raw: unknown,
  fallback: StoryflowContentAlignH,
): StoryflowContentAlignH {
  if (raw === 'center' || raw === 'right' || raw === 'left') return raw
  return fallback
}

export function parseStoryflowContentAlignV(
  raw: unknown,
  fallback: StoryflowContentAlignV,
): StoryflowContentAlignV {
  if (raw === 'center' || raw === 'bottom' || raw === 'top') return raw
  return fallback
}

export function storyflowContentAlignFromCell(
  cell: StoryflowContentAlignCell,
): { alignH: StoryflowContentAlignH; alignV: StoryflowContentAlignV } {
  return CONTENT_ALIGN_BY_CELL[cell]
}

export function storyflowContentAlignToCell(
  alignH: StoryflowContentAlignH,
  alignV: StoryflowContentAlignV,
): StoryflowContentAlignCell {
  for (const cell of STORYFLOW_CONTENT_ALIGN_GRID) {
    const pair = CONTENT_ALIGN_BY_CELL[cell]
    if (pair.alignH === alignH && pair.alignV === alignV) return cell
  }
  return 'top-left'
}

/** CSS `object-position` for `object-contain` previews. */
export function storyflowContentObjectPosition(
  alignH: StoryflowContentAlignH,
  alignV: StoryflowContentAlignV,
): string {
  return `${alignH} ${alignV}`
}

/** Position a child rect inside a parent axis (icon in element box, etc.). */
export function storyflowContentAlignOffset(
  outer: number,
  inner: number,
  align: StoryflowContentAlignH | StoryflowContentAlignV,
): number {
  const slack = Math.max(0, outer - inner)
  if (align === 'right' || align === 'bottom') return slack
  if (align === 'center') return slack / 2
  return 0
}

/** `object-fit: contain` draw with nine-grid alignment inside a box. */
export function drawImageContainedAligned(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  x: number,
  y: number,
  boxW: number,
  boxH: number,
  alignH: StoryflowContentAlignH,
  alignV: StoryflowContentAlignV,
): void {
  const { width: sourceWidth, height: sourceHeight } = imageSourceSize(image)
  if (!sourceWidth || !sourceHeight) return
  const fit = Math.min(boxW / sourceWidth, boxH / sourceHeight)
  const drawW = sourceWidth * fit
  const drawH = sourceHeight * fit
  const drawX = x + storyflowContentAlignOffset(boxW, drawW, alignH)
  const drawY = y + storyflowContentAlignOffset(boxH, drawH, alignV)
  ctx.drawImage(image, drawX, drawY, drawW, drawH)
}

export function previewScaleForBox(
  canvasW: number,
  canvasH: number,
  boxW: number,
  boxH: number,
): number {
  if (boxW < 1 || boxH < 1) return 1
  return Math.min(boxW / canvasW, boxH / canvasH)
}

export function imageSourceSize(image: CanvasImageSource): { width: number; height: number } {
  if (typeof HTMLVideoElement !== 'undefined' && image instanceof HTMLVideoElement) {
    return { width: image.videoWidth, height: image.videoHeight }
  }
  const width =
    'width' in image && typeof image.width === 'number' ? image.width : (image as HTMLImageElement).naturalWidth
  const height =
    'height' in image && typeof image.height === 'number' ? image.height : (image as HTMLImageElement).naturalHeight
  return { width, height }
}

/** CSS `object-fit: cover` for canvas drawing. */
export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  x: number,
  y: number,
  boxW: number,
  boxH: number,
): void {
  const { width: sourceWidth, height: sourceHeight } = imageSourceSize(image)
  if (!sourceWidth || !sourceHeight) return
  const fit = Math.max(boxW / sourceWidth, boxH / sourceHeight)
  const drawW = sourceWidth * fit
  const drawH = sourceHeight * fit
  const drawX = x + (boxW - drawW) / 2
  const drawY = y + (boxH - drawH) / 2
  ctx.drawImage(image, drawX, drawY, drawW, drawH)
}