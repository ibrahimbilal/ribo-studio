import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  storyflowCatalogItemSupportsAccentRecolor,
  storyflowObjectAccentColorForCatalogItem,
} from './storyflowCatalogAccent'

describe('storyflowCatalogAccent', () => {
  it('enables recolor only when accentAttribute is set', () => {
    assert.equal(storyflowCatalogItemSupportsAccentRecolor(null), false)
    assert.equal(storyflowCatalogItemSupportsAccentRecolor({}), false)
    assert.equal(storyflowCatalogItemSupportsAccentRecolor({ accentAttribute: '' }), false)
    assert.equal(storyflowCatalogItemSupportsAccentRecolor({ accentAttribute: 'data-accent' }), true)
  })

  it('ignores defaultAccent for animals without accent tags', () => {
    const animal = { defaultAccent: '#22c55e', animalId: 'cow' }
    assert.equal(storyflowObjectAccentColorForCatalogItem('#111111', animal), null)
  })

  it('uses element or catalog accent when recolor is supported', () => {
    const legacy = { accentAttribute: 'data-accent', defaultAccent: '#facc15' }
    assert.equal(storyflowObjectAccentColorForCatalogItem('#111111', legacy), '#111111')
    assert.equal(storyflowObjectAccentColorForCatalogItem(undefined, legacy), '#facc15')
  })
})