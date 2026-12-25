import type { StoryflowEffectElement } from '@shared/storyflowElements'
import {
  effectLocalTimeSec,
  storyflowEffectPaintKind,
  type StoryflowEffectAddKind,
} from './storyflowEffectKinds'

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function hash01(seed: string, index: number): number {
  let h = 2166136261
  const text = `${seed}:${index}`
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967296
}

function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(clamp01(alpha) * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hex}${a}`
}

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

function paintHighlight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  intensity: number,
  t: number,
): void {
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
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = 'rgba(255,255,200,0.25)'
  ctx.fillRect(x, pad, bandW, h - pad * 2)
  ctx.restore()
}

function paintGlow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  intensity: number,
  t: number,
): void {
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
  ctx.shadowBlur = 0
  ctx.fillStyle = withAlpha(color, 0.08 * intensity)
  ctx.fill()
  ctx.restore()
}

function paintUnderline(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  intensity: number,
  t: number,
): void {
  const progress = clamp01((t % 2.2) / 1.6)
  const y = h * 0.78
  const left = w * 0.1
  const right = w * 0.9
  const endX = left + (right - left) * progress
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(2, h * 0.06 * clamp01(intensity))
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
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
  if (endX > left + 1) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(endX, y + Math.sin(progress * Math.PI * 4) * h * 0.02, ctx.lineWidth * 0.55, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function paintParticles(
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

function paintEffectKind(
  ctx: CanvasRenderingContext2D,
  kind: StoryflowEffectAddKind,
  w: number,
  h: number,
  color: string,
  intensity: number,
  t: number,
  seed: string,
): void {
  switch (kind) {
    case 'spotlight':
      paintSpotlight(ctx, w, h, color, intensity, t)
      break
    case 'highlight':
      paintHighlight(ctx, w, h, color, intensity, t)
      break
    case 'glow':
      paintGlow(ctx, w, h, color, intensity, t)
      break
    case 'underline':
      paintUnderline(ctx, w, h, color, intensity, t)
      break
    case 'particles':
      paintParticles(ctx, w, h, color, intensity, t, seed)
      break
    default:
      paintSpotlight(ctx, w, h, color, intensity, t)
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
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#1f2937'
  ctx.fillRect(0, 0, w, h)
  paintEffectKind(ctx, kind, w, h, color, intensity, previewT, kind)
}

export function paintStoryflowEffect(
  ctx: CanvasRenderingContext2D,
  element: StoryflowEffectElement,
  boxW: number,
  boxH: number,
  sceneLocalTimeSec: number,
): void {
  const kind = storyflowEffectPaintKind(element.effectKind)
  const t = effectLocalTimeSec(sceneLocalTimeSec, element.startTime, element.speed)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, boxW, boxH)
  ctx.clip()
  paintEffectKind(ctx, kind, boxW, boxH, element.color, element.intensity, t, element.id)
  ctx.restore()
}