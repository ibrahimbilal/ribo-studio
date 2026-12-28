import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  STORYFLOW_CHARACTER_CATALOG_STARTER_GROUP,
  characterCatalogGroupLabel,
  compareCharacterCatalogStyleGroups,
  filterCharacterCatalogItemsByStyleGroup,
  orderedCharacterCatalogStyleGroups,
  resolveCharacterCatalogItemGroup,
} from './storyflowCharacterCatalogGroups'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'

function row(partial: Partial<StoryflowCatalogVisualListItem> & { id: string }): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'characters',
    width: 1,
    height: 1,
    ...partial,
  }
}

describe('storyflowCharacterCatalogGroups', () => {
  it('defaults missing group to starter', () => {
    assert.equal(resolveCharacterCatalogItemGroup({}), STORYFLOW_CHARACTER_CATALOG_STARTER_GROUP)
    assert.equal(resolveCharacterCatalogItemGroup({ group: '  ' }), STORYFLOW_CHARACTER_CATALOG_STARTER_GROUP)
    assert.equal(resolveCharacterCatalogItemGroup({ group: 'humaaans' }), 'humaaans')
  })

  it('labels known and unknown groups', () => {
    assert.equal(characterCatalogGroupLabel('starter'), 'Alex & Maya')
    assert.equal(characterCatalogGroupLabel('open-peeps'), 'Open Peeps')
    assert.equal(characterCatalogGroupLabel('kenney-toon'), 'Kenney Toon')
    assert.equal(characterCatalogGroupLabel('custom-pack'), 'Custom Pack')
  })

  it('orders known groups then unknown alphabetically', () => {
    const items = [
      row({ id: 'z', group: 'zebra-pack' }),
      row({ id: 'n', group: 'notionists' }),
      row({ id: 's' }),
      row({ id: 'h', group: 'humaaans' }),
      row({ id: 'k', group: 'kenney-toon' }),
      row({ id: 'a', group: 'alpha-pack' }),
      row({ id: 'l', group: 'lorelei' }),
    ]
    assert.deepEqual(orderedCharacterCatalogStyleGroups(items), [
      STORYFLOW_CHARACTER_CATALOG_STARTER_GROUP,
      'humaaans',
      'lorelei',
      'notionists',
      'kenney-toon',
      'alpha-pack',
      'zebra-pack',
    ])
  })

  it('compareCharacterCatalogStyleGroups ranks known before unknown', () => {
    assert.ok(compareCharacterCatalogStyleGroups('starter', 'humaaans') < 0)
    assert.ok(compareCharacterCatalogStyleGroups('notionists', 'kenney-toon') < 0)
    assert.ok(compareCharacterCatalogStyleGroups('humaaans', 'mystery') < 0)
    assert.ok(compareCharacterCatalogStyleGroups('aaa', 'bbb') < 0)
  })

  it('filters items by resolved style group', () => {
    const items = [
      row({ id: 'a', group: 'open-doodles' }),
      row({ id: 'b' }),
      row({ id: 'c', group: 'open-doodles' }),
    ]
    assert.equal(filterCharacterCatalogItemsByStyleGroup(items, 'open-doodles').length, 2)
    assert.equal(filterCharacterCatalogItemsByStyleGroup(items, STORYFLOW_CHARACTER_CATALOG_STARTER_GROUP).length, 1)
  })
})