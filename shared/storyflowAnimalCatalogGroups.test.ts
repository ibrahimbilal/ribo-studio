import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  animalCatalogGroupLabel,
  animalCatalogGroupLabelFallback,
  animalCatalogItemInPicker,
  buildAnimalCatalogStyleTabs,
  filterAnimalCatalogItemsByStyleGroup,
  filterAnimalCatalogPickerItems,
} from './storyflowAnimalCatalogGroups'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'

function row(partial: Partial<StoryflowCatalogVisualListItem> & { id: string }): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'animals',
    width: 1,
    height: 1,
    ...partial,
  }
}

describe('storyflowAnimalCatalogGroups', () => {
  it('excludes legacy rows without group from the picker', () => {
    assert.equal(animalCatalogItemInPicker({}), false)
    assert.equal(animalCatalogItemInPicker({ group: '  ' }), false)
    assert.equal(animalCatalogItemInPicker({ group: 'farm' }), true)
    assert.equal(filterAnimalCatalogPickerItems([row({ id: 'a' }), row({ id: 'b', group: 'pets' })]).length, 1)
  })

  it('labels known and unknown groups', () => {
    assert.equal(animalCatalogGroupLabelFallback('farm'), 'Farm')
    assert.equal(animalCatalogGroupLabelFallback('small'), 'Insects & Small Animals')
    assert.equal(animalCatalogGroupLabelFallback('sea'), 'Sea & Water')
    assert.equal(
      animalCatalogGroupLabel('sea', {
        serverGroups: [{ id: 'sea', name: 'Ocean Life', count: 1 }],
      }),
      'Ocean Life',
    )
  })

  it('orders tabs from server groups then fallback', () => {
    const items = [
      row({ id: 'z', group: 'custom', animalId: 'x' }),
      row({ id: 'f', group: 'farm', animalId: 'cow' }),
      row({ id: 'p', group: 'pets', animalId: 'dog' }),
      row({ id: 'legacy' }),
    ]
    const tabs = buildAnimalCatalogStyleTabs(items, [
      { id: 'pets', name: 'Pets', count: 1 },
      { id: 'farm', name: 'Farm', count: 1 },
    ])
    assert.deepEqual(
      tabs.map((tab) => tab.id),
      ['pets', 'farm', 'custom'],
    )
  })

  it('filters picker items by style group', () => {
    const items = [
      row({ id: 'a', group: 'birds' }),
      row({ id: 'b' }),
      row({ id: 'c', group: 'birds' }),
    ]
    assert.equal(filterAnimalCatalogItemsByStyleGroup(items, 'birds').length, 2)
  })
})