import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from '../../../../../shared/storyflowCatalog'
import {
  shouldSkipCatalogVisualFetch,
  storyflowAnimalCatalogListsId,
  storyflowCharacterCatalogListsId,
} from './storyflowCatalogVisualFetchGuard'

function row(
  partial: Partial<StoryflowCatalogVisualListItem> & { id: string },
): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'characters',
    width: 100,
    height: 100,
    ...partial,
  }
}

describe('storyflowCatalogVisual fetch guards', () => {
  it('detects character and animal ids in a loaded catalog list', () => {
    const items = [
      row({ id: 'pose-a', characterId: 'hero', characterName: 'Hero', group: 'pack' }),
      row({ id: 'cow-walk', animalId: 'cow', animalName: 'Cow', category: 'animals', group: 'farm' }),
    ]
    assert.equal(storyflowCharacterCatalogListsId(items, 'pose-a'), true)
    assert.equal(storyflowCharacterCatalogListsId(items, 'hero'), true)
    assert.equal(storyflowCharacterCatalogListsId(items, 'removed-starter'), false)
    assert.equal(storyflowAnimalCatalogListsId(items, 'cow-walk'), true)
    assert.equal(storyflowAnimalCatalogListsId(items, 'cow'), true)
    assert.equal(storyflowAnimalCatalogListsId(items, 'removed-dog'), false)
    assert.equal(shouldSkipCatalogVisualFetch('character', items, 'removed-starter'), true)
    assert.equal(shouldSkipCatalogVisualFetch('character', items, 'hero'), false)
    assert.equal(shouldSkipCatalogVisualFetch('animal', items, 'removed-dog'), true)
    assert.equal(shouldSkipCatalogVisualFetch('animal', items, 'cow'), false)
  })

  it('skips deleted starter ids present in old projects but not in catalog JSON', () => {
    const items = [
      row({
        id: 'aisha-standing',
        characterId: 'aisha',
        pose: 'standing',
        group: 'open-peeps-characters',
      }),
    ]
    assert.equal(shouldSkipCatalogVisualFetch('character', items, 'host'), true)
    assert.equal(shouldSkipCatalogVisualFetch('character', items, 'lorelei-neural-neutral'), true)
  })
})