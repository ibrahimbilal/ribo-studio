/** Main shell sidebar open state (localStorage). Home and app routes remember separately. */

const STORAGE_KEY = 'vf-main-sidebar'
const LEGACY_COLLAPSED_KEY = 'vf-sidebar-collapsed'

export type MainSidebarScope = 'home' | 'app'

type StoredPrefs = Partial<Record<MainSidebarScope, boolean>>

function scopeForPath(path: string): MainSidebarScope {
  return path === '/' ? 'home' : 'app'
}

export function defaultMainSidebarOpen(path: string): boolean {
  return path === '/'
}

function readPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as StoredPrefs
      if (parsed && typeof parsed === 'object') return parsed
    }
  } catch {
    // ignore
  }

  try {
    const legacy = localStorage.getItem(LEGACY_COLLAPSED_KEY)
    if (legacy === '0' || legacy === '1') {
      const open = legacy === '0'
      const migrated: StoredPrefs = { home: open, app: open }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated))
      localStorage.removeItem(LEGACY_COLLAPSED_KEY)
      return migrated
    }
  } catch {
    // ignore
  }

  return {}
}

export function resolveMainSidebarOpen(path: string): boolean {
  const scope = scopeForPath(path)
  const stored = readPrefs()[scope]
  if (typeof stored === 'boolean') return stored
  return defaultMainSidebarOpen(path)
}

export function persistMainSidebarOpen(path: string, open: boolean): void {
  const scope = scopeForPath(path)
  const prefs = readPrefs()
  prefs[scope] = open
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // ignore
  }
}