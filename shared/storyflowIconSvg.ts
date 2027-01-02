export type StoryflowIconViewBox = [minX: number, minY: number, width: number, height: number]

const VIEWBOX_FALLBACK: StoryflowIconViewBox = [0, 0, 24, 24]

function readAttr(attrs: string, name: string): string | null {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i')
  const match = attrs.match(re)
  return match ? (match[1] ?? match[2] ?? null) : null
}

function parseNumber(value: string | null, fallback: number): number {
  if (value == null || value.trim() === '') return fallback
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** Parse `viewBox` from a standalone SVG document string. */
export function parseStoryflowIconViewBox(svgMarkup: string): StoryflowIconViewBox {
  const openTag = svgMarkup.match(/<svg\b([^>]*)>/i)?.[1] ?? ''
  const raw = readAttr(openTag, 'viewBox')
  if (!raw) return [...VIEWBOX_FALLBACK]
  const parts = raw
    .trim()
    .split(/[\s,]+/)
    .map((part) => Number.parseFloat(part))
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return [...VIEWBOX_FALLBACK]
  return [parts[0]!, parts[1]!, parts[2]!, parts[3]!]
}

function replaceRootSvgAttributes(
  svgMarkup: string,
  patch: Record<string, string>,
): string {
  return svgMarkup.replace(/<svg\b([^>]*)>/i, (full, attrs: string) => {
    let next = attrs
    for (const [key, value] of Object.entries(patch)) {
      const re = new RegExp(`\\b${key}\\s*=\\s*(?:"[^"]*"|'[^']*')`, 'i')
      const assignment = `${key}="${value}"`
      next = re.test(next) ? next.replace(re, assignment) : `${next} ${assignment}`
    }
    return `<svg${next}>`
  })
}

/** Apply editor color / stroke width while preserving custom SVG structure. */
export function tintStoryflowIconSvg(
  svgMarkup: string,
  options: { color: string; strokeWidth: number },
): string {
  const color = options.color.trim() || '#ffffff'
  const strokeWidth = Math.max(0.25, options.strokeWidth)
  let tinted = svgMarkup
    .replace(/\bstroke="currentColor"/gi, `stroke="${color}"`)
    .replace(/\bfill="currentColor"/gi, `fill="${color}"`)
    .replace(/\bstroke:\s*currentColor/gi, `stroke:${color}`)
    .replace(/\bfill:\s*currentColor/gi, `fill:${color}`)
  tinted = replaceRootSvgAttributes(tinted, {
    color,
    stroke: color,
    'stroke-width': String(strokeWidth),
  })
  return tinted
}

function circleToPathD(cx: number, cy: number, r: number): string {
  return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0`
}

function ellipseToPathD(cx: number, cy: number, rx: number, ry: number): string {
  return `M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${rx * 2} 0 a ${rx} ${ry} 0 1 0 ${-rx * 2} 0`
}

function rectToPathD(x: number, y: number, width: number, height: number): string {
  return `M ${x} ${y} H ${x + width} V ${y + height} H ${x} Z`
}

function pointsToPathD(points: string, close: boolean): string | null {
  const coords = points
    .trim()
    .split(/[\s,]+/)
    .map((part) => Number.parseFloat(part))
  if (coords.length < 4 || coords.some((n) => !Number.isFinite(n))) return null
  let d = `M ${coords[0]} ${coords[1]}`
  for (let index = 2; index < coords.length; index += 2) {
    d += ` L ${coords[index]} ${coords[index + 1] ?? coords[index]}`
  }
  if (close) d += ' Z'
  return d
}

function flattenSvgGroups(inner: string): string {
  return inner.replace(/<\/?g\b[^>]*>/gi, '')
}

/**
 * Convert stroke-friendly SVG primitives to `Path2D`-compatible `d` strings
 * for canvas draw-reveal and export (synchronous).
 */
export function extractStoryflowIconStrokePaths(svgMarkup: string): string[] {
  const inner = flattenSvgGroups(svgMarkup.match(/<svg[^>]*>([\s\S]*)<\/svg>/i)?.[1] ?? '')
  const paths: string[] = []

  const pathRe = /<path\b([^>]*)\/?>/gi
  for (let match = pathRe.exec(inner); match; match = pathRe.exec(inner)) {
    const d = readAttr(match[1] ?? '', 'd')
    if (d) paths.push(d)
  }

  const lineRe = /<line\b([^>]*)\/?>/gi
  for (let match = lineRe.exec(inner); match; match = lineRe.exec(inner)) {
    const attrs = match[1] ?? ''
    const x1 = parseNumber(readAttr(attrs, 'x1'), 0)
    const y1 = parseNumber(readAttr(attrs, 'y1'), 0)
    const x2 = parseNumber(readAttr(attrs, 'x2'), 0)
    const y2 = parseNumber(readAttr(attrs, 'y2'), 0)
    paths.push(`M ${x1} ${y1} L ${x2} ${y2}`)
  }

  const circleRe = /<circle\b([^>]*)\/?>/gi
  for (let match = circleRe.exec(inner); match; match = circleRe.exec(inner)) {
    const attrs = match[1] ?? ''
    const cx = parseNumber(readAttr(attrs, 'cx'), 0)
    const cy = parseNumber(readAttr(attrs, 'cy'), 0)
    const r = parseNumber(readAttr(attrs, 'r'), 0)
    if (r > 0) paths.push(circleToPathD(cx, cy, r))
  }

  const ellipseRe = /<ellipse\b([^>]*)\/?>/gi
  for (let match = ellipseRe.exec(inner); match; match = ellipseRe.exec(inner)) {
    const attrs = match[1] ?? ''
    const cx = parseNumber(readAttr(attrs, 'cx'), 0)
    const cy = parseNumber(readAttr(attrs, 'cy'), 0)
    const rx = parseNumber(readAttr(attrs, 'rx'), 0)
    const ry = parseNumber(readAttr(attrs, 'ry'), rx)
    if (rx > 0 && ry > 0) paths.push(ellipseToPathD(cx, cy, rx, ry))
  }

  const rectRe = /<rect\b([^>]*)\/?>/gi
  for (let match = rectRe.exec(inner); match; match = rectRe.exec(inner)) {
    const attrs = match[1] ?? ''
    const x = parseNumber(readAttr(attrs, 'x'), 0)
    const y = parseNumber(readAttr(attrs, 'y'), 0)
    const width = parseNumber(readAttr(attrs, 'width'), 0)
    const height = parseNumber(readAttr(attrs, 'height'), 0)
    if (width > 0 && height > 0) paths.push(rectToPathD(x, y, width, height))
  }

  const polylineRe = /<polyline\b([^>]*)\/?>/gi
  for (let match = polylineRe.exec(inner); match; match = polylineRe.exec(inner)) {
    const points = readAttr(match[1] ?? '', 'points')
    if (!points) continue
    const d = pointsToPathD(points, false)
    if (d) paths.push(d)
  }

  const polygonRe = /<polygon\b([^>]*)\/?>/gi
  for (let match = polygonRe.exec(inner); match; match = polygonRe.exec(inner)) {
    const points = readAttr(match[1] ?? '', 'points')
    if (!points) continue
    const d = pointsToPathD(points, true)
    if (d) paths.push(d)
  }

  return paths
}

export function storyflowIconNeedsRasterPaint(svgMarkup: string): boolean {
  return extractStoryflowIconStrokePaths(svgMarkup).length === 0
}

export function storyflowIconSvgToDataUrl(svgMarkup: string): string {
  const encoded = encodeURIComponent(svgMarkup)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22')
  return `data:image/svg+xml;charset=utf-8,${encoded}`
}