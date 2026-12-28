import { elementVisualStateAt, type ElementVisualState } from '@shared/storyflowAnimationTimeline'
import { exportElementPaint } from '@shared/storyflowExportPaint'
import { drawImageCover, imageSourceSize, previewScaleForBox } from '@shared/storyflowLayout'
import {
  sceneBackgroundColor,
  type StoryflowDocument,
  type StoryflowElement,
  type StoryflowScene,
  type StoryflowShapeElement,
  type StoryflowTextElement,
  type StoryflowVideoElement,
} from '@shared/storyflowProject'
import { sceneTransitionAt } from '@shared/storyflowTransition'
import { storyflowSceneSegments } from '@shared/storyflowTimeline'
import type {
  StoryflowCharacterElement,
  StoryflowEffectElement,
  StoryflowObjectElement,
} from '@shared/storyflowElements'
import type { StoryflowCatalogVisualListItem } from '@shared/storyflowCatalog'
import {
  loadCatalogVisualImage,
  paintStoryflowCharacterObject,
  resolveCharacterCatalogItem,
  resolveObjectCatalogItem,
} from './storyflowCatalogVisual'
import { fetchStoryflowCatalog } from './storyflowCatalogApi'
import { paintStoryflowEffect } from './storyflowEffectPaint'
import { paintStoryflowChart } from './storyflowChartEcharts'
import { paintStoryflowIcon } from './storyflowVisualPaint'

let sceneScratchCanvas: HTMLCanvasElement | null = null

function sceneScratchContext(width: number, height: number): CanvasRenderingContext2D {
  if (!sceneScratchCanvas) sceneScratchCanvas = document.createElement('canvas')
  if (sceneScratchCanvas.width !== width) sceneScratchCanvas.width = width
  if (sceneScratchCanvas.height !== height) sceneScratchCanvas.height = height
  const ctx = sceneScratchCanvas.getContext('2d')
  if (!ctx) throw new Error('Could not render a StoryFlow scene layer.')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  return ctx
}

function paintSceneLayer(
  ctx: CanvasRenderingContext2D,
  scene: StoryflowScene,
  localTimeSec: number,
  layoutScale: number,
  width: number,
  height: number,
  media: StoryflowExportMedia,
): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = sceneBackgroundColor(scene)
  ctx.fillRect(0, 0, width, height)
  drawScene(ctx, scene, localTimeSec, layoutScale, width, height, media)
}

export interface StoryflowExportMedia {
  images: Map<string, HTMLImageElement>
  videos: Map<string, HTMLVideoElement>
  /** Resolved paint sources for character/object elements (keyed by element id). */
  catalogElementImages: Map<string, HTMLImageElement>
}

export interface StoryflowExportAssetMeta {
  id: string
  mime: string
  durationSec?: number
}

async function loadExportImage(assetId: string, url: string): Promise<HTMLImageElement> {
  const image = new Image()
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error(`Could not load image for export (${assetId}).`))
    image.src = url
  })
  if (image.decode) await image.decode().catch(() => undefined)
  return image
}

async function loadExportVideo(assetId: string, url: string): Promise<HTMLVideoElement> {
  const video = document.createElement('video')
  video.muted = true
  video.preload = 'auto'
  video.playsInline = true
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve()
    video.onerror = () => reject(new Error(`Could not load video for export (${assetId}).`))
    video.src = url
  })
  return video
}

export async function preloadStoryflowExportMedia(
  assets: StoryflowExportAssetMeta[],
  urls: Record<string, string>,
): Promise<StoryflowExportMedia> {
  const images = new Map<string, HTMLImageElement>()
  const videos = new Map<string, HTMLVideoElement>()
  await Promise.all(
    assets.map(async (asset) => {
      const url = urls[asset.id]
      if (!url) return
      if (asset.mime.startsWith('video/')) {
        videos.set(asset.id, await loadExportVideo(asset.id, url))
      } else {
        images.set(asset.id, await loadExportImage(asset.id, url))
      }
    }),
  )
  return { images, videos, catalogElementImages: new Map() }
}

async function catalogItemsForKind(
  kind: 'characters' | 'objects',
  cache: Map<'characters' | 'objects', StoryflowCatalogVisualListItem[]>,
): Promise<StoryflowCatalogVisualListItem[]> {
  if (cache.has(kind)) return cache.get(kind)!
  const payload = await fetchStoryflowCatalog(kind)
  const items = payload.kind === kind ? payload.items : []
  cache.set(kind, items)
  return items
}

export async function preloadStoryflowCatalogElementMedia(
  doc: StoryflowDocument,
  media: StoryflowExportMedia,
): Promise<void> {
  const catalogCache = new Map<'characters' | 'objects', StoryflowCatalogVisualListItem[]>()
  const tasks: Promise<void>[] = []
  for (const scene of doc.scenes) {
    for (const element of scene.elements) {
      if (element.kind !== 'character' && element.kind !== 'object') continue
      if (element.assetId) {
        const image = media.images.get(element.assetId)
        if (image) media.catalogElementImages.set(element.id, image)
        continue
      }
      tasks.push(
        (async () => {
          const kind = element.kind === 'character' ? 'characters' : 'objects'
          const items = await catalogItemsForKind(kind, catalogCache)
          const item =
            element.kind === 'character'
              ? resolveCharacterCatalogItem(items, element)
              : resolveObjectCatalogItem(items, element.catalogId)
          if (!item) return
          const visual = await loadCatalogVisualImage(
            element.kind,
            element as StoryflowCharacterElement | StoryflowObjectElement,
            item,
          )
          if (visual) media.catalogElementImages.set(element.id, visual)
        })(),
      )
    }
  }
  await Promise.all(tasks)
}

function videoPlaybackSec(localTimeSec: number, element: StoryflowVideoElement): number {
  return Math.max(0, Math.min(element.sourceDurationSec, localTimeSec - element.startTime))
}

async function seekVideo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  if (Math.abs(video.currentTime - timeSec) < 0.02) return
  video.currentTime = timeSec
  await new Promise<void>((resolve) => {
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked)
      resolve()
    }
    video.addEventListener('seeked', onSeeked)
  })
}

async function syncSceneVideos(
  scene: StoryflowScene,
  localTimeSec: number,
  media: StoryflowExportMedia,
): Promise<void> {
  const tasks: Promise<void>[] = []
  for (const element of scene.elements) {
    if (element.kind !== 'video') continue
    const state = elementVisualStateAt(localTimeSec, scene.durationSec, element)
    const paint = exportElementPaint(state, element.opacity)
    if (paint.opacity <= 0.0001) continue
    const video = media.videos.get(element.assetId)
    if (!video) continue
    tasks.push(seekVideo(video, videoPlaybackSec(localTimeSec, element)))
  }
  await Promise.all(tasks)
}

export async function syncStoryflowExportVideosAtTime(
  doc: StoryflowDocument,
  globalTimeSec: number,
  media: StoryflowExportMedia,
): Promise<void> {
  const segments = storyflowSceneSegments(doc.scenes)
  const transition = sceneTransitionAt(globalTimeSec, segments, doc.scenes)
  const primaryScene = doc.scenes.find((s) => s.id === transition?.primarySceneId) ?? doc.scenes[0]
  const blendScene = transition?.blendSceneId
    ? doc.scenes.find((s) => s.id === transition.blendSceneId)
    : undefined
  if (!primaryScene) return
  const tasks: Promise<void>[] = [
    syncSceneVideos(primaryScene, transition?.primaryLocalTimeSec ?? 0, media),
  ]
  if (blendScene && (transition?.blendMix ?? 0) > 0) {
    tasks.push(syncSceneVideos(blendScene, transition?.blendLocalTimeSec ?? 0, media))
  }
  await Promise.all(tasks)
}

export function renderStoryflowExportFrame(
  ctx: CanvasRenderingContext2D,
  doc: StoryflowDocument,
  globalTimeSec: number,
  width: number,
  height: number,
  media: StoryflowExportMedia,
): void {
  const segments = storyflowSceneSegments(doc.scenes)
  const transition = sceneTransitionAt(globalTimeSec, segments, doc.scenes)
  const layoutScale = previewScaleForBox(doc.export.width, doc.export.height, width, height)

  const primaryScene =
    doc.scenes.find((scene) => scene.id === (transition?.primarySceneId ?? doc.scenes[0]?.id)) ?? doc.scenes[0]
  if (!primaryScene) return

  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = sceneBackgroundColor(primaryScene)
  ctx.fillRect(0, 0, width, height)

  const blendScene = transition?.blendSceneId
    ? (doc.scenes.find((scene) => scene.id === transition.blendSceneId) ?? null)
    : null
  const blendMix = transition?.blendMix ?? 0
  const primaryAlpha = 1 - blendMix
  const scratch = sceneScratchContext(width, height)

  if (blendScene && blendMix > 0) {
    paintSceneLayer(
      scratch,
      primaryScene,
      transition?.primaryLocalTimeSec ?? 0,
      layoutScale,
      width,
      height,
      media,
    )
    ctx.save()
    ctx.globalAlpha = primaryAlpha
    ctx.drawImage(scratch.canvas, 0, 0)
    ctx.restore()

    paintSceneLayer(scratch, blendScene, transition?.blendLocalTimeSec ?? 0, layoutScale, width, height, media)
    ctx.save()
    ctx.globalAlpha = blendMix
    ctx.drawImage(scratch.canvas, 0, 0)
    ctx.restore()
  } else {
    paintSceneLayer(
      scratch,
      primaryScene,
      transition?.primaryLocalTimeSec ?? 0,
      layoutScale,
      width,
      height,
      media,
    )
    ctx.drawImage(scratch.canvas, 0, 0)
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
  width: number,
  height: number,
  media: StoryflowExportMedia,
): void {
  if (scene.backgroundAssetId) {
    const image = media.images.get(scene.backgroundAssetId)
    if (image) drawImageCover(ctx, image, 0, 0, width, height)
  }
  const sorted = [...scene.elements].sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id))
  for (const element of sorted) {
    const state = elementVisualStateAt(localTimeSec, scene.durationSec, element)
    const paint = exportElementPaint(state, element.opacity)
    if (paint.opacity <= 0.0001) continue
    drawElement(ctx, element, paint, layoutScale, media, state, localTimeSec)
  }
}

function drawElement(
  ctx: CanvasRenderingContext2D,
  element: StoryflowElement,
  paint: { opacity: number; translateX: number; translateY: number; scale: number },
  layoutScale: number,
  media: StoryflowExportMedia,
  visualState: ElementVisualState,
  localTimeSec: number,
): void {
  const width = element.width * layoutScale
  const height = element.height * layoutScale
  const x = element.x * layoutScale
  const y = element.y * layoutScale
  const centerX = x + width / 2
  const centerY = y + height / 2

  ctx.save()
  ctx.globalAlpha = paint.opacity * ctx.globalAlpha
  ctx.translate(centerX, centerY)
  ctx.rotate((element.rotation * Math.PI) / 180)
  ctx.translate(paint.translateX * width, paint.translateY * height)
  ctx.scale(paint.scale, paint.scale)
  ctx.translate(-width / 2, -height / 2)

  if (element.kind === 'image') {
    const image = media.images.get(element.assetId)
    if (image) drawImageContained(ctx, image, 0, 0, width, height)
  } else if (element.kind === 'video') {
    const video = media.videos.get(element.assetId)
    if (video) drawImageContained(ctx, video, 0, 0, width, height)
  } else if (element.kind === 'text') {
    drawTextElement(ctx, element, width, height, layoutScale)
  } else if (element.kind === 'shape') {
    drawShapeElement(ctx, element, width, height, layoutScale)
  } else if (element.kind === 'icon') {
    paintStoryflowIcon(ctx, element, width, height, layoutScale, visualState)
  } else if (element.kind === 'chart') {
    paintStoryflowChart(ctx, element, width, height, visualState)
  } else if (element.kind === 'effect') {
    paintStoryflowEffect(ctx, element as StoryflowEffectElement, width, height, localTimeSec)
  } else if (element.kind === 'character' || element.kind === 'object') {
    const image = media.catalogElementImages.get(element.id)
    if (image) {
      paintStoryflowCharacterObject(
        ctx,
        element.kind,
        element as StoryflowCharacterElement | StoryflowObjectElement,
        image,
        width,
        height,
        layoutScale,
      )
    }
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
  const { width: sourceWidth, height: sourceHeight } = imageSourceSize(image)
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