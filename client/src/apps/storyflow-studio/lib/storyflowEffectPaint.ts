import type { StoryflowEffectBlendMode, StoryflowEffectElement, StoryflowEffectKind } from '@shared/storyflowElements'
import {
  clampEffectUnit,
  effectLocalTimeSec,
  effectSeedFromElement,
  storyflowEffectHash01,
} from '@shared/storyflowEffectMath'
import { buildPreviewEffectElement, isStoryflowLegacyEffectKind } from '@shared/storyflowEffectPresets'
import type { StoryflowEffectAddKind } from './storyflowEffectKinds'

export type PaintStoryflowEffectOptions = {
  /** When false, pixels use `source-over` so CSS `mix-blend-mode` can match export on the live canvas. */
  canvasBlend?: boolean
}

function clamp01(value: number): number {
  return clampEffectUnit(value)
}

function hash01(seed: string, index: number): number {
  return storyflowEffectHash01(seed, index)
}

function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(clamp01(alpha) * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hex}${a}`
}

function canvasBlendMode(mode: StoryflowEffectBlendMode): GlobalCompositeOperation {
  switch (mode) {
    case 'screen':
      return 'screen'
    case 'lighter':
      return 'lighter'
    case 'multiply':
      return 'multiply'
    case 'overlay':
      return 'overlay'
    default:
      return 'source-over'
  }
}

function windDrift(windAngleDeg: number, y: number, h: number): number {
  const rad = (windAngleDeg * Math.PI) / 180
  return Math.tan(rad) * y
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = Number.parseInt(hex.slice(1), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function stratifiedPosition(seed: string, index: number, total: number, w: number, h: number): { x: number; y: number } {
  const cols = Math.max(1, Math.ceil(Math.sqrt(total)))
  const rows = Math.max(1, Math.ceil(total / cols))
  const col = index % cols
  const row = Math.floor(index / cols)
  const jx = hash01(seed, index * 5)
  const jy = hash01(seed, index * 5 + 1)
  return {
    x: ((col + jx) / cols) * w,
    y: ((row + jy) / rows) * h,
  }
}

function paintRainStreak(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string,
  alpha: number,
): void {
  const grad = ctx.createLinearGradient(x1, y1, x2, y2)
  grad.addColorStop(0, withAlpha(color, 0))
  grad.addColorStop(0.55, withAlpha(color, alpha * 0.25))
  grad.addColorStop(1, withAlpha(color, alpha))
  ctx.strokeStyle = grad
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

// —— Legacy small-box overlays (older saved projects) ——

function paintSpotlight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  intensity: number,
  t: number,
): void {
  const pulse = 0.85 + 0.15 * Math.sin(t * 2.4)
  const cx = w * 0.5
  const cy = h * 0.5
  const rx = w * (0.35 + 0.05 * Math.sin(t * 1.1))
  const ry = h * (0.35 + 0.05 * Math.cos(t * 1.3))
  const dim = clamp01(intensity) * 0.72 * pulse

  ctx.save()
  ctx.fillStyle = `rgba(0,0,0,${dim})`
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'destination-out'
  const grad = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.15, cx, cy, Math.max(rx, ry))
  grad.addColorStop(0, 'rgba(0,0,0,1)')
  grad.addColorStop(0.65, 'rgba(0,0,0,0.35)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  ctx.strokeStyle = withAlpha(color, 0.35 * intensity)
  ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.02)
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function paintHighlight(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, intensity: number, t: number): void {
  const sweep = clamp01(0.15 + (t % 2.8) / 2.8)
  const pad = Math.min(w, h) * 0.08
  const bandW = w * 0.42
  const x = pad + (w - pad * 2 - bandW) * sweep
  ctx.save()
  ctx.globalAlpha = clamp01(intensity) * 0.55
  ctx.fillStyle = color
  ctx.beginPath()
  const r = Math.min(8, h * 0.12)
  ctx.roundRect(x, pad, bandW, h - pad * 2, r)
  ctx.fill()
  ctx.restore()
}

function paintGlow(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, intensity: number, t: number): void {
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.2)
  const pad = Math.min(w, h) * 0.12
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = (12 + 28 * pulse) * clamp01(intensity) * (Math.min(w, h) / 120)
  ctx.strokeStyle = withAlpha(color, 0.25 + 0.45 * pulse * intensity)
  ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.04)
  const r = Math.min(16, Math.min(w, h) * 0.18)
  ctx.beginPath()
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, r)
  ctx.stroke()
  ctx.fillStyle = withAlpha(color, 0.08 * intensity)
  ctx.fill()
  ctx.restore()
}

function paintUnderline(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, intensity: number, t: number): void {
  const progress = clamp01((t % 2.2) / 1.6)
  const y = h * 0.78
  const left = w * 0.1
  const right = w * 0.9
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(2, h * 0.06 * clamp01(intensity))
  ctx.lineCap = 'round'
  ctx.beginPath()
  const segments = 24
  for (let i = 0; i <= segments; i += 1) {
    const frac = i / segments
    if (frac > progress) break
    const x = left + (right - left) * frac
    const wobble = Math.sin(frac * Math.PI * 4 + t * 2) * h * 0.02
    if (i === 0) ctx.moveTo(x, y + wobble)
    else ctx.lineTo(x, y + wobble)
  }
  ctx.stroke()
  ctx.restore()
}

function paintParticlesLegacy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  intensity: number,
  t: number,
  seed: string,
): void {
  const count = 18
  const burst = clamp01((t % 3.2) / 0.35)
  ctx.save()
  for (let i = 0; i < count; i += 1) {
    const hx = hash01(seed, i)
    const hy = hash01(seed, i + 97)
    const speed = 0.35 + hash01(seed, i + 203) * 0.65
    const angle = hash01(seed, i + 311) * Math.PI * 2
    const life = (t * speed + hx) % 2.4
    const alpha = clamp01(intensity) * (life < 0.35 ? life / 0.35 : 1 - (life - 0.35) / 2.05) * burst
    if (alpha <= 0.01) continue
    const cx = w * (0.2 + hx * 0.6) + Math.cos(angle) * w * 0.08 * life
    const cy = h * (0.25 + hy * 0.5) - life * h * 0.22
    const size = (2 + hash01(seed, i + 401) * 5) * (Math.min(w, h) / 140)
    ctx.fillStyle = withAlpha(color, alpha)
    ctx.beginPath()
    ctx.arc(cx, cy, size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// —— Full-screen atmospheric ——

function paintRain(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const density = clamp01(el.intensity)
  const layers = [
    { count: Math.round(60 * density), depth: 0.35, speedMul: 1.85, lenMul: 0.42, alphaMul: 0.4, widthMul: 0.55 },
    { count: Math.round(120 * density), depth: 0.68, speedMul: 1.35, lenMul: 0.7, alphaMul: 0.72, widthMul: 0.85 },
    { count: Math.round(220 * density), depth: 1, speedMul: 1, lenMul: 1, alphaMul: 1, widthMul: 1.15 },
  ]
  const slant = (el.windAngleDeg * Math.PI) / 180
  const lenBase = h * (0.028 + 0.034 * el.scale)
  ctx.save()
  let streakIndex = 0
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i += 1) {
      const hx = hash01(seed, streakIndex + layer.depth * 1000)
      const phase = (t * layer.speedMul * (0.85 + layer.depth * 0.35) + hx * 9 + i * 0.002) % 1
      const col = stratifiedPosition(`${seed}:rain`, streakIndex, layer.count, w, h)
      const x0 = col.x + windDrift(el.windAngleDeg, phase * h, h) * 0.35
      const y0 = phase * h * 1.18 - h * 0.12
      const len = lenBase * layer.lenMul * (0.75 + hash01(seed, streakIndex + 11) * 0.45)
      const dx = Math.sin(slant) * len * 0.35
      const dy = Math.cos(slant) * len * (0.55 + layer.depth * 0.45)
      const alpha =
        density * (0.1 + layer.depth * 0.28) * layer.alphaMul * (0.65 + 0.35 * hash01(seed, streakIndex + 17))
      const width = Math.max(0.45, layer.widthMul * el.scale * (w / 960))
      paintRainStreak(ctx, x0, y0, x0 + dx, y0 + dy, width, el.color, alpha)
      streakIndex += 1
    }
  }
  const mist = ctx.createLinearGradient(0, h * 0.5, 0, h)
  const { r, g, b } = hexToRgb(el.color)
  mist.addColorStop(0, `rgba(${r},${g},${b},0)`)
  mist.addColorStop(1, `rgba(${r},${g},${b},${density * 0.1 * el.softness})`)
  ctx.fillStyle = mist
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
}

function paintSnow(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const density = clamp01(el.intensity)
  const layerDefs = [
    { count: Math.round(50 * density), depth: 0.35, speed: 0.11, sizeMul: 0.55, alphaMul: 0.45 },
    { count: Math.round(95 * density), depth: 0.65, speed: 0.17, sizeMul: 0.85, alphaMul: 0.75 },
    { count: Math.round(180 * density), depth: 1, speed: 0.24, sizeMul: 1.15, alphaMul: 1 },
  ]
  ctx.save()
  let flakeIndex = 0
  for (const layer of layerDefs) {
    for (let i = 0; i < layer.count; i += 1) {
      const base = stratifiedPosition(`${seed}:snow-${layer.depth}`, i, layer.count, w, h)
      const phase = hash01(seed, flakeIndex + 51)
      const speed = layer.speed * (1 + el.variation * 0.25)
      const swayAmp = w * 0.022 * (0.5 + el.variation) * (0.5 + layer.depth)
      const swayFreq = 1.1 + hash01(seed, flakeIndex + 60) * 1.8
      const y = ((t * speed * h * 0.38 + phase * h + base.y * 0.15) % (h * 1.14)) - h * 0.07
      const sway = Math.sin(t * swayFreq + phase * 14) * swayAmp
      const x = base.x + sway + windDrift(el.windAngleDeg, y, h) * 0.4
      const core = (1.2 + layer.depth * 2.2) * layer.sizeMul * el.scale * (Math.min(w, h) / 780)
      const alpha = density * (0.18 + layer.depth * 0.42) * layer.alphaMul
      const halo = core * (1.8 + el.softness * 2.2)
      const glow = ctx.createRadialGradient(x, y, 0, x, y, halo)
      glow.addColorStop(0, withAlpha('#ffffff', alpha * 0.95))
      glow.addColorStop(0.18, withAlpha(el.color, alpha * 0.85))
      glow.addColorStop(0.5, withAlpha(el.color, alpha * 0.22))
      glow.addColorStop(1, withAlpha(el.color, 0))
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(x, y, halo, 0, Math.PI * 2)
      ctx.fill()
      flakeIndex += 1
    }
  }
  ctx.restore()
}

function paintClouds(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const lobes = Math.round(22 * clamp01(el.intensity) * el.scale)
  const { r, g, b } = hexToRgb(el.color)
  ctx.save()
  for (let i = 0; i < lobes; i += 1) {
    const cell = stratifiedPosition(`${seed}:cloud`, i, lobes, w, h)
    const hx = hash01(seed, i + 77)
    const drift = (t * 0.035 * (0.5 + hx) + hx) % 1.25
    const cx = cell.x * 0.92 + (drift - 0.5) * w * 0.28 + windDrift(el.windAngleDeg, cell.y, h) * 0.25
    const cy = cell.y * 0.75 + h * 0.06
    const rx = w * (0.11 + hx * 0.14) * el.scale
    const ry = h * (0.045 + hx * 0.07) * el.scale * (0.75 + el.softness * 0.35)
    const alpha = el.intensity * (0.06 + hx * 0.14)
    const grad = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.15, cx, cy, Math.max(rx, ry))
    grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`)
    grad.addColorStop(0.55, `rgba(${r},${g},${b},${alpha * 0.55})`)
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.ellipse(cx, cy, rx, ry, hash01(seed, i + 3) * 0.5 - 0.25, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function paintSmoke(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const cols = 10
  const rows = 8
  const puffsPerCell = 4
  const { r, g, b } = hexToRgb(el.color)
  ctx.save()
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      for (let p = 0; p < puffsPerCell; p += 1) {
        const i = row * cols * puffsPerCell + col * puffsPerCell + p
        const hx = hash01(seed, i)
        const life = (t * 0.06 * (0.45 + hx) + hx * 1.7 + row * 0.05 + el.variation * 0.15) % 1
        const cellW = w / cols
        const cellH = h / rows
        const jx = hash01(seed, i + 13)
        const jy = hash01(seed, i + 29)
        const cx =
          col * cellW +
          jx * cellW +
          Math.sin(t * 0.35 + i * 0.4) * cellW * 0.08 * el.variation +
          windDrift(el.windAngleDeg, life * h, h) * 0.45
        const cy = h * (0.96 - life * 1.05) + row * (cellH * 0.08) + jy * cellH * 0.25
        const rx = cellW * (0.35 + hx * 0.55) * el.scale * (0.65 + el.softness * 0.45)
        const ry = cellH * (0.55 + jy * 0.8) * el.scale * (0.7 + el.softness * 0.55)
        const alpha = el.intensity * (0.04 + (1 - life) * 0.16) * (0.55 + hash01(seed, i + 41) * 0.45)
        const grad = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.08, cx, cy, Math.max(rx, ry))
        grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`)
        grad.addColorStop(0.45, `rgba(${r},${g},${b},${alpha * 0.45})`)
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx, ry * 1.15, hash01(seed, i + 7) * 0.35 - 0.18, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.restore()
}

type LightningPoint = { x: number; y: number }

function buildLightningPath(
  xTop: number,
  yTop: number,
  xBot: number,
  yBot: number,
  segments: number,
  jitter: number,
  seed: string,
  pathKey: number,
): LightningPoint[] {
  const points: LightningPoint[] = [{ x: xTop, y: yTop }]
  let px = xTop
  let py = yTop
  const dyStep = (yBot - yTop) / segments
  const driftX = (xBot - xTop) / segments
  let zigzag = hash01(seed, pathKey + 999) > 0.5 ? 1 : -1

  for (let s = 1; s <= segments; s += 1) {
    const frac = s / segments
    const amp = jitter * (1.05 - frac * 0.35)
    if (hash01(seed, pathKey + s * 7) > 0.38) zigzag *= -1
    const wobble = (hash01(seed, pathKey + s * 11) - 0.5) * amp * 0.35
    const lateral = zigzag * amp * (0.62 + hash01(seed, pathKey + s) * 0.55) + wobble
    const vertical = dyStep * (0.82 + hash01(seed, pathKey + s + 90) * 0.38)
    px += driftX + lateral
    py += vertical
    points.push({ x: px, y: py })
  }
  points[points.length - 1] = { x: points[points.length - 1]!.x * 0.35 + xBot * 0.65, y: yBot }
  return points
}

function strokeLightningPath(ctx: CanvasRenderingContext2D, points: LightningPoint[]): void {
  if (points.length < 2) return
  ctx.beginPath()
  ctx.moveTo(points[0]!.x, points[0]!.y)
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i]!.x, points[i]!.y)
  ctx.stroke()
}

function paintThunderBolt(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  el: StoryflowEffectElement,
  strikeSeed: string,
): void {
  const startX = w * (0.22 + hash01(strikeSeed, 1) * 0.56)
  const endX = startX + windDrift(el.windAngleDeg, h, h) * 0.22 + (hash01(strikeSeed, 2) - 0.5) * w * 0.14
  const jitter = w * 0.055 * (0.55 + el.variation * 0.65)
  const main = buildLightningPath(startX, 0, endX, h * 0.9, 18, jitter, strikeSeed, 10)
  const branches: LightningPoint[][] = []
  const forkCount = 2 + Math.floor(hash01(strikeSeed, 298) * 3)
  const usedAnchors = new Set<number>()
  for (let b = 0; b < forkCount; b += 1) {
    const side = b % 2 === 0 ? -1 : 1
    const minIdx = 4
    const maxIdx = Math.max(minIdx + 1, main.length - 3)
    let anchorIdx = minIdx + Math.floor(hash01(strikeSeed, 310 + b * 5) * (maxIdx - minIdx))
    for (let guard = 0; usedAnchors.has(anchorIdx) && guard < 12; guard += 1) {
      anchorIdx = minIdx + ((anchorIdx - minIdx + 2) % (maxIdx - minIdx))
    }
    usedAnchors.add(anchorIdx)
    const anchor = main[anchorIdx]
    if (!anchor) continue
    const reach = w * (0.07 + hash01(strikeSeed, 330 + b) * 0.16)
    const drop = h * (0.09 + hash01(strikeSeed, 340 + b) * 0.16)
    const bx = anchor.x + side * reach + (hash01(strikeSeed, 350 + b) - 0.5) * w * 0.04
    const by = anchor.y + drop
    branches.push(buildLightningPath(anchor.x, anchor.y, bx, by, 10, jitter * (0.48 + hash01(strikeSeed, 360 + b) * 0.22), strikeSeed, 400 + b * 25))
  }

  const glowColor = el.color
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = withAlpha(glowColor, 0.55 * el.intensity)
  ctx.lineWidth = Math.max(3, w * 0.012 * el.scale)
  ctx.shadowColor = withAlpha(glowColor, 0.9)
  ctx.shadowBlur = (14 + 36 * el.softness) * el.scale * (w / 900)
  strokeLightningPath(ctx, main)
  for (const branch of branches) strokeLightningPath(ctx, branch)
  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'
  ctx.lineWidth = Math.max(1, w * 0.0025 * el.scale)
  strokeLightningPath(ctx, main)
  for (const branch of branches) {
    ctx.lineWidth = Math.max(0.75, w * 0.0018 * el.scale)
    strokeLightningPath(ctx, branch)
  }
  ctx.restore()
}

function paintThunder(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const interval = 60 / Math.max(0.5, el.strikeFrequency)
  const cycle = t % interval
  const strikeActive = cycle < interval * 0.2
  const flashEnvelope = strikeActive ? Math.pow(1 - cycle / (interval * 0.2), 1.6) : 0
  const flash = el.flashIntensity * flashEnvelope

  if (flash > 0.008) {
    ctx.save()
    const sky = hexToRgb(el.color)
    ctx.fillStyle = `rgba(${sky.r},${sky.g},${sky.b},${flash * 0.48 * el.intensity})`
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = `rgba(245,248,255,${flash * 0.22 * el.intensity})`
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }

  if (!strikeActive || cycle > interval * 0.16) return
  const strikeSeed = `${seed}:${Math.floor(t / interval)}`
  paintThunderBolt(ctx, w, h, el, strikeSeed)
}

function paintFog(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const bands = Math.round(14 * clamp01(el.intensity))
  const { r, g, b } = hexToRgb(el.color)
  ctx.save()
  for (let b = 0; b < bands; b += 1) {
    const cell = stratifiedPosition(`${seed}:fog`, b, bands, w, h)
    const hy = hash01(seed, b + 30)
    const drift = (t * 0.045 * (0.35 + hy) + hy * 0.2) % 1.2
    const bandH = h * (0.12 + hy * 0.1) * el.scale
    const y = cell.y * 0.85 + Math.sin(t * 0.28 + b) * h * 0.018
    const x = cell.x * 0.85 + (drift - 0.5) * w * 0.35 + windDrift(el.windAngleDeg, y, h) * 0.35
    const grad = ctx.createLinearGradient(x, y - bandH, x + w * 0.6, y + bandH)
    const alpha = el.intensity * (0.04 + hy * 0.11) * (0.65 + el.softness * 0.5)
    grad.addColorStop(0, `rgba(${r},${g},${b},0)`)
    grad.addColorStop(0.35, `rgba(${r},${g},${b},${alpha})`)
    grad.addColorStop(0.65, `rgba(${r},${g},${b},${alpha * 0.85})`)
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
    ctx.fillStyle = grad
    ctx.fillRect(x - w * 0.15, y - bandH, w * 0.9, bandH * 2)
  }
  ctx.restore()
}

function paintEmbers(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const count = Math.round(110 * el.intensity * el.scale)
  ctx.save()
  for (let i = 0; i < count; i += 1) {
    const hx = hash01(seed, i)
    const cell = stratifiedPosition(`${seed}:ember`, i, count, w, h)
    const life = (t * (0.35 + hx * 0.45) + hx * 3) % 2.4
    const rise = life / 2.4
    const x = cell.x + windDrift(el.windAngleDeg, rise * h, h) + Math.sin(t * 2 + i) * w * 0.015 * el.variation
    const y = h * (0.98 - rise * 1.05)
    const flicker = 0.55 + 0.45 * Math.sin(t * 9 + hx * 20)
    const alpha = el.intensity * (1 - rise) * flicker * 0.85
    const size = (1.5 + hx * 4) * el.scale * (Math.min(w, h) / 800)
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size * (2.5 + el.softness))
    glow.addColorStop(0, withAlpha(el.color, alpha))
    glow.addColorStop(0.5, withAlpha('#fef08a', alpha * 0.35))
    glow.addColorStop(1, withAlpha(el.color, 0))
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(x, y, size * 2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function paintDust(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const motes = Math.round(95 * el.intensity * el.scale)
  ctx.save()
  for (let i = 0; i < motes; i += 1) {
    const hx = hash01(seed, i)
    const cell = stratifiedPosition(`${seed}:dust`, i, motes, w, h)
    const depth = 0.3 + hash01(seed, i + 29) * 0.7
    const driftT = t * (0.08 + depth * 0.12) + hx * 4
    const x = (cell.x + Math.sin(driftT) * w * 0.04 * el.variation + windDrift(el.windAngleDeg, cell.y, h)) % w
    const y = (cell.y + Math.cos(driftT * 0.7) * h * 0.03) % h
    const size = (3 + depth * 12 * el.scale) * (Math.min(w, h) / 900)
    const alpha = el.intensity * (0.06 + depth * 0.2) * (0.6 + el.softness * 0.5)
    const grad = ctx.createRadialGradient(x, y, 0, x, y, size)
    grad.addColorStop(0, withAlpha(el.color, alpha))
    grad.addColorStop(0.35, withAlpha(el.color, alpha * 0.35))
    grad.addColorStop(1, withAlpha(el.color, 0))
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function paintSunbeams(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const rad = (el.windAngleDeg * Math.PI) / 180
  const beams = 9
  const { r, g, b } = hexToRgb(el.color)
  const pulse = 0.75 + 0.25 * Math.sin(t * 0.9)
  ctx.save()
  ctx.translate(w * 0.5, h * 0.05)
  ctx.rotate(rad)
  for (let i = 0; i < beams; i += 1) {
    const spread = w * (0.22 + hash01(seed, i) * 0.28) * el.scale
    const slot = stratifiedPosition(`${seed}:beam`, i, beams, w, h)
    const offset = (slot.x - w * 0.5) + Math.sin(t * 0.25 + i) * w * 0.035
    const alpha = el.intensity * pulse * (0.06 + hash01(seed, i + 90) * 0.14) * (0.5 + el.softness * 0.5)
    const grad = ctx.createLinearGradient(offset - spread, 0, offset + spread, h * 1.2)
    grad.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.9})`)
    grad.addColorStop(0.45, `rgba(${r},${g},${b},${alpha * 0.35})`)
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(offset - spread * 0.12, 0)
    ctx.lineTo(offset + spread * 0.12, 0)
    ctx.lineTo(offset + spread, h * 1.2)
    ctx.lineTo(offset - spread, h * 1.2)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

function paintConfetti(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const pieces = Math.round(130 * el.intensity * el.scale)
  const palette = [el.color, '#38bdf8', '#4ade80', '#fbbf24', '#f472b6', '#a78bfa']
  ctx.save()
  for (let i = 0; i < pieces; i += 1) {
    const hx = hash01(seed, i)
    const hy = hash01(seed, i + 44)
    const cell = stratifiedPosition(`${seed}:confetti`, i, pieces, w, h)
    const life = (t * (0.45 + hx * 0.55) + hy * 2) % 2.8
    const fall = life / 2.8
    const spin = t * (2 + hx * 6) + hx * 10
    const x = cell.x + windDrift(el.windAngleDeg, fall * h, h) + Math.sin(t + i) * w * 0.02 * el.variation
    const y = -h * 0.08 + fall * h * 1.15
    const pw = (6 + hx * 10) * el.scale * (Math.min(w, h) / 720)
    const ph = (4 + hy * 8) * el.scale * (Math.min(w, h) / 720)
    const color = palette[Math.floor(hash01(seed, i + 88) * palette.length)]!
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(spin)
    ctx.globalAlpha = el.intensity * (fall < 0.08 ? fall / 0.08 : 1 - (fall - 0.08) / 0.92) * 0.9
    ctx.fillStyle = color
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph)
    ctx.restore()
  }
  ctx.restore()
}

function paintLegacyKind(
  ctx: CanvasRenderingContext2D,
  kind: StoryflowEffectKind,
  w: number,
  h: number,
  el: StoryflowEffectElement,
  t: number,
  seed: string,
): void {
  const { color, intensity } = el
  switch (kind) {
    case 'highlight':
    case 'highlight-box':
      paintHighlight(ctx, w, h, color, intensity, t)
      break
    case 'underline':
    case 'underline-draw':
      paintUnderline(ctx, w, h, color, intensity, t)
      break
    case 'glow':
    case 'blur':
      paintGlow(ctx, w, h, color, intensity, t)
      break
    case 'particles':
    case 'circle-draw':
      paintParticlesLegacy(ctx, w, h, color, intensity, t, seed)
      break
    case 'vignette':
    case 'spotlight':
    default:
      paintSpotlight(ctx, w, h, color, intensity, t)
  }
}

function paintAtmosphericKind(
  ctx: CanvasRenderingContext2D,
  kind: StoryflowEffectKind,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  switch (kind) {
    case 'rain':
      paintRain(ctx, el, w, h, t, seed)
      break
    case 'snow':
      paintSnow(ctx, el, w, h, t, seed)
      break
    case 'clouds':
      paintClouds(ctx, el, w, h, t, seed)
      break
    case 'smoke':
      paintSmoke(ctx, el, w, h, t, seed)
      break
    case 'thunder':
      paintThunder(ctx, el, w, h, t, seed)
      break
    case 'fog':
      paintFog(ctx, el, w, h, t, seed)
      break
    case 'embers':
      paintEmbers(ctx, el, w, h, t, seed)
      break
    case 'dust':
      paintDust(ctx, el, w, h, t, seed)
      break
    case 'sunbeams':
      paintSunbeams(ctx, el, w, h, t, seed)
      break
    case 'confetti':
      paintConfetti(ctx, el, w, h, t, seed)
      break
    default:
      paintRain(ctx, el, w, h, t, seed)
  }
}

function paintEffectKind(
  ctx: CanvasRenderingContext2D,
  kind: StoryflowEffectKind,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  if (isStoryflowLegacyEffectKind(kind)) {
    paintLegacyKind(ctx, kind, w, h, el, t, seed)
  } else {
    paintAtmosphericKind(ctx, kind, el, w, h, t, seed)
  }
}

export function paintStoryflowEffectPreview(
  ctx: CanvasRenderingContext2D,
  kind: StoryflowEffectAddKind,
  w: number,
  h: number,
  previewT: number,
): void {
  const previewEl = buildPreviewEffectElement(kind, w, h)
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, w, h)
  const seed = effectSeedFromElement(previewEl.id, previewEl.patternSeed)
  ctx.save()
  ctx.globalCompositeOperation = canvasBlendMode(previewEl.blendMode)
  paintAtmosphericKind(ctx, kind, previewEl, w, h, previewT, seed)
  ctx.restore()
}

export function paintStoryflowEffect(
  ctx: CanvasRenderingContext2D,
  element: StoryflowEffectElement,
  boxW: number,
  boxH: number,
  sceneLocalTimeSec: number,
  options?: PaintStoryflowEffectOptions,
): void {
  const t = effectLocalTimeSec(sceneLocalTimeSec, element.startTime, element.speed)
  const seed = effectSeedFromElement(element.id, element.patternSeed)
  const useCanvasBlend = options?.canvasBlend !== false
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, boxW, boxH)
  ctx.clip()
  ctx.globalCompositeOperation = useCanvasBlend ? canvasBlendMode(element.blendMode) : 'source-over'
  paintEffectKind(ctx, element.effectKind, element, boxW, boxH, t, seed)
  ctx.restore()
}