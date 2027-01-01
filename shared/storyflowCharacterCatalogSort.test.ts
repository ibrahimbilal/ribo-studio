import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  compareCharacterCatalogListRows,
  compareStoryflowCatalogNaturalStrings,
  sortCharacterCatalogListItems,
  storyflowPeoplePoseDisplayLabel,
} from './storyflowCharacterCatalogSort'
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

describe('storyflowCharacterCatalogSort', () => {
  it('compareStoryflowCatalogNaturalStrings orders numeric suffixes', () => {
    assert.ok(compareStoryflowCatalogNaturalStrings('Sitting 2', 'Sitting 10') < 0)
    assert.ok(compareStoryflowCatalogNaturalStrings('Standing 9', 'Standing 10') < 0)
  })

  it('sortCharacterCatalogListItems orders People rows by natural display name within group', () => {
    const items = [
      row({ id: 'b', group: 'open-peeps', characterName: 'Sitting 10', pose: 'sitting' }),
      row({ id: 'a', group: 'open-peeps', characterName: 'Sitting 2', pose: 'sitting' }),
      row({ id: 'c', group: 'open-peeps-characters', characterName: 'Maya', pose: 'standing' }),
    ]
    const sorted = sortCharacterCatalogListItems(items).map((r) => r.characterName)
    assert.deepEqual(sorted, ['Maya', 'Sitting 2', 'Sitting 10'])
  })

  it('compareCharacterCatalogListRows ranks Characters group before People', () => {
    assert.ok(
      compareCharacterCatalogListRows(
        row({ id: 'p', group: 'open-peeps', characterName: 'A' }),
        row({ id: 'c', group: 'open-peeps-characters', characterName: 'Z' }),
      ) > 0,
    )
  })

  it('storyflowPeoplePoseDisplayLabel title-cases known poses', () => {
    assert.equal(storyflowPeoplePoseDisplayLabel('arms-crossed'), 'Arms crossed')
    assert.equal(storyflowPeoplePoseDisplayLabel('dancing'), 'Dancing')
  })
})