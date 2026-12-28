import { storyflowEffectHash01 } from './storyflowEffectMath'

/** Sprite canvas — extra vertical padding so displacement + underside shadow never clip. */
export const STORYFLOW_CLOUD_SPRITE_VIEW_WIDTH = 520
export const STORYFLOW_CLOUD_SPRITE_VIEW_HEIGHT = 340
export const STORYFLOW_CLOUD_SPRITE_ASPECT =
  STORYFLOW_CLOUD_SPRITE_VIEW_WIDTH / STORYFLOW_CLOUD_SPRITE_VIEW_HEIGHT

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

/** One cohesive cumulus silhouette: puffy dome on top, flatter base along the bottom. */
function baseCumulusEllipses(seed: string, variantIndex: number, aspect: number): StoryflowCloudEllipse[] {
  const count = 6 + Math.floor(hash01(seed, variantIndex * 7) * 2)
  const ellipses: StoryflowCloudEllipse[] = []
  for (let i = 0; i < count; i += 1) {
    const vertical = i / Math.max(1, count - 1)
    const hx = hash01(seed, i * 11 + variantIndex * 3)
    const hy = hash01(seed, i * 11 + 1 + variantIndex * 3)
    const cx = 158 + hx * 204 + (vertical - 0.45) * 28
    const cy = 98 + vertical * 98 + hy * 22 * aspect
    const domeBoost = 1 + (1 - vertical) * 0.28
    const baseFlatten = 1 - vertical * 0.42
    const rx = (40 + hx * 54) * baseFlatten * (aspect > 1.05 ? 1.12 : 1) * domeBoost * 0.92
    const ry = (26 + hy * 36) * (domeBoost * 0.95 + baseFlatten * 0.55)
    ellipses.push({ cx, cy, rx, ry })
  }
  return ellipses
}

function midShadowEllipsesFromBase(base: StoryflowCloudEllipse[]): StoryflowCloudEllipse[] {
  return base.map((e) => {
    const belly = e.cy > 168
    return {
      cx: e.cx + 4,
      cy: e.cy + 11,
      rx: e.rx * (belly ? 0.9 : 0.96),
      ry: e.ry * (belly ? 0.86 : 0.94),
    }
  })
}

function undersideShadowEllipsesFromBase(base: StoryflowCloudEllipse[]): StoryflowCloudEllipse[] {
  return base.map((e) => {
    const belly = e.cy > 155
    return {
      cx: e.cx + 2,
      cy: e.cy + 24,
      rx: e.rx * (belly ? 0.8 : 0.9),
      ry: e.ry * (belly ? 0.74 : 0.86),
    }
  })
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
  return `<filter id="${id}" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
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

export function storyflowCloudSpriteSpec(
  patternSeed: number,
  variantIndex: number,
  color: string,
  softness: number,
  turbulence: number,
): StoryflowCloudSpriteSpec {
  return {
    patternSeed,
    variantIndex,
    color,
    softness,
    turbulence,
  }
}

/** Sprite specs preloaded for an effect — same keys the render loop must use. */
export function storyflowCloudSpriteSpecsForEffect(
  patternSeed: number,
  color: string,
  softness: number,
  turbulence: number,
): StoryflowCloudSpriteSpec[] {
  return Array.from({ length: STORYFLOW_CLOUD_VARIANT_COUNT }, (_, variantIndex) =>
    storyflowCloudSpriteSpec(patternSeed, variantIndex, color, softness, turbulence),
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
  const dispCore = 65 + turb * 40
  const dispL1 = dispCore
  const dispL2 = dispCore * 0.9
  const dispL3 = dispCore * 0.78

  const sunlit = baseCumulusEllipses(seedKey, spec.variantIndex, aspect)
  const mid = midShadowEllipsesFromBase(sunlit)
  const underside = undersideShadowEllipsesFromBase(sunlit)

  const defs = [
    layerFilter('cloudL1', noiseSeed, 5, dispL1, blur),
    layerFilter('cloudL2', noiseSeed, 4, dispL2, blur * 0.92),
    layerFilter('cloudL3', noiseSeed, 4, dispL3, blur * 0.85),
  ].join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${STORYFLOW_CLOUD_SPRITE_VIEW_WIDTH} ${STORYFLOW_CLOUD_SPRITE_VIEW_HEIGHT}" width="${STORYFLOW_CLOUD_SPRITE_VIEW_WIDTH}" height="${STORYFLOW_CLOUD_SPRITE_VIEW_HEIGHT}">
  <defs>${defs}</defs>
  <g filter="url(#cloudL1)">${ellipseMarkup(sunlit, colors.sunlit)}</g>
  <g filter="url(#cloudL2)" opacity="0.88">${ellipseMarkup(mid, colors.mid)}</g>
  <g filter="url(#cloudL3)" opacity="0.82">${ellipseMarkup(underside, colors.underside)}</g>
</svg>`
}

export const STORYFLOW_CLOUD_VARIANT_COUNT = 6

export function storyflowCloudSpriteCacheKey(spec: StoryflowCloudSpriteSpec): string {
  const softnessBucket = Math.round(clamp01(spec.softness) * 10)
  const turbBucket = Math.round(clamp01(spec.turbulence) * 10)
  return `${spec.patternSeed}|${spec.color}|${softnessBucket}|${turbBucket}|${spec.variantIndex}`
}