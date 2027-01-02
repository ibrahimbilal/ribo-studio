import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  compareCharacterCatalogListRows,
  compareStoryflowCatalogNaturalStrings,
  expectedOpenPeepsPeopleCharacterNames,
  sortCharacterCatalogListItems,
  storyflowPeoplePoseDisplayLabel,
} from './storyflowCharacterCatalogSort'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import { STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID } from './storyflowCharacterCatalogGroups'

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

  it('sortCharacterCatalogListItems orders People rows by pose tab order then natural display name', () => {
    const items = [
      row({ id: 'b', group: STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID, characterName: 'Sitting 10', pose: 'sitting' }),
      row({ id: 'a', group: STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID, characterName: 'Sitting 2', pose: 'sitting' }),
      row({
        id: 'c',
        group: STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID,
        characterName: 'Standing 10',
        pose: 'standing',
      }),
      row({ id: 'd', group: 'open-peeps-characters', characterName: 'Maya', pose: 'standing' }),
    ]
    const sorted = sortCharacterCatalogListItems(items).map((r) => r.characterName)
    assert.deepEqual(sorted, ['Maya', 'Standing 10', 'Sitting 2', 'Sitting 10'])
  })

  it('sortCharacterCatalogListItems yields exact Open Peeps People pose order for synthetic catalog rows', () => {
    const expected = expectedOpenPeepsPeopleCharacterNames()
    const poseSlices: Array<[string, string, number]> = [
      ['standing', 'Standing', 17],
      ['walking', 'Walking', 3],
      ['sitting', 'Sitting', 13],
      ['pointing', 'Pointing', 2],
      ['arms-crossed', 'Arms crossed', 2],
      ['dancing', 'Dancing', 3],
    ]
    const items: StoryflowCatalogVisualListItem[] = []
    let seq = 0
    for (const [pose, label, count] of poseSlices) {
      for (let n = 1; n <= count; n += 1) {
        seq += 1
        const characterName = `${label} ${n}`
        const id = `open-peeps-${pose}-shuffle-${seq}`
        items.push(
          row({
            id,
            group: STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID,
            characterId: id,
            characterName,
            pose,
          }),
        )
      }
    }
    assert.equal(items.length, expected.length)
    const shuffled = [...items].sort(() => (Math.sin(items.length) > 0 ? 1 : -1))
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = (i * 17 + 3) % (i + 1)
      ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
    }
    const sorted = sortCharacterCatalogListItems(shuffled)
      .filter((r) => r.group === STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID)
      .map((r) => r.characterName)
    assert.deepEqual(sorted, expected)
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