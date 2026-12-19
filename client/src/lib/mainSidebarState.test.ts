import assert from 'node:assert/strict'
import { afterEach, before, describe, it } from 'node:test'
import {
  defaultMainSidebarOpen,
  persistMainSidebarOpen,
  resolveMainSidebarOpen,
} from './mainSidebarState'

const STORAGE_KEY = 'vf-main-sidebar'
const LEGACY_COLLAPSED_KEY = 'vf-sidebar-collapsed'

const memoryStore = new Map<string, string>()

before(() => {
  const storage = {
    getItem(key: string) {
      return memoryStore.get(key) ?? null
    },
    setItem(key: string, value: string) {
      memoryStore.set(key, value)
    },
    removeItem(key: string) {
      memoryStore.delete(key)
    },
    clear() {
      memoryStore.clear()
    },
    key() {
      return null
    },
    get length() {
      return memoryStore.size
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
})

function clearSidebarStorage(): void {
  memoryStore.clear()
}

describe('mainSidebarState', () => {
  afterEach(() => {
    clearSidebarStorage()
  })

  it('defaults to expanded on home and collapsed on apps', () => {
    assert.equal(defaultMainSidebarOpen('/'), true)
    assert.equal(defaultMainSidebarOpen('/shorts'), false)
    assert.equal(resolveMainSidebarOpen('/'), true)
    assert.equal(resolveMainSidebarOpen('/screensaver'), false)
  })

  it('persists home and app scopes independently', () => {
    persistMainSidebarOpen('/', false)
    persistMainSidebarOpen('/shorts', true)

    assert.equal(resolveMainSidebarOpen('/'), false)
    assert.equal(resolveMainSidebarOpen('/thumbnails'), true)
  })

  it('migrates legacy vf-sidebar-collapsed', () => {
    localStorage.setItem(LEGACY_COLLAPSED_KEY, '1')
    assert.equal(resolveMainSidebarOpen('/'), false)
    assert.equal(resolveMainSidebarOpen('/shorts'), false)
    assert.equal(localStorage.getItem(LEGACY_COLLAPSED_KEY), null)
    assert.ok(localStorage.getItem(STORAGE_KEY))
  })
})