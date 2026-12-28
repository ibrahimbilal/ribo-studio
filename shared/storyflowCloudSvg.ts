import { storyflowEffectHash01 } from './storyflowEffectMath'

export type StoryflowCloudSpriteLayer = 'sunlit' | 'mid' | 'underside'

export interface StoryflowCloudSpriteSpec {
  patternSeed: number
  variantIndex: number
  color: string
  softness: number
  /** Effect `variation` — billow / displacement strength. */
  turbulence: number
}

export interface StoryflowCloudEllipse {
  cx: number
  cy: number
  rx: number
  ry: number
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function parseHex(hex: string): { r: number; g: number; b: number } {
  const n = Number.parseInt(hex.slice(1), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function toHex(r: number, g: number, b: number): string {
  const pack = (v: number) => Math.round(v).toString(16).padStart(2, '0')
  return `#${pack(r)}${pack(g)}${pack(b)}`
}

/** Derive mid-tone and underside shadow colors from the user sunlit tint. */
export function storyflowCloudShadowColors(sunlitHex: string): {
  sunlit: string
  mid: string
  underside: string
} {
  const { r, g, b } = parseHex(sunlitHex)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const cool = lum > 140 ? 0.94 : 0.97
  const mid = toHex(r * 0.82 * cool, g * 0.8 * cool, b * 0.86)
  const underside = toHex(r * 0.64 * cool, g * 0.62 * cool, b * 0.7)
  return { sunlit: sunlitHex.toLowerCase(), mid, underside }
}

function hash01(seed: string, index: number): number {
  return storyflowEffectHash01(seed, index)
}

function ellipsesForLayer(
  seed: string,
  layerKey: number,
  variantIndex: number,
  aspect: number,
): StoryflowCloudEllipse[] {
  const count = 5 + Math.floor(hash01(seed, layerKey + variantIndex) * 2)
  const ellipses: StoryflowCloudEllipse[] = []
  for (let i = 0; i < count; i += 1) {
    const hx = hash01(seed, layerKey + i * 11 + variantIndex * 3)
    const hy = hash01(seed, layerKey + i * 11 + 1 + variantIndex * 3)
    ellipses.push({
      cx: 120 + hx * 240,
      cy: 95 + hy * 90 * aspect,
      rx: 38 + hx * 58 * (aspect > 1 ? 1.15 : 0.9),
      ry: 22 + hy * 34 * (aspect < 1 ? 1.2 : 0.95),
    })
  }
  return ellipses
}

function ellipseMarkup(ellipses: StoryflowCloudEllipse[], fill: string): string {
  return ellipses
    .map((e) => `<ellipse cx="${e.cx.toFixed(1)}" cy="${e.cy.toFixed(1)}" rx="${e.rx.toFixed(1)}" ry="${e.ry.toFixed(1)}" fill="${fill}" />`)
    .join('')
}

function layerFilter(
  id: string,
  seed: number,
  numOctaves: number,
  dispScale: number,
  blur: number,
): string {
  return `<filter id="${id}" x="-45%" y="-45%" width="190%" height="190%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceGraphic" stdDeviation="${blur.toFixed(2)}" result="blur" />
  <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="${numOctaves}" seed="${seed}" result="noise" />
  <feDisplacementMap in="blur" in2="noise" scale="${dispScale.toFixed(1)}" xChannelSelector="R" yChannelSelector="G" />
</filter>`
}

export function storyflowCloudSpriteNoiseSeed(spec: StoryflowCloudSpriteSpec): number {
  const bucket = Math.round(clamp01(spec.softness) * 10)
  return (
    Math.floor(
      hash01(`cloud-seed:${spec.patternSeed}`, spec.variantIndex * 17 + bucket) * 32_767,
    ) % 32_767
  )
}

export function buildStoryflowCloudSpriteSvg(spec: StoryflowCloudSpriteSpec): string {
  const seedKey = `pattern:${spec.patternSeed}:v${spec.variantIndex}`
  const aspect = 0.75 + hash01(seedKey, 0) * 0.65
  const noiseSeed = storyflowCloudSpriteNoiseSeed(spec)
  const turb = clamp01(spec.turbulence)
  const softness = clamp01(spec.softness)
  const blur = 6 + softness * 16
  const colors = storyflowCloudShadowColors(spec.color)
  const dispL1 = (145 + softness * 20) * (0.72 + turb * 0.55)
  const dispL2 = (120 + softness * 12) * (0.7 + turb * 0.5)
  const dispL3 = (85 + softness * 8) * (0.68 + turb * 0.48)

  const back = ellipsesForLayer(seedKey, 100, spec.variantIndex, aspect)
  const mid = ellipsesForLayer(seedKey, 200, spec.variantIndex, aspect * 0.98).map((e) => ({
    ...e,
    cy: e.cy + 8,
    cx: e.cx + 4,
  }))
  const front = ellipsesForLayer(seedKey, 300, spec.variantIndex, aspect * 0.95).map((e) => ({
    ...e,
    cy: e.cy + 16,
    cx: e.cx + 2,
  }))

  const defs = [
    layerFilter('cloudL1', noiseSeed, 5, dispL1, blur),
    layerFilter('cloudL2', noiseSeed, 4, dispL2, blur * 0.92),
    layerFilter('cloudL3', noiseSeed, 4, dispL3, blur * 0.85),
  ].join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280" width="480" height="280">
  <defs>${defs}</defs>
  <g filter="url(#cloudL1)">${ellipseMarkup(back, colors.sunlit)}</g>
  <g filter="url(#cloudL2)" opacity="0.88">${ellipseMarkup(mid, colors.mid)}</g>
  <g filter="url(#cloudL3)" opacity="0.82">${ellipseMarkup(front, colors.underside)}</g>
</svg>`
}

export const STORYFLOW_CLOUD_VARIANT_COUNT = 6

export function storyflowCloudSpriteCacheKey(spec: StoryflowCloudSpriteSpec): string {
  const softnessBucket = Math.round(clamp01(spec.softness) * 10)
  const turbBucket = Math.round(clamp01(spec.turbulence) * 10)
  return `${spec.patternSeed}|${spec.color}|${softnessBucket}|${turbBucket}|${spec.variantIndex}`
}