import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import {
  animalCatalogPickerTileLabel,
  catalogAnimalPoseLabelFallback,
  filterAnimalCatalogPickerRows,
} from './storyflowAnimalCatalogSearch'

function row(partial: Partial<StoryflowCatalogVisualListItem> & { id: string }): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'objects',
    width: 1,
    height: 1,
    ...partial,
  }
}

describe('storyflowAnimalCatalogSearch', () => {
  it('title-cases unknown pose labels', () => {
    assert.equal(catalogAnimalPoseLabelFallback('head_portrait'), 'Head Portrait')
    assert.equal(catalogAnimalPoseLabelFallback('skydiving'), 'Skydiving')
  })

  it('keeps every catalog pose as its own flat tile', () => {
    const items = [
      row({ id: 'cow-walk', animalId: 'cow', animalName: 'Cow', pose: 'walking', group: 'farm' }),
      row({ id: 'cow-rest', animalId: 'cow', animalName: 'Cow', pose: 'resting', group: 'farm' }),
      row({ id: 'cow-fly', animalId: 'cow', animalName: 'Cow', pose: 'flying', group: 'farm' }),
    ]
    assert.equal(filterAnimalCatalogPickerRows(items, '', (p) => p).length, 3)
  })

  it('matches search on animal name and group name', () => {
    const items = [
      row({
        id: 'dog-1',
        animalId: 'dog',
        animalName: 'Retriever',
        group: 'pets',
        groupName: 'Pets',
        pose: 'resting',
      }),
      row({
        id: 'fox-1',
        animalId: 'fox',
        animalName: 'Fox',
        group: 'wild',
        groupName: 'Wild',
        pose: 'walking',
      }),
    ]
    assert.equal(filterAnimalCatalogPickerRows(items, 'pets', (p) => p).length, 1)
    const pool = filterAnimalCatalogPickerRows(items, 'retriever', (p) => p)
    assert.equal(pool.length, 1)
    assert.equal(animalCatalogPickerTileLabel(pool[0]!, pool, (p) => p), 'Retriever')
  })
})