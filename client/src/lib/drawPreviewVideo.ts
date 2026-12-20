export type PreviewScaleMode = 'crop' | 'fit' | 'blur'

function coverSource(vw: number, vh: number, dw: number, dh: number) {
  const scale = Math.max(dw / vw, dh / vh)
  const sw = dw / scale
  const sh = dh / scale
  return { sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh }
}

function containDest(vw: number, vh: number, dx: number, dy: number, dw: number, dh: number) {
  const scale = Math.min(dw / vw, dh / vh)
  const w = vw * scale
  const h = vh * scale
  return { x: dx + (dw - w) / 2, y: dy + (dh - h) / 2, w, h }
}

/** Draw a decoded video into the ranking video band using the same crop/fit/blur modes as preview. */
export function drawPreviewVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement | null,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  mode: PreviewScaleMode,
  alpha = 1,
): void {
  if (!video || video.readyState < 2 || alpha <= 0) return
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (vw < 1 || vh < 1 || dw < 1 || dh < 1) return

  ctx.save()
  ctx.globalAlpha = Math.min(1, Math.max(0, alpha))
  ctx.beginPath()
  ctx.rect(dx, dy, dw, dh)
  ctx.clip()

  if (mode === 'crop') {
    const src = coverSource(vw, vh, dw, dh)
    ctx.drawImage(video, src.sx, src.sy, src.sw, src.sh, dx, dy, dw, dh)
  } else {
    const dest = containDest(vw, vh, dx, dy, dw, dh)
    ctx.drawImage(video, dest.x, dest.y, dest.w, dest.h)
  }

  ctx.restore()
}

export function drawPreviewVideoBlur(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement | null,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  if (!video || video.readyState < 2) return
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (vw < 1 || vh < 1) return
  const src = coverSource(vw, vh, dw, dh)
  ctx.save()
  ctx.beginPath()
  ctx.rect(dx, dy, dw, dh)
  ctx.clip()
  ctx.filter = 'blur(40px)'
  const padX = dw * 0.05
  const padY = dh * 0.05
  ctx.drawImage(video, src.sx, src.sy, src.sw, src.sh, dx - padX, dy - padY, dw + padX * 2, dh + padY * 2)
  ctx.restore()
}
