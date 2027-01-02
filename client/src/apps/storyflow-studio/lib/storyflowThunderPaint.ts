import type { StoryflowEffectElement } from '@shared/storyflowElements'
import { storyflowEffectHash01 } from '@shared/storyflowEffectMath'

type Pt = { x: number; y: number }

type ThunderSegment = {
  points: Pt[]
  level: 0 | 1 | 2
}

type ThunderTree = {
  origin: Pt
  segments: ThunderSegment[]
  junctions: Pt[]
}

function hash01(seed: string, index: number): number {
  return storyflowEffectHash01(seed, index)
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(clamp01(alpha) * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hex}${a}`
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = Number.parseInt(hex.slice(1), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function windOffset(windAngleDeg: number, y: number, h: number): number {
  const rad = (windAngleDeg * Math.PI) / 180
  return Math.tan(rad) * y
}

function fractalPath(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  displacement: number,
  depth: number,
  seed: string,
  key: number,
): Pt[] {
  if (depth <= 0) return [{ x: x0, y: y0 }, { x: x1, y: y1 }]
  const mx = (x0 + x1) / 2 + (hash01(seed, key) - 0.5) * displacement * 2
  const my = (y0 + y1) / 2 + (hash01(seed, key + 1) - 0.5) * displacement * 0.42
  const left = fractalPath(x0, y0, mx, my, displacement * 0.56, depth - 1, seed, key + 17)
  const right = fractalPath(mx, my, x1, y1, displacement * 0.56, depth - 1, seed, key + 43)
  return [...left.slice(0, -1), ...right]
}

function buildThunderTree(w: number, h: number, el: StoryflowEffectElement, strikeSeed: string): ThunderTree {
  const density = clamp01(el.intensity)
  const originX = w * (0.28 + hash01(strikeSeed, 1) * 0.44) + windOffset(el.windAngleDeg, 0, h) * 0.2
  const origin: Pt = { x: originX, y: h * 0.07 }
  const disp = w * 0.11 * el.scale * (0.45 + el.variation * 0.65)
  const depth = 6
  const trunkCount = 2 + Math.floor(hash01(strikeSeed, 2) * 2)
  const segments: ThunderSegment[] = []
  const junctions: Pt[] = [origin]

  for (let tr = 0; tr < trunkCount; tr += 1) {
    const spread = (trunkCount === 1 ? 0 : (tr / (trunkCount - 1) - 0.5) * 2) * w * 0.14
    const endX =
      origin.x +
      spread +
      windOffset(el.windAngleDeg, h, h) * 0.35 +
      (hash01(strikeSeed, 10 + tr) - 0.5) * w * 0.12
    const endY = h * (0.72 + hash01(strikeSeed, 20 + tr) * 0.22)
    const trunk = fractalPath(origin.x, origin.y, endX, endY, disp, depth, strikeSeed, 100 + tr * 200)
    segments.push({ points: trunk, level: 0 })

    const secondaryCount = 2 + Math.floor(hash01(strikeSeed, 30 + tr) * 3)
    for (let s = 0; s < secondaryCount; s += 1) {
      const idx = Math.floor((0.22 + hash01(strikeSeed, 40 + tr * 10 + s) * 0.58) * (trunk.length - 1))
      const anchor = trunk[idx]
      if (!anchor || anchor.y < h * 0.08) continue
      const side = hash01(strikeSeed, 50 + tr * 10 + s) > 0.5 ? 1 : -1
      const reach = w * (0.1 + hash01(strikeSeed, 60 + s) * 0.14)
      const drop = h * (0.1 + hash01(strikeSeed, 70 + s) * 0.16)
      const bx = anchor.x + side * reach
      const by = anchor.y + drop
      const branch = fractalPath(anchor.x, anchor.y, bx, by, disp * 0.42, 5, strikeSeed, 300 + tr * 80 + s * 40)
      segments.push({ points: branch, level: 1 })
      junctions.push(anchor)

      const tendrilCount = 1 + Math.floor(hash01(strikeSeed, 80 + s) * 2 * density)
      for (let ti = 0; ti < tendrilCount; ti += 1) {
        const tIdx = Math.floor(hash01(strikeSeed, 90 + ti) * (branch.length - 2)) + 1
        const tAnchor = branch[tIdx]
        if (!tAnchor) continue
        const tSide = side * (hash01(strikeSeed, 100 + ti) > 0.5 ? 1 : -1)
        const tx = tAnchor.x + tSide * w * (0.03 + hash01(strikeSeed, 110 + ti) * 0.06)
        const ty = tAnchor.y + h * (0.04 + hash01(strikeSeed, 120 + ti) * 0.08)
        const tendril = fractalPath(tAnchor.x, tAnchor.y, tx, ty, disp * 0.18, 4, strikeSeed, 500 + s * 30 + ti * 11)
        segments.push({ points: tendril, level: 2 })
      }
    }
  }

  const level1Segments = segments.filter((seg) => seg.level === 1)
  const extraTertiary = Math.round(12 * density * el.scale)
  for (let e = 0; e < extraTertiary; e += 1) {
    if (!level1Segments.length) break
    const pick = Math.floor(hash01(strikeSeed, 700 + e) * level1Segments.length)
    const parent = level1Segments[pick]!
    const idx = 1 + Math.floor(hash01(strikeSeed, 710 + e) * (parent.points.length - 2))
    const anchor = parent.points[idx]
    if (!anchor) continue
    const side = hash01(strikeSeed, 720 + e) > 0.5 ? 1 : -1
    const tx = anchor.x + side * w * (0.025 + hash01(strikeSeed, 730 + e) * 0.05)
    const ty = anchor.y + h * (0.03 + hash01(strikeSeed, 740 + e) * 0.06)
    segments.push({
      points: fractalPath(anchor.x, anchor.y, tx, ty, disp * 0.14, 3, strikeSeed, 800 + e * 7),
      level: 2,
    })
  }

  return { origin, segments, junctions }
}

function applyMicroJitter(points: Pt[], seed: string, t: number, amp: number, key: number): Pt[] {
  if (amp <= 0) return points
  return points.map((p, i) => ({
    x: p.x + (hash01(seed, key + i * 3) - 0.5) * amp * 2 + Math.sin(t * 38 + i * 0.7) * amp * 0.35,
    y: p.y + (hash01(seed, key + i * 3 + 1) - 0.5) * amp,
  }))
}

type StrikeAnim = {
  revealY: number
  brightness: number
  coreAlpha: number
  haloAlpha: number
  flash: number
  jitterAmp: number
  visible: boolean
}

function strikeIntervalSec(el: StoryflowEffectElement): number {
  return 60 / Math.max(0.5, el.strikeFrequency)
}

function strikeDurationSec(el: StoryflowEffectElement): number {
  const interval = strikeIntervalSec(el)
  return Math.min(interval * 0.55, 0.7 / Math.max(0.25, el.speed))
}

function strikeAnimation(el: StoryflowEffectElement, t: number, h: number, forcePhase?: number): StrikeAnim {
  const interval = strikeIntervalSec(el)
  const strikeDuration = strikeDurationSec(el)
  const cycle = t % interval
  const inStrike = forcePhase !== undefined ? true : cycle <= strikeDuration
  if (!inStrike) {
    return { revealY: 0, brightness: 0, coreAlpha: 0, haloAlpha: 0, flash: 0, jitterAmp: 0, visible: false }
  }
  const u = forcePhase !== undefined ? clamp01(forcePhase) : cycle / strikeDuration
  let revealY = h
  let brightness = 1
  let coreAlpha = 1
  let haloAlpha = 1
  let flash = 0
  let jitterAmp = 0

  if (u < 0.18) {
    const p = u / 0.18
    revealY = h * (0.05 + p * 0.93)
    brightness = 0.3 + p * 0.55
    flash = el.flashIntensity * p * 0.15
  } else if (u < 0.32) {
    const p = (u - 0.18) / 0.14
    revealY = h
    brightness = 0.85 + p * 0.15
    flash = el.flashIntensity * (0.55 + p * 0.45) * el.intensity
  } else if (u < 0.65) {
    const p = (u - 0.32) / 0.33
    revealY = h
    const flick = 0.68 + 0.32 * Math.abs(Math.sin(p * Math.PI * 5.5 + 0.4))
    brightness = flick * (1 - p * 0.2)
    jitterAmp = 1
    flash = el.flashIntensity * 0.22 * flick
  } else {
    const p = (u - 0.65) / 0.35
    revealY = h
    brightness = (1 - p) * 0.5
    coreAlpha = Math.max(0, 1 - p * 1.5)
    haloAlpha = Math.max(0, 1 - p * 0.7)
    flash = 0
  }

  return {
    revealY,
    brightness: brightness * el.intensity,
    coreAlpha,
    haloAlpha,
    flash,
    jitterAmp,
    visible: true,
  }
}

function clipPointsToReveal(points: Pt[], revealY: number): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i]!
    if (p.y <= revealY) {
      out.push(p)
      continue
    }
    if (out.length === 0) break
    const prev = out[out.length - 1]!
    if (prev.y === p.y) break
    const frac = (revealY - prev.y) / (p.y - prev.y)
    out.push({ x: prev.x + (p.x - prev.x) * frac, y: revealY })
    break
  }
  return out.length >= 2 ? out : []
}

function strokePolyline(ctx: CanvasRenderingContext2D, points: Pt[]): void {
  if (points.length < 2) return
  ctx.beginPath()
  ctx.moveTo(points[0]!.x, points[0]!.y)
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i]!.x, points[i]!.y)
  ctx.stroke()
}

/** Three overlapping length thirds so width tapers 1.0× → 0.6× → 0.25× without gaps. */
function strokeTaperedPolyline(ctx: CanvasRenderingContext2D, points: Pt[], baseLineWidth: number): void {
  if (points.length < 2) return
  const n = points.length
  const third = Math.max(1, Math.floor(n / 3))
  const steps = [
    { from: 0, to: Math.min(n, third + 1), mul: 1 },
    { from: third, to: Math.min(n, third * 2 + 1), mul: 0.6 },
    { from: third * 2, to: n, mul: 0.25 },
  ]
  for (const step of steps) {
    const slice = points.slice(step.from, step.to)
    if (slice.length < 2) continue
    ctx.lineWidth = Math.max(0.45, baseLineWidth * step.mul)
    strokePolyline(ctx, slice)
  }
}

function paintOriginFlare(
  ctx: CanvasRenderingContext2D,
  origin: Pt,
  color: string,
  w: number,
  h: number,
  alpha: number,
  softness: number,
): void {
  const { r, g, b } = hexToRgb(color)
  const rx = w * (0.055 + softness * 0.012)
  const ry = h * (0.01 + softness * 0.004)
  const outer = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, Math.max(rx, ry) * 2.2)
  outer.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.55})`)
  outer.addColorStop(0.45, `rgba(${r},${g},${b},${alpha * 0.2})`)
  outer.addColorStop(1, `rgba(${r},${g},${b},0)`)
  ctx.fillStyle = outer
  ctx.beginPath()
  ctx.ellipse(origin.x, origin.y, rx * 1.35, ry * 1.25, 0, 0, Math.PI * 2)
  ctx.fill()
  const core = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, Math.max(rx, ry) * 0.45)
  core.addColorStop(0, `rgba(255,255,255,${alpha * 0.95})`)
  core.addColorStop(0.35, `rgba(255,255,255,${alpha * 0.5})`)
  core.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.ellipse(origin.x, origin.y, rx * 0.55, ry * 0.85, 0, 0, Math.PI * 2)
  ctx.fill()
}

function paintAmbientBoltGlow(
  ctx: CanvasRenderingContext2D,
  tree: ThunderTree,
  color: string,
  w: number,
  h: number,
  alpha: number,
): void {
  if (alpha <= 0.01) return
  const { r, g, b } = hexToRgb(color)
  let cx = tree.origin.x
  let cy = tree.origin.y
  let count = 0
  for (const seg of tree.segments) {
    if (seg.level !== 0) continue
    for (const p of seg.points) {
      cx += p.x
      cy += p.y
      count += 1
    }
  }
  if (count > 0) {
    cx /= count + 1
    cy /= count + 1
  }
  const rad = Math.max(w, h) * 0.38
  const grad = ctx.createRadialGradient(cx, cy * 0.45, rad * 0.08, cx, cy, rad)
  grad.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.22})`)
  grad.addColorStop(0.55, `rgba(${r},${g},${b},${alpha * 0.08})`)
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
}

function paintJunctionSparks(ctx: CanvasRenderingContext2D, junctions: Pt[], alpha: number, w: number): void {
  if (alpha <= 0.02) return
  const size = Math.max(1.5, w * 0.0025)
  ctx.fillStyle = `rgba(255,255,255,${alpha * 0.85})`
  for (const j of junctions) {
    ctx.beginPath()
    ctx.arc(j.x, j.y, size, 0, Math.PI * 2)
    ctx.fill()
  }
}

export type PaintThunderOptions = {
  /** Pin strike timeline phase 0–1 (picker thumbnail at return-stroke peak). */
  forcePhase?: number
}

export function paintStoryflowThunder(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
  options?: PaintThunderOptions,
): void {
  const interval = strikeIntervalSec(el)
  const cycleIndex = Math.floor(t / interval)
  const strikeSeed = `${seed}:${cycleIndex}`
  const anim = strikeAnimation(el, t, h, options?.forcePhase)

  if (anim.flash > 0.008) {
    const sky = hexToRgb(el.color)
    ctx.save()
    ctx.fillStyle = `rgba(${sky.r},${sky.g},${sky.b},${anim.flash * 0.42})`
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = `rgba(245,248,255,${anim.flash * 0.18})`
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }

  if (!anim.visible || anim.brightness <= 0.01) return

  const tree = buildThunderTree(w, h, el, strikeSeed)
  const color = el.color
  const jitterAmp = anim.jitterAmp * w * 0.0022 * el.variation

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  paintAmbientBoltGlow(ctx, tree, color, w, h, anim.haloAlpha * anim.brightness * 0.9)
  paintOriginFlare(ctx, tree.origin, color, w, h, anim.brightness * anim.haloAlpha, el.softness)

  const minFilament = Math.max(0.5, w * 0.0042)
  const widthForLevel = (level: 0 | 1 | 2): number => {
    const base = Math.max(minFilament, w * 0.0035 * el.scale)
    if (level === 0) return base
    if (level === 1) return base * 0.58
    return base * 0.28
  }

  const passes = [
    { widthMul: 3.6, alphaMul: 0.13, color },
    { widthMul: 2.35, alphaMul: 0.28, color },
    { widthMul: 1, alphaMul: 0.58, color },
    { widthMul: 0.45, alphaMul: 0.92, color: '#ffffff' },
  ] as const

  for (const pass of passes) {
    const isCore = pass.color === '#ffffff'
    const passAlpha = (isCore ? anim.coreAlpha : anim.haloAlpha) * anim.brightness * pass.alphaMul
    if (passAlpha <= 0.01) continue
    ctx.strokeStyle = isCore ? `rgba(255,255,255,${passAlpha})` : withAlpha(color, passAlpha)
    for (const seg of tree.segments) {
      let pts = seg.points
      pts = clipPointsToReveal(pts, anim.revealY)
      if (pts.length < 2) continue
      if (anim.jitterAmp > 0 && pass.widthMul <= 1.2) {
        pts = applyMicroJitter(pts, strikeSeed, t, jitterAmp * (seg.level === 0 ? 1 : 0.45), seg.level * 1000)
      }
      const passWidth = Math.max(minFilament * 0.35, widthForLevel(seg.level) * pass.widthMul)
      strokeTaperedPolyline(ctx, pts, passWidth)
    }
  }

  paintJunctionSparks(ctx, tree.junctions, anim.coreAlpha * anim.brightness * 0.75, w)
  ctx.restore()
}

/** Picker preview time → phase at return-stroke peak (~0.25). */
export function thunderPreviewTime(el: StoryflowEffectElement): number {
  return strikeDurationSec(el) * 0.25
}