import type { StoryflowEffectElement } from '@shared/storyflowElements'
import type { StoryflowDocument } from '@shared/storyflowProject'
import { storyflowEffectHash01 } from '@shared/storyflowEffectMath'
import {
  buildStoryflowCloudSpriteSvg,
  STORYFLOW_CLOUD_VARIANT_COUNT,
  storyflowCloudSpriteCacheKey,
  storyflowCloudSpriteSpec,
  storyflowCloudSpriteSpecsForEffect,
  STORYFLOW_CLOUD_SPRITE_ASPECT,
  type StoryflowCloudSpriteSpec,
} from '@shared/storyflowCloudSvg'

const LRU_MAX = 72
const spriteByKey = new Map<string, HTMLImageElement>()
const loadByKey = new Map<string, Promise<HTMLImageElement | null>>()
const lruKeys: string[] = []

const readyListeners = new Set<() => void>()

function hash01(seed: string, index: number): number {
  return storyflowEffectHash01(seed, index)
}

function notifyReady(): void {
  for (const fn of readyListeners) fn()
}

export function subscribeStoryflowCloudSpritesReady(listener: () => void): () => void {
  readyListeners.add(listener)
  return () => readyListeners.delete(listener)
}

function touchLru(key: string): void {
  const idx = lruKeys.indexOf(key)
  if (idx >= 0) lruKeys.splice(idx, 1)
  lruKeys.push(key)
  while (lruKeys.length > LRU_MAX) {
    const drop = lruKeys.shift()
    if (drop) {
      spriteByKey.delete(drop)
      loadByKey.delete(drop)
    }
  }
}

function loadSvgImage(svg: string): Promise<HTMLImageElement> {
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Failed to decode StoryFlow cloud SVG sprite.'))
    image.src = url
  })
}

export function getStoryflowCloudSprite(spec: StoryflowCloudSpriteSpec): HTMLImageElement | null {
  return spriteByKey.get(storyflowCloudSpriteCacheKey(spec)) ?? null
}

export async function ensureStoryflowCloudSprite(spec: StoryflowCloudSpriteSpec): Promise<HTMLImageElement | null> {
  const key = storyflowCloudSpriteCacheKey(spec)
  const cached = spriteByKey.get(key)
  if (cached) return cached

  const pending = loadByKey.get(key)
  if (pending) return pending

  const load = (async () => {
    const svg = buildStoryflowCloudSpriteSvg(spec)
    const image = await loadSvgImage(svg)
    spriteByKey.set(key, image)
    touchLru(key)
    notifyReady()
    return image
  })().finally(() => {
    loadByKey.delete(key)
  })

  loadByKey.set(key, load)
  return load
}

export function storyflowCloudRenderSpriteSpec(
  el: StoryflowEffectElement,
  variantIndex: number,
): StoryflowCloudSpriteSpec {
  return storyflowCloudSpriteSpec(
    el.patternSeed,
    variantIndex,
    el.color,
    el.softness,
    el.variation,
  )
}

function specsForElement(el: StoryflowEffectElement): StoryflowCloudSpriteSpec[] {
  return storyflowCloudSpriteSpecsForEffect(
    el.patternSeed,
    el.color,
    el.softness,
    el.variation,
  )
}

export async function preloadStoryflowCloudSprites(doc: StoryflowDocument): Promise<void> {
  const unique = new Map<string, StoryflowCloudSpriteSpec>()
  for (const scene of doc.scenes) {
    for (const el of scene.elements) {
      if (el.kind !== 'effect' || el.effectKind !== 'clouds') continue
      for (const spec of specsForElement(el)) {
        unique.set(storyflowCloudSpriteCacheKey(spec), spec)
      }
    }
  }
  await Promise.all([...unique.values()].map((spec) => ensureStoryflowCloudSprite(spec)))
}

function windVector(windAngleDeg: number, magnitude: number): { x: number; y: number } {
  const rad = (windAngleDeg * Math.PI) / 180
  return { x: Math.sin(rad) * magnitude, y: Math.cos(rad) * magnitude * 0.25 }
}

function stratifiedPosition(seed: string, index: number, total: number, w: number, h: number): { x: number; y: number } {
  const cols = Math.max(1, Math.ceil(Math.sqrt(total)))
  const rows = Math.max(1, Math.ceil(total / cols))
  const col = index % cols
  const row = Math.floor(index / cols)
  const jx = hash01(seed, index * 5)
  const jy = hash01(seed, index * 5 + 1)
  return { x: ((col + jx) / cols) * w, y: ((row + jy) / rows) * h }
}

function withAlphaHex(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hex}${a}`
}

function paintCloudFallbackPuff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha: number,
  scale: number,
): void {
  const rx = w * 0.08 * scale
  const ry = h * 0.035 * scale
  const grad = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry))
  grad.addColorStop(0, withAlphaHex(color, alpha))
  grad.addColorStop(1, withAlphaHex(color, 0))
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

type ParallaxLayer = {
  depth: number
  countFactor: number
  speedMul: number
  scaleMul: number
  alphaMin: number
  alphaMax: number
}

const PARALLAX_LAYERS: ParallaxLayer[] = [
  { depth: 0.35, countFactor: 0.34, speedMul: 0.38, scaleMul: 0.58, alphaMin: 0.45, alphaMax: 0.65 },
  { depth: 0.65, countFactor: 0.36, speedMul: 0.72, scaleMul: 0.88, alphaMin: 0.7, alphaMax: 0.85 },
  { depth: 1, countFactor: 0.3, speedMul: 1.05, scaleMul: 1.18, alphaMin: 0.85, alphaMax: 0.98 },
]

function parallaxCloudAlpha(layer: ParallaxLayer, jitter01: number): number {
  return layer.alphaMin + jitter01 * (layer.alphaMax - layer.alphaMin)
}

export function paintStoryflowCloudEffect(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  boxW: number,
  boxH: number,
  sceneLocalTimeSec: number,
): void {
  const density = Math.min(1, Math.max(0, el.intensity))
  const baseCount = Math.round(5 + density * 10)
  const seed = `${el.id}:${el.patternSeed}`
  const timeSec = Math.max(0, sceneLocalTimeSec)
  const speed = Math.max(0.1, el.speed)
  const margin = boxW * 0.35
  const wrapSpan = boxW + margin * 2
  const wind = windVector(el.windAngleDeg, 1)

  const specs = specsForElement(el)
  for (const spec of specs) {
    if (!getStoryflowCloudSprite(spec)) void ensureStoryflowCloudSprite(spec)
  }

  ctx.save()
  ctx.globalAlpha = el.opacity

  let placement = 0
  for (const layer of PARALLAX_LAYERS) {
    const layerCount = Math.max(1, Math.round(baseCount * layer.countFactor))
    for (let i = 0; i < layerCount; i += 1) {
      const cell = stratifiedPosition(`${seed}:layer${layer.depth}`, placement, layerCount * PARALLAX_LAYERS.length, boxW, boxH)
      placement += 1
      const variant = Math.floor(hash01(seed, placement + 90) * STORYFLOW_CLOUD_VARIANT_COUNT)
      const spec = storyflowCloudRenderSpriteSpec(el, variant)
      let sprite = getStoryflowCloudSprite(spec)
      if (!sprite) void ensureStoryflowCloudSprite(spec)
      const hx = hash01(seed, placement + 12)
      const driftRate = boxW * 0.035 * layer.speedMul * speed * (0.55 + hx * 0.45)
      const initialOffset = hx * wrapSpan * 0.25 + placement * 37
      const driftX = initialOffset + timeSec * driftRate
      const x =
        ((((cell.x + driftX + margin) % wrapSpan) + wrapSpan) % wrapSpan) -
        margin +
        wind.x * cell.y * 0.15
      const y = cell.y * (0.55 + layer.depth * 0.12) + wind.y * cell.y * 0.08
      const drawScale = el.scale * layer.scaleMul * (0.82 + hash01(seed, placement + 22) * 0.38)
      const alpha = parallaxCloudAlpha(layer, hash01(seed, placement + 33))

      sprite = getStoryflowCloudSprite(spec)
      if (sprite) {
        const aspect =
          sprite.naturalWidth > 0
            ? sprite.naturalWidth / sprite.naturalHeight
            : STORYFLOW_CLOUD_SPRITE_ASPECT
        const drawH = boxH * 0.34 * drawScale
        const drawW = drawH * aspect
        ctx.globalAlpha = el.opacity * alpha
        ctx.drawImage(sprite, x - drawW / 2, y - drawH / 2, drawW, drawH)
      } else {
        paintCloudFallbackPuff(ctx, x, y, boxW, boxH, el.color, alpha * el.opacity, drawScale)
      }
    }
  }

  ctx.restore()
}