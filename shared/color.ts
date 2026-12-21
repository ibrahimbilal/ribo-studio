/** Normalize user hex input to `#rrggbb`, or null if not parseable. */
export function normalizeHexColor(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
    return withHash.toLowerCase()
  }
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const [, r, g, b] = withHash
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase()
  }
  return null
}

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && normalizeHexColor(value) !== null
}