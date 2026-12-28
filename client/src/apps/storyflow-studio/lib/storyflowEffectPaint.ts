import type { StoryflowEffectBlendMode, StoryflowEffectElement, StoryflowEffectKind } from '@shared/storyflowElements'
import {
  clampEffectUnit,
  effectLocalTimeSec,
  effectSeedFromElement,
  storyflowEffectHash01,
} from '@shared/storyflowEffectMath'
import { isStoryflowLegacyEffectKind } from '@shared/storyflowEffectPresets'
import type { StoryflowEffectAddKind } from './storyflowEffectKinds'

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
  const layers = [
    { count: 90, depth: 0.35, speedMul: 1.85 },
    { count: 140, depth: 0.65, speedMul: 1.35 },
    { count: 200, depth: 1, speedMul: 1 },
  ]
  const slant = (el.windAngleDeg * Math.PI) / 180
  const lenBase = h * 0.045 * el.scale
  ctx.save()
  ctx.strokeLinecap = 'round'
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i += 1) {
      const hx = hash01(seed, i + layer.depth * 1000)
      const phase = (t * layer.speedMul * (0.8 + layer.depth) + hx * 12) % 1
      const x0 = hx * w * 1.08 - w * 0.04 + windDrift(el.windAngleDeg, phase * h, h)
      const y0 = phase * h * 1.15 - h * 0.08
      const len = lenBase * (0.5 + layer.depth * 0.9)
      const dx = Math.sin(slant) * len
      const dy = Math.cos(slant) * len * (0.25 + layer.depth * 0.85)
      const alpha = el.intensity * (0.08 + layer.depth * 0.22) * (0.7 + 0.3 * hash01(seed, i + 17))
      ctx.strokeStyle = withAlpha(el.color, alpha)
      ctx.lineWidth = Math.max(0.5, (0.6 + layer.depth) * el.scale * (w / 900))
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x0 + dx, y0 + dy)
      ctx.stroke()
    }
  }
  const mist = ctx.createLinearGradient(0, h * 0.55, 0, h)
  const { r, g, b } = hexToRgb(el.color)
  mist.addColorStop(0, `rgba(${r},${g},${b},0)`)
  mist.addColorStop(1, `rgba(${r},${g},${b},${el.intensity * 0.12 * el.softness})`)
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
  const flakes = Math.round(120 * el.intensity * el.scale)
  ctx.save()
  for (let i = 0; i < flakes; i += 1) {
    const hx = hash01(seed, i)
    const hy = hash01(seed, i + 51)
    const depth = 0.35 + hash01(seed, i + 99) * 0.65
    const speed = (0.12 + depth * 0.28) * (1 + el.variation * 0.35)
    const swayAmp = w * 0.03 * (0.4 + el.variation)
    const y = ((t * speed * h * 0.35 + hy * h) % (h * 1.12)) - h * 0.06
    const sway = Math.sin(t * 1.3 + hx * 12) * swayAmp
    const x = hx * w + sway + windDrift(el.windAngleDeg, y, h)
    const size = (2 + depth * 6) * el.scale * (Math.min(w, h) / 720)
    const alpha = el.intensity * (0.15 + depth * 0.45)
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size * (2 + el.softness * 2))
    glow.addColorStop(0, withAlpha(el.color, alpha))
    glow.addColorStop(0.45, withAlpha(el.color, alpha * 0.45))
    glow.addColorStop(1, withAlpha(el.color, 0))
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(x, y, size * (1.5 + el.softness), 0, Math.PI * 2)
    ctx.fill()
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
  const blobs = Math.round(10 + 8 * el.scale)
  const { r, g, b } = hexToRgb(el.color)
  ctx.save()
  for (let i = 0; i < blobs; i += 1) {
    const hx = hash01(seed, i)
    const hy = hash01(seed, i + 77)
    const drift = (t * 0.04 * (0.6 + hx) + hx) % 1.35
    const cx = (drift - 0.2) * w * 1.25 + windDrift(el.windAngleDeg, hy * h, h)
    const cy = h * (0.08 + hy * 0.55)
    const rx = w * (0.18 + hx * 0.22) * el.scale
    const ry = h * (0.06 + hy * 0.1) * el.scale * (0.8 + el.softness)
    const alpha = el.intensity * (0.08 + hy * 0.18)
    const grad = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.2, cx, cy, Math.max(rx, ry))
    grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`)
    grad.addColorStop(0.55, `rgba(${r},${g},${b},${alpha * 0.55})`)
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.ellipse(cx, cy, rx, ry, hash01(seed, i + 3) * 0.4 - 0.2, 0, Math.PI * 2)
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
  const plumes = Math.round(14 + 10 * el.scale)
  const { r, g, b } = hexToRgb(el.color)
  ctx.save()
  for (let i = 0; i < plumes; i += 1) {
    const hx = hash01(seed, i)
    const life = (t * 0.08 * (0.5 + hx) + hx * 2 + el.variation) % 1
    const cx = w * (0.1 + hx * 0.8) + windDrift(el.windAngleDeg, life * h, h) + Math.sin(t * 0.5 + i) * w * 0.02 * el.variation
    const cy = h * (0.92 - life * 1.05)
    const rad = Math.min(w, h) * (0.12 + hx * 0.18) * el.scale * (0.7 + el.softness * 0.6)
    const alpha = el.intensity * (0.06 + (1 - life) * 0.22)
    const grad = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad)
    grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`)
    grad.addColorStop(0.5, `rgba(${r},${g},${b},${alpha * 0.4})`)
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, rad, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawLightningBranch(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  depth: number,
  jitter: number,
  seed: string,
  branchIndex: number,
): void {
  if (depth <= 0) return
  const segments = 6
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  let px = x1
  let py = y1
  for (let s = 1; s <= segments; s += 1) {
    const frac = s / segments
    const tx = x1 + (x2 - x1) * frac
    const ty = y1 + (y2 - y1) * frac
    const jx = (hash01(seed, branchIndex + s) - 0.5) * jitter * (1 - frac * 0.35)
    const jy = (hash01(seed, branchIndex + s + 40) - 0.5) * jitter * 0.65
    px = tx + jx
    py = ty + jy
    ctx.lineTo(px, py)
    if (depth > 1 && s === 3 && hash01(seed, branchIndex + 200) > 0.55) {
      const bx = px + (hash01(seed, branchIndex + 201) - 0.5) * jitter * 2.5
      const by = py + jitter * (0.6 + hash01(seed, branchIndex + 202))
      drawLightningBranch(ctx, px, py, bx, by, depth - 1, jitter * 0.65, seed, branchIndex + 500 + s)
    }
  }
  ctx.stroke()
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
  const strike = cycle < interval * 0.22
  const flashPeak = strike ? Math.exp(-cycle * 18) : 0
  const flash = el.flashIntensity * flashPeak

  if (flash > 0.01) {
    ctx.save()
    ctx.fillStyle = `rgba(220,230,255,${flash * 0.55 * el.intensity})`
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }

  if (!strike || cycle > interval * 0.15) return

  const strikeSeed = `${seed}:${Math.floor(t / interval)}`
  const startX = w * (0.25 + hash01(strikeSeed, 1) * 0.5)
  ctx.save()
  ctx.strokeStyle = withAlpha('#f8fafc', 0.85 * el.intensity)
  ctx.lineWidth = Math.max(1.5, w * 0.003 * el.scale)
  ctx.shadowColor = '#e0f2fe'
  ctx.shadowBlur = (8 + 28 * el.softness) * el.scale
  drawLightningBranch(ctx, startX, 0, startX + windDrift(el.windAngleDeg, h, h) * 0.15, h * 0.88, 3, w * 0.04 * (0.6 + el.variation), strikeSeed, 0)
  ctx.shadowBlur = 0
  ctx.restore()
}

function paintFog(
  ctx: CanvasRenderingContext2D,
  el: StoryflowEffectElement,
  w: number,
  h: number,
  t: number,
  seed: string,
): void {
  const bands = 5
  const { r, g, b } = hexToRgb(el.color)
  ctx.save()
  for (let b = 0; b < bands; b += 1) {
    const hy = hash01(seed, b + 30)
    const drift = (t * 0.05 * (0.4 + hy) + b * 0.17) % 1.2
    const bandH = h * (0.18 + hy * 0.12) * el.scale
    const y = h * (0.25 + hy * 0.45) + Math.sin(t * 0.3 + b) * h * 0.02
    const x = (drift - 0.15) * w + windDrift(el.windAngleDeg, y, h)
    const grad = ctx.createLinearGradient(x, y - bandH, x + w, y + bandH)
    const alpha = el.intensity * (0.05 + hy * 0.14) * (0.7 + el.softness * 0.5)
    grad.addColorStop(0, `rgba(${r},${g},${b},0)`)
    grad.addColorStop(0.35, `rgba(${r},${g},${b},${alpha})`)
    grad.addColorStop(0.65, `rgba(${r},${g},${b},${alpha * 0.85})`)
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
    ctx.fillStyle = grad
    ctx.fillRect(x - w * 0.1, y - bandH, w * 1.25, bandH * 2)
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
  const count = Math.round(90 * el.intensity * el.scale)
  ctx.save()
  for (let i = 0; i < count; i += 1) {
    const hx = hash01(seed, i)
    const life = (t * (0.35 + hx * 0.45) + hx * 3) % 2.4
    const rise = life / 2.4
    const x = w * hx + windDrift(el.windAngleDeg, rise * h, h) + Math.sin(t * 2 + i) * w * 0.015 * el.variation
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
  const motes = Math.round(70 * el.intensity * el.scale)
  ctx.save()
  for (let i = 0; i < motes; i += 1) {
    const hx = hash01(seed, i)
    const hy = hash01(seed, i + 13)
    const depth = 0.3 + hash01(seed, i + 29) * 0.7
    const driftT = t * (0.08 + depth * 0.12) + hx * 4
    const x = (hx * w + Math.sin(driftT) * w * 0.04 * el.variation + windDrift(el.windAngleDeg, hy * h, h)) % w
    const y = (hy * h + Math.cos(driftT * 0.7) * h * 0.03) % h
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
  const beams = 6
  const { r, g, b } = hexToRgb(el.color)
  const pulse = 0.75 + 0.25 * Math.sin(t * 0.9)
  ctx.save()
  ctx.translate(w * 0.5, h * 0.05)
  ctx.rotate(rad)
  for (let i = 0; i < beams; i += 1) {
    const spread = w * (0.35 + hash01(seed, i) * 0.4) * el.scale
    const offset = (hash01(seed, i + 50) - 0.5) * w * 0.9 + Math.sin(t * 0.25 + i) * w * 0.04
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
  const pieces = Math.round(110 * el.intensity * el.scale)
  const palette = [el.color, '#38bdf8', '#4ade80', '#fbbf24', '#f472b6', '#a78bfa']
  ctx.save()
  for (let i = 0; i < pieces; i += 1) {
    const hx = hash01(seed, i)
    const hy = hash01(seed, i + 44)
    const life = (t * (0.45 + hx * 0.55) + hy * 2) % 2.8
    const fall = life / 2.8
    const spin = t * (2 + hx * 6) + hx * 10
    const x = hx * w + windDrift(el.windAngleDeg, fall * h, h) + Math.sin(t + i) * w * 0.02 * el.variation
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
  color: string,
  intensity: number,
  previewT: number,
): void {
  const previewEl: StoryflowEffectElement = {
    kind: 'effect',
    id: `preview-${kind}`,
    effectKind: kind,
    x: 0,
    y: 0,
    width: w,
    height: h,
    rotation: 0,
    opacity: 1,
    zIndex: 0,
    startTime: 0,
    endTime: 10,
    animation: { entrance: { enabled: false }, exit: { enabled: false } },
    color,
    intensity,
    speed: 1,
    windAngleDeg: kind === 'rain' ? 12 : kind === 'sunbeams' ? -28 : 0,
    scale: 1,
    softness: 0.55,
    blendMode: kind === 'clouds' || kind === 'fog' || kind === 'confetti' ? 'normal' : 'screen',
    patternSeed: 1,
    variation: 0.35,
    flashIntensity: 0.85,
    strikeFrequency: 8,
  }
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
): void {
  const t = effectLocalTimeSec(sceneLocalTimeSec, element.startTime, element.speed)
  const seed = effectSeedFromElement(element.id, element.patternSeed)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, boxW, boxH)
  ctx.clip()
  ctx.globalCompositeOperation = canvasBlendMode(element.blendMode)
  paintEffectKind(ctx, element.effectKind, element, boxW, boxH, t, seed)
  ctx.restore()
}