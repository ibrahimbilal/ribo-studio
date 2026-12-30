import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import {
  catalogCharacterPoseLabelFallback,
  characterCatalogPickerTileLabel,
  filterCharacterCatalogPickerRows,
} from './storyflowCharacterCatalogSearch'

function row(partial: Partial<StoryflowCatalogVisualListItem> & { id: string }): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'characters',
    width: 1,
    height: 1,
    ...partial,
  }
}

describe('storyflowCharacterCatalogSearch', () => {
  it('title-cases unknown pose labels', () => {
    assert.equal(catalogCharacterPoseLabelFallback('open_peeps'), 'Open Peeps')
    assert.equal(catalogCharacterPoseLabelFallback('cheer'), 'Cheer')
  })

  it('flattens catalog rows for the picker grid', () => {
    const items = [
      row({ id: 'maya-a', characterId: 'maya', characterName: 'Maya', pose: 'smiling', group: 'lorelei' }),
      row({ id: 'maya-b', characterId: 'maya', characterName: 'Maya', pose: 'excited', group: 'lorelei' }),
      row({ id: 'solo', characterName: 'Lone', pose: 'idle', group: 'lorelei' }),
    ]
    assert.equal(filterCharacterCatalogPickerRows(items, '', (p) => p).length, 3)
    const pool = filterCharacterCatalogPickerRows(items, '', (p) => p)
    assert.equal(characterCatalogPickerTileLabel(items[0]!, pool, (p) => p), 'Maya · smiling')
    assert.equal(characterCatalogPickerTileLabel(items[2]!, pool, (p) => p), 'Lone')
  })

  it('includes free-form poses not in the legacy starter set', () => {
    const items = [
      row({ id: 'p1', characterId: 'host', characterName: 'Host', pose: 'explaining', group: 'humaaans' }),
      row({ id: 'p2', characterId: 'host', characterName: 'Host', pose: 'waving', group: 'humaaans' }),
    ]
    assert.equal(filterCharacterCatalogPickerRows(items, 'explaining', (p) => p).length, 1)
  })
})