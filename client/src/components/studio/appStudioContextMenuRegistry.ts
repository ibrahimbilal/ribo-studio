export type AppStudioContextMenuRegistration = {
  id: symbol
  getRootEl: () => HTMLElement | null
  close: () => void
}

const open = new Set<AppStudioContextMenuRegistration>()
let listening = false
let suppressDismissUntil = 0

function isInsideMenu(menuEl: HTMLElement, event: Event): boolean {
  return event.composedPath().includes(menuEl)
}

function onDocumentPointerDown(event: Event) {
  if (performance.now() < suppressDismissUntil) return
  for (const menu of [...open]) {
    const el = menu.getRootEl()
    if (el && isInsideMenu(el, event)) continue
    menu.close()
  }
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  for (const menu of [...open]) {
    menu.close()
  }
}

function syncDocumentListeners() {
  if (open.size > 0 && !listening) {
    window.addEventListener('pointerdown', onDocumentPointerDown, true)
    window.addEventListener('keydown', onDocumentKeydown, true)
    listening = true
    return
  }
  if (open.size === 0 && listening) {
    window.removeEventListener('pointerdown', onDocumentPointerDown, true)
    window.removeEventListener('keydown', onDocumentKeydown, true)
    listening = false
  }
}

export function registerAppStudioContextMenu(menu: AppStudioContextMenuRegistration): void {
  open.add(menu)
  suppressDismissUntil = performance.now() + 250
  syncDocumentListeners()
}

export function unregisterAppStudioContextMenu(menu: AppStudioContextMenuRegistration): void {
  open.delete(menu)
  syncDocumentListeners()
}