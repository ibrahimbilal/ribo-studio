import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from '../../../../../shared/storyflowCatalog'
import {
  buildCharacterCatalogPickerTiles,
  compareCharacterCatalogPickerRows,
  normalizeCharacterCatalogPoseFilter,
  sortCharacterCatalogPickerItems,
  sortCharacterCatalogPickerItemsForStyleGroup,
  STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID,
} from './storyflowCharacterCatalogPicker'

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

describe('storyflowCharacterCatalogPicker', () => {
  it('sorts by characterId then pose order', () => {
    const items = [
      row({
        id: 'b-sit',
        characterId: 'beta',
        characterName: 'Beta',
        pose: 'sitting',
        group: 'open-peeps-characters',
      }),
      row({
        id: 'a-walk',
        characterId: 'alpha',
        characterName: 'Alpha',
        pose: 'walking',
        group: 'open-peeps-characters',
      }),
      row({
        id: 'a-stand',
        characterId: 'alpha',
        characterName: 'Alpha',
        pose: 'standing',
        group: 'open-peeps-characters',
      }),
      row({
        id: 'b-stand',
        characterId: 'beta',
        characterName: 'Beta',
        pose: 'standing',
        group: 'open-peeps-characters',
      }),
    ]
    const sorted = sortCharacterCatalogPickerItems(items)
    assert.deepEqual(
      sorted.map((item) => item.id),
      ['a-stand', 'a-walk', 'b-stand', 'b-sit'],
    )
    assert.ok(compareCharacterCatalogPickerRows(sorted[0]!, sorted[1]!) < 0)
  })

  it('normalizes pose filter when pose is missing in the active tab pool', () => {
    const peopleOnly = [
      row({ id: 'p1', pose: 'standing', group: 'open-peeps', name: 'Peep 1' }),
    ]
    assert.equal(normalizeCharacterCatalogPoseFilter('dancing', peopleOnly), '')
    assert.equal(normalizeCharacterCatalogPoseFilter('standing', peopleOnly), 'standing')
    assert.equal(normalizeCharacterCatalogPoseFilter('', peopleOnly), '')
  })

  it('applies pose filter then search on the sorted pool', () => {
    const pool = [
      row({
        id: 'a-stand',
        characterId: 'alpha',
        characterName: 'Alpha',
        pose: 'standing',
        group: 'open-peeps-characters',
      }),
      row({
        id: 'a-sit',
        characterId: 'alpha',
        characterName: 'Alpha',
        pose: 'sitting',
        group: 'open-peeps-characters',
      }),
      row({
        id: 'b-sit',
        characterId: 'beta',
        characterName: 'Bravo',
        pose: 'sitting',
        group: 'open-peeps-characters',
      }),
    ]
    const sittingOnly = buildCharacterCatalogPickerTiles(pool, {
      styleGroup: 'open-peeps-characters',
      poseFilter: 'sitting',
      search: 'bravo',
      poseLabel: (p) => p,
    })
    assert.deepEqual(
      sittingOnly.map((item) => item.id),
      ['b-sit'],
    )
  })

  it('sorts People tab rows with numeric natural order after filter', () => {
    const people = [
      row({ id: 'b', group: STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID, characterName: 'Sitting 10', pose: 'sitting' }),
      row({ id: 'a', group: STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID, characterName: 'Sitting 2', pose: 'sitting' }),
      row({
        id: 'c',
        group: STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID,
        characterName: 'Standing 10',
        pose: 'standing',
      }),
    ]
    const sorted = sortCharacterCatalogPickerItemsForStyleGroup(people, STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID)
    assert.deepEqual(
      sorted.map((item) => item.characterName),
      ['Sitting 2', 'Sitting 10', 'Standing 10'],
    )
    const tiles = buildCharacterCatalogPickerTiles(people, {
      styleGroup: STORYFLOW_CHARACTER_CATALOG_PEOPLE_GROUP_ID,
      poseFilter: 'sitting',
      search: '',
      poseLabel: (p) => p,
    })
    assert.deepEqual(
      tiles.map((item) => item.characterName),
      ['Sitting 2', 'Sitting 10'],
    )
  })
})