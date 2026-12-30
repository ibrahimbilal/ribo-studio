import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  resolveStoryflowCatalogStyleTabListEl,
  scrollActiveCatalogStyleTabIntoView,
} from './storyflowCatalogStyleTabScroll'

describe('storyflowCatalogStyleTabScroll', () => {
  it('resolveStoryflowCatalogStyleTabListEl returns null for missing refs', () => {
    assert.equal(resolveStoryflowCatalogStyleTabListEl(null), null)
    assert.equal(resolveStoryflowCatalogStyleTabListEl(undefined), null)
    assert.equal(resolveStoryflowCatalogStyleTabListEl({}), null)
  })

  it('resolveStoryflowCatalogStyleTabListEl accepts a plain scroll root element', () => {
    const el = {
      nodeType: 1,
      querySelector: () => null,
    }
    assert.equal(resolveStoryflowCatalogStyleTabListEl(el), el)
  })

  it('resolveStoryflowCatalogStyleTabListEl unwraps a component instance $el', () => {
    const el = {
      nodeType: 1,
      querySelector: () => null,
    }
    const component = { $el: el }
    assert.equal(resolveStoryflowCatalogStyleTabListEl(component), el)
  })

  it('scrollActiveCatalogStyleTabIntoView calls scrollIntoView on the active tab', () => {
    let scrolled: HTMLElement | null = null
    const active = {
      scrollIntoView: () => {
        scrolled = active as unknown as HTMLElement
      },
    }
    const root = {
      nodeType: 1,
      querySelector: (selector: string) => (selector === '[data-state="active"]' ? active : null),
    }
    scrollActiveCatalogStyleTabIntoView(root as unknown as HTMLElement)
    assert.ok(scrolled)
  })
})