import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import {
  catalogCharacterPoseLabelFallback,
  characterCatalogGroupKey,
  characterPoseTiles,
  characterPosesForGroup,
  groupCharacterCatalogRows,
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

  it('groups catalog rows by characterId when present', () => {
    const items = [
      row({ id: 'maya-a', characterId: 'maya', characterName: 'Maya', pose: 'smiling' }),
      row({ id: 'maya-b', characterId: 'maya', characterName: 'Maya', pose: 'excited' }),
      row({ id: 'solo', characterName: 'Lone', pose: 'idle' }),
    ]
    assert.equal(characterCatalogGroupKey(items[0]!), 'maya')
    assert.equal(characterCatalogGroupKey(items[2]!), 'name:lone')
    const grouped = groupCharacterCatalogRows(items, [], '', (p) => p)
    assert.equal(grouped.length, 2)
    const maya = grouped.find((entry) => entry.group.rows[0]?.characterId === 'maya')
    assert.ok(maya)
    assert.deepEqual(characterPosesForGroup(maya!.group), ['smiling', 'excited'])
    assert.equal(characterPoseTiles(maya!.group).length, 2)
  })

  it('keeps one tile per row when poses are absent', () => {
    const items = [row({ id: 'h1', group: 'humaaans' }), row({ id: 'h2', group: 'humaaans' })]
    const grouped = groupCharacterCatalogRows(items, [], '', (p) => p)
    assert.equal(grouped.length, 2)
    assert.equal(characterPoseTiles(grouped[0]!.group).length, 1)
    assert.ok(grouped[0]!.tiles[0]!.row)
  })

  it('includes free-form poses not in the legacy starter set', () => {
    const group = {
      rows: [
        row({ id: 'p1', characterId: 'host', pose: 'explaining' }),
        row({ id: 'p2', characterId: 'host', pose: 'waving' }),
      ],
    }
    assert.deepEqual(characterPosesForGroup(group), ['explaining', 'waving'])
  })
})