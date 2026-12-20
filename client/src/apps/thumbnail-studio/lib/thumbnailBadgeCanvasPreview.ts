import { anchorFactors } from '@shared/thumbnailLayout'
import { badgeAnchorPoint, clampBadgeScale, type ThumbnailBadge } from '@shared/thumbnailProject'
import { BADGE_WIDTH_RATIO, badgeLayoutMetrics } from './badgeAssets'
import type { RasterBadge } from './rasterizeBadge'

export function badgePreviewNormBox(
  badge: ThumbnailBadge,
  exportWidth: number,
  exportHeight: number,
  framePixelWidth: number,
  framePixelHeight: number,
): { nx: number; ny: number; nw: number; nh: number } | null {
  if (!badge.enabled || !badge.text.trim()) return null
  const layout = badgeLayoutMetrics(badge.appearance.styleId)
  const reference = Math.max(48, framePixelWidth * BADGE_WIDTH_RATIO)
  const safe = clampBadgeScale(badge.appearance.scale)
  const contentWidth = reference * safe
  const contentHeight = contentWidth * (layout.contentH / layout.contentW)
  const assetScale = contentWidth / layout.contentW
  const assetW = layout.assetW * assetScale
  const assetH = layout.assetH * assetScale
  const padX = layout.padX * assetScale
  const padY = layout.padY * assetScale
  const point = badgeAnchorPoint(badge, exportWidth, exportHeight)
  const anchor = badge.anchor === 'free' || badge.deliberate ? 'free' : badge.anchor
  const { ax, ay } = anchorFactors(anchor)
  return {
    nx: point.x - (contentWidth * ax + padX) / framePixelWidth,
    ny: point.y - (contentHeight * ay + padY) / framePixelHeight,
    nw: assetW / framePixelWidth,
    nh: assetH / framePixelHeight,
  }
}

/** Preview overlay paint — same normalized corners + mapPoint pattern as subscribe animation. */
export function drawThumbnailBadgesOnPreviewOverlay(input: {
  ctx: CanvasRenderingContext2D
  element: HTMLCanvasElement
  exportWidth: number
  exportHeight: number
  badges: ThumbnailBadge[]
  mapPoint: (nx: number, ny: number) => { x: number; y: number }
  rasterFor: (badge: ThumbnailBadge, framePixelWidth: number) => RasterBadge | null | undefined
}): void {
  const pw = input.element.width
  const ph = input.element.height
  for (const badge of input.badges) {
    const box = badgePreviewNormBox(badge, input.exportWidth, input.exportHeight, pw, ph)
    if (!box) continue
    const raster = input.rasterFor(badge, pw)
    if (!raster) continue
    const tl = input.mapPoint(box.nx, box.ny)
    const br = input.mapPoint(box.nx + box.nw, box.ny + box.nh)
    const dw = br.x - tl.x
    const dh = br.y - tl.y
    if (Math.abs(dw) < 2 || Math.abs(dh) < 2) continue
    input.ctx.save()
    input.ctx.drawImage(raster.canvas, 0, 0, raster.canvas.width, raster.canvas.height, tl.x, tl.y, dw, dh)
    input.ctx.restore()
  }
}