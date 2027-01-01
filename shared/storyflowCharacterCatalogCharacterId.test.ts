import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import { groupCharacterCatalogItemsByCharacterId } from './storyflowCharacterCatalogCharacterId'

function row(partial: Partial<StoryflowCatalogVisualListItem> & { id: string }): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'characters',
    width: 1,
    height: 1,
    ...partial,
  }
}

describe('storyflowCharacterCatalogCharacterId', () => {
  it('groups visible items by characterId and treats missing ids as singletons', () => {
    const items = [
      row({
        id: 'host-neutral',
        group: 'open-peeps',
        characterId: 'host',
        characterName: 'Host',
        pose: 'neutral',
      }),
      row({
        id: 'host-pointing',
        group: 'open-peeps',
        characterId: 'host',
        characterName: 'Host',
        pose: 'pointing',
      }),
      row({ id: 'solo', group: 'open-peeps', characterName: 'Solo', pose: 'standing' }),
      row({ id: 'legacy', group: 'humaaans', characterId: 'alex', legacy: true }),
    ]
    const groups = groupCharacterCatalogItemsByCharacterId(items)
    assert.equal(groups.length, 2)
    assert.equal(groups[0]!.characterId, 'host')
    assert.equal(groups[0]!.characterName, 'Host')
    assert.equal(groups[0]!.items.length, 2)
    assert.equal(groups[1]!.characterId, 'solo')
    assert.equal(groups[1]!.items.length, 1)
  })
})