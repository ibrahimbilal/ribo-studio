import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  normalizeSoundEffectCategory,
  normalizeSoundEffectTags,
  soundEffectLibraryMatchesQuery,
} from './soundEffectLibrary'

describe('sound effect library', () => {
  it('normalizes category and tags', () => {
    assert.equal(normalizeSoundEffectCategory('Rain'), 'Rain')
    assert.equal(normalizeSoundEffectCategory('unknown'), 'Other')
    assert.deepEqual(normalizeSoundEffectTags([' Cozy ', 'COZY', 1, 'night']), ['cozy', 'night'])
  })

  it('matches search queries', () => {
    const entry = {
      name: 'Rain on Window',
      originalFilename: 'rain.mp3',
      category: 'Rain' as const,
      tags: ['cozy'],
    }
    assert.equal(soundEffectLibraryMatchesQuery(entry, 'window'), true)
    assert.equal(soundEffectLibraryMatchesQuery(entry, 'cozy'), true)
    assert.equal(soundEffectLibraryMatchesQuery(entry, 'thunder'), false)
  })
})