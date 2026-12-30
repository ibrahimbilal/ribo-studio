/** Resolve a Vue template ref that may be a DOM node or a component instance with `$el`. */
export function resolveStoryflowCatalogStyleTabListEl(refValue: unknown): HTMLElement | null {
  if (refValue == null) return null
  if (isHTMLElement(refValue)) return refValue
  if (typeof refValue === 'object' && refValue !== null && '$el' in refValue) {
    const el = (refValue as { $el?: unknown }).$el
    if (isHTMLElement(el)) return el
  }
  return null
}

function isHTMLElement(value: unknown): value is HTMLElement {
  if (value == null || typeof value !== 'object') return false
  if (typeof HTMLElement !== 'undefined' && value instanceof HTMLElement) return true
  return (
    'nodeType' in value &&
    (value as { nodeType: number }).nodeType === 1 &&
    typeof (value as { querySelector?: unknown }).querySelector === 'function'
  )
}

/** Scroll the active style-group tab trigger into view inside the tab list scroll root. */
export function scrollActiveCatalogStyleTabIntoView(scrollRoot: HTMLElement | null): void {
  if (!scrollRoot) return
  const active = scrollRoot.querySelector<HTMLElement>('[data-state="active"]')
  active?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
}