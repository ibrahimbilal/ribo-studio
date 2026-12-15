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