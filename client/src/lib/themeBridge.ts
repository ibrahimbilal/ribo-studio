/**
 * Map Ribo chrome tokens to shadcn semantic CSS variables (UI only).
 */

import type { AccentPalette } from '@shared/appearanceTokens'
import type { ResolvedTheme } from './appearance'

/** Keep shadcn `primary` identical to Ribo accent `--color-brand` (hex, not OKLCH). */
export function syncShadcnThemeTokens(_theme: ResolvedTheme, accent: AccentPalette): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement

  root.style.setProperty('--primary', accent.brand)
  root.style.setProperty('--primary-foreground', accent.on)
  root.style.setProperty('--ring', accent.brand)
  root.style.setProperty('--sidebar-primary', accent.brand)
  root.style.setProperty('--sidebar-primary-foreground', accent.on)
  root.style.setProperty('--sidebar-ring', accent.brand)
}