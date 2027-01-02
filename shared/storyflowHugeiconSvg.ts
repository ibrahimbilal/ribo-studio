export type StoryflowHugeiconElement = readonly [
  string,
  Readonly<Record<string, string | number>>,
]
export type StoryflowHugeiconIcon = readonly StoryflowHugeiconElement[]

function camelToKebab(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

function elementAttrs(attrs: Record<string, string | number>, strokeWidth: number): string {
  const parts: string[] = []
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'key') continue
    parts.push(`${camelToKebab(key)}="${String(value)}"`)
  }
  parts.push('stroke="currentColor"')
  parts.push(`stroke-width="${strokeWidth}"`)
  return parts.join(' ')
}

/** Stroke SVG markup for canvas tinting, path extraction, and raster fallback. */
export function serializeStoryflowHugeiconSvg(
  icon: StoryflowHugeiconIcon,
  options?: { strokeWidth?: number },
): string {
  const strokeWidth = options?.strokeWidth ?? 2
  const inner = icon
    .map(([tag, attrs]) => `<${tag} ${elementAttrs(attrs, strokeWidth)} />`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}">${inner}</svg>`
}