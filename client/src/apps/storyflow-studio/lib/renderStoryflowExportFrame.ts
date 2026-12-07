import { elementVisualStateAt } from '@shared/storyflowAnimationTimeline'
import { presentationForElement } from '@shared/storyflowPresentation'
import { previewScaleForBox } from '@shared/storyflowLayout'
import {
  STORYFLOW_CANVAS_COLOR,
  type StoryflowDocument,
  type StoryflowElement,
  type StoryflowScene,
  type StoryflowShapeElement,
  type StoryflowTextElement,
} from '@shared/storyflowProject'
import { sceneTransitionAt } from '@shared/storyflowTransition'
import { storyflowSceneSegments } from '@shared/storyflowTimeline'

export async function preloadStoryflowExportImages(
  assetUrls: Record<string, string>,
): Promise<Map<string, HTMLImageElement>> {
  const images = new Map<string, HTMLImageElement>()
  await Promise.all(
    Object.entries(assetUrls).map(async ([assetId, url]) => {
      const image = new Image()
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve()
        image.onerror = () => reject(new Error(`Could not load image for export (${assetId}).`))
        image.src = url
      })
      if (image.decode) await image.decode().catch(() => undefined)
      images.set(assetId, image)
    }),
  )
  return images
}

export function renderStoryflowExportFrame(
  ctx: CanvasRenderingContext2D,
  doc: StoryflowDocument,
  globalTimeSec: number,
  width: number,
  height: number,
  images: Map<string, HTMLImageElement>,
): void {
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = STORYFLOW_CANVAS_COLOR
  ctx.fillRect(0, 0, width, height)

  const segments = storyflowSceneSegments(doc.scenes)
  const transition = sceneTransitionAt(globalTimeSec, segments, doc.scenes)
  const layoutScale = previewScaleForBox(doc.export.width, doc.export.height, width, height)

  const primaryScene =
    doc.scenes.find((scene) => scene.id === (transition?.primarySceneId ?? doc.scenes[0]?.id)) ?? doc.scenes[0]
  if (!primaryScene) return

  const blendScene = transition?.blendSceneId
    ? (doc.scenes.find((scene) => scene.id === transition.blendSceneId) ?? null)
    : null
  const blendMix = transition?.blendMix ?? 0

  ctx.save()
  ctx.globalAlpha = 1 - blendMix
  drawScene(ctx, primaryScene, transition?.primaryLocalTimeSec ?? 0, layoutScale, images)
  ctx.restore()

  if (blendScene && blendMix > 0) {
    ctx.save()
    ctx.globalAlpha = blendMix
    drawScene(ctx, blendScene, transition?.blendLocalTimeSec ?? 0, layoutScale, images)
    ctx.restore()
  }

  if (transition?.overlayColor && transition.overlayOpacity > 0) {
    ctx.save()
    ctx.globalAlpha = transition.overlayOpacity
    ctx.fillStyle = transition.overlayColor
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  }
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  scene: StoryflowScene,
  localTimeSec: number,
  layoutScale: number,
  images: Map<string, HTMLImageElement>,
): void {
  const sorted = [...scene.elements].sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id))
  for (const element of sorted) {
    const state = elementVisualStateAt(localTimeSec, scene.durationSec, element)
    const presentation = presentationForElement(state, false, false)
    if (presentation.hidden) continue
    drawElement(ctx, element, presentation.style, layoutScale, images)
  }
}

function elementOpacity(style: Record<string, string>, element: StoryflowElement): number {
  const parsed = Number(style.opacity)
  const base = Number.isFinite(parsed) ? parsed : element.opacity
  return Math.min(1, Math.max(0, base))
}

function drawElement(
  ctx: CanvasRenderingContext2D,
  element: StoryflowElement,
  presentationStyle: Record<string, string>,
  layoutScale: number,
  images: Map<string, HTMLImageElement>,
): void {
  const opacity = elementOpacity(presentationStyle, element)
  if (opacity <= 0.0001) return

  const width = element.width * layoutScale
  const height = element.height * layoutScale
  const x = element.x * layoutScale
  const y = element.y * layoutScale
  const centerX = x + width / 2
  const centerY = y + height / 2

  ctx.save()
  ctx.globalAlpha = opacity * ctx.globalAlpha
  ctx.translate(centerX, centerY)
  ctx.rotate((element.rotation * Math.PI) / 180)
  ctx.translate(-width / 2, -height / 2)

  if (element.kind === 'image') {
    const image = images.get(element.assetId)
    if (image) drawImageContained(ctx, image, 0, 0, width, height)
  } else if (element.kind === 'text') {
    drawTextElement(ctx, element, width, height, layoutScale)
  } else {
    drawShapeElement(ctx, element, width, height, layoutScale)
  }

  ctx.restore()
}

function drawImageContained(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  x: number,
  y: number,
  boxW: number,
  boxH: number,
): void {
  const sourceWidth =
    'width' in image && typeof image.width === 'number' ? image.width : (image as HTMLImageElement).naturalWidth
  const sourceHeight =
    'height' in image && typeof image.height === 'number' ? image.height : (image as HTMLImageElement).naturalHeight
  if (!sourceWidth || !sourceHeight) return
  const fit = Math.min(boxW / sourceWidth, boxH / sourceHeight)
  const drawW = sourceWidth * fit
  const drawH = sourceHeight * fit
  const drawX = x + (boxW - drawW) / 2
  const drawY = y + (boxH - drawH) / 2
  ctx.drawImage(image, drawX, drawY, drawW, drawH)
}

function drawTextElement(
  ctx: CanvasRenderingContext2D,
  element: StoryflowTextElement,
  width: number,
  height: number,
  layoutScale: number,
): void {
  const fontSize = Math.max(1, element.fontSize * layoutScale)
  ctx.fillStyle = element.color
  ctx.font = `${element.fontWeight} ${fontSize}px ${element.fontFamily}`
  ctx.textBaseline = 'middle'
  const align = element.textAlign
  ctx.textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'
  const padding = 4 * layoutScale
  const textX = align === 'center' ? width / 2 : align === 'right' ? width - padding : padding
  const lines = element.content.split(/\r?\n/)
  const lineHeight = fontSize * 1.2
  const blockHeight = lines.length * lineHeight
  let textY = height / 2 - blockHeight / 2 + lineHeight / 2
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()
  for (const line of lines) {
    ctx.fillText(line, textX, textY, Math.max(0, width - padding * 2))
    textY += lineHeight
  }
  ctx.restore()
}

function drawShapeElement(
  ctx: CanvasRenderingContext2D,
  element: StoryflowShapeElement,
  width: number,
  height: number,
  layoutScale: number,
): void {
  const strokeWidth = Math.max(0, element.strokeWidth * layoutScale)
  ctx.fillStyle = element.fill
  ctx.strokeStyle = element.stroke
  ctx.lineWidth = strokeWidth

  if (element.shapeKind === 'rect') {
    if (element.fill) ctx.fillRect(0, 0, width, height)
    if (strokeWidth > 0) ctx.strokeRect(strokeWidth / 2, strokeWidth / 2, width - strokeWidth, height - strokeWidth)
    return
  }

  if (element.shapeKind === 'ellipse') {
    ctx.beginPath()
    ctx.ellipse(width / 2, height / 2, Math.max(0, width / 2), Math.max(0, height / 2), 0, 0, Math.PI * 2)
    if (element.fill) ctx.fill()
    if (strokeWidth > 0) ctx.stroke()
    return
  }

  if (element.shapeKind === 'triangle') {
    ctx.beginPath()
    ctx.moveTo(width / 2, 0)
    ctx.lineTo(width, height)
    ctx.lineTo(0, height)
    ctx.closePath()
    if (element.fill) ctx.fill()
    if (strokeWidth > 0) ctx.stroke()
    return
  }

  if (element.shapeKind === 'line') {
    ctx.beginPath()
    ctx.moveTo(0, height / 2)
    ctx.lineTo(width, height / 2)
    if (strokeWidth > 0) ctx.stroke()
    return
  }

  const shaft = height * 0.22
  const head = width * 0.38
  const body = width - head
  const cy = height / 2
  const top = cy - shaft
  const bottom = cy + shaft
  const headTop = cy - height * 0.38
  const headBottom = cy + height * 0.38
  ctx.beginPath()
  ctx.moveTo(0, top)
  ctx.lineTo(body, top)
  ctx.lineTo(body, headTop)
  ctx.lineTo(width, cy)
  ctx.lineTo(body, headBottom)
  ctx.lineTo(body, bottom)
  ctx.lineTo(0, bottom)
  ctx.closePath()
  if (element.fill) ctx.fill()
  if (strokeWidth > 0) ctx.stroke()
}

export function canvasToJpegBlob(canvas: HTMLCanvasElement, quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Could not encode a video frame.'))
      },
      'image/jpeg',
      quality,
    )
  })
}