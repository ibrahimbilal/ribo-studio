/**
 * Largest axis-aligned rectangle with export aspect ratio that fits in a box.
 * Uses unrounded dimensions for scale; rounds width/height for layout pixels.
 */
export function fitStoryflowPreviewFrame(
  boxWidth: number,
  boxHeight: number,
  exportWidth: number,
  exportHeight: number,
  minBox = 8,
): { width: number; height: number; scale: number } | null {
  if (boxWidth < minBox || boxHeight < minBox) return null
  const aspect = exportWidth / Math.max(1, exportHeight)
  let frameW = boxWidth
  let frameH = frameW / aspect
  if (frameH > boxHeight) {
    frameH = boxHeight
    frameW = frameH * aspect
  }
  return {
    width: Math.max(1, Math.round(frameW)),
    height: Math.max(1, Math.round(frameH)),
    scale: frameW / exportWidth,
  }
}

/** Content-box size of an element (padding excluded), matching ResizeObserver contentRect. */
export function elementContentBoxSize(el: HTMLElement): { width: number; height: number } {
  const style = getComputedStyle(el)
  const pl = Number.parseFloat(style.paddingLeft) || 0
  const pr = Number.parseFloat(style.paddingRight) || 0
  const pt = Number.parseFloat(style.paddingTop) || 0
  const pb = Number.parseFloat(style.paddingBottom) || 0
  return {
    width: Math.max(0, el.clientWidth - pl - pr),
    height: Math.max(0, el.clientHeight - pt - pb),
  }
}