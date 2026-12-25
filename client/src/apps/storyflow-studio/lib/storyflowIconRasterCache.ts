import {
  storyflowIconNeedsRasterPaint,
  storyflowIconSvgToDataUrl,
  tintStoryflowIconSvg,
} from '@shared/storyflowIconSvg'
import { storyflowBuiltinIconSvg } from './storyflowBuiltinIcons'

const rasterByKey = new Map<string, HTMLImageElement>()
const rasterLoads = new Map<string, Promise<HTMLImageElement | null>>()

export function storyflowIconRasterCacheKey(
  iconId: string,
  color: string,
  strokeWidth: number,
): string {
  return `${iconId}|${color}|${strokeWidth}`
}

function loadRasterImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Failed to decode StoryFlow icon SVG.'))
    image.src = dataUrl
  })
}

export function getStoryflowIconRaster(
  iconId: string,
  color: string,
  strokeWidth: number,
): HTMLImageElement | null {
  return rasterByKey.get(storyflowIconRasterCacheKey(iconId, color, strokeWidth)) ?? null
}

export async function ensureStoryflowIconRaster(
  iconId: string,
  color: string,
  strokeWidth: number,
): Promise<HTMLImageElement | null> {
  const key = storyflowIconRasterCacheKey(iconId, color, strokeWidth)
  const cached = rasterByKey.get(key)
  if (cached) return cached

  const raw = storyflowBuiltinIconSvg(iconId)
  if (!raw || !storyflowIconNeedsRasterPaint(raw)) return null

  const pending = rasterLoads.get(key)
  if (pending) return pending

  const load = (async () => {
    const tinted = tintStoryflowIconSvg(raw, { color, strokeWidth })
    const image = await loadRasterImage(storyflowIconSvgToDataUrl(tinted))
    rasterByKey.set(key, image)
    return image
  })().finally(() => {
    rasterLoads.delete(key)
  })

  rasterLoads.set(key, load)
  return load
}

export async function preloadStoryflowIconRasters(
  icons: Array<{ iconId: string; color: string; strokeWidth: number }>,
): Promise<void> {
  await Promise.all(
    icons.map((icon) => ensureStoryflowIconRaster(icon.iconId, icon.color, icon.strokeWidth)),
  )
}

export function listStoryflowIconRasterLoadsFromDocument(
  doc: import('@shared/storyflowProject').StoryflowDocument,
): Array<{ iconId: string; color: string; strokeWidth: number }> {
  const unique = new Map<string, { iconId: string; color: string; strokeWidth: number }>()
  for (const scene of doc.scenes) {
    for (const element of scene.elements) {
      if (element.kind !== 'icon') continue
      const key = storyflowIconRasterCacheKey(element.iconId, element.color, element.strokeWidth)
      unique.set(key, {
        iconId: element.iconId,
        color: element.color,
        strokeWidth: element.strokeWidth,
      })
    }
  }
  return [...unique.values()]
}