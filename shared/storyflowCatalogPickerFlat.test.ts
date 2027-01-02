import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import {
  catalogPickerTileLabel,
  filterCatalogPickerRows,
} from './storyflowCatalogPickerFlat'

function row(partial: Partial<StoryflowCatalogVisualListItem> & { id: string }): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'animals',
    width: 1,
    height: 1,
    ...partial,
  }
}

describe('storyflowCatalogPickerFlat', () => {
  it('excludes legacy rows from picker search results', () => {
    const items = [
      row({ id: 'legacy-phone', legacy: true, group: 'pets', animalName: 'Phone' }),
      row({ id: 'dog', group: 'pets', animalName: 'Dog' }),
    ]
    assert.equal(filterCatalogPickerRows(items, '', (p) => p, 'animal').length, 1)
    assert.equal(filterCatalogPickerRows(items, '', (p) => p, 'animal')[0]!.id, 'dog')
  })

  it('returns one flat row per catalog item in order', () => {
    const items = [
      row({ id: 'a', characterId: 'maya', characterName: 'Maya', pose: 'smiling', group: 'lorelei' }),
      row({ id: 'b', characterId: 'maya', characterName: 'Maya', pose: 'excited', group: 'lorelei' }),
      row({ id: 'c', characterName: 'Lone', group: 'lorelei', pose: 'idle' }),
    ]
    assert.equal(filterCatalogPickerRows(items, '', (p) => p, 'character').length, 3)
  })

  it('labels multi-pose entities with name and pose', () => {
    const items = [
      row({ id: 'cow-walk', animalId: 'cow', animalName: 'Cow', pose: 'walking', group: 'farm' }),
      row({ id: 'cow-rest', animalId: 'cow', animalName: 'Cow', pose: 'resting', group: 'farm' }),
    ]
    const pool = filterCatalogPickerRows(items, '', (p) => p, 'animal')
    assert.equal(catalogPickerTileLabel(items[0]!, pool, (p) => p, 'animal'), 'Cow · walking')
    assert.equal(catalogPickerTileLabel(items[1]!, pool, (p) => p, 'animal'), 'Cow · resting')
  })

  it('uses name only for a single pose or no pose', () => {
    const solo = row({ id: 'bee', animalId: 'bee', animalName: 'Bee', pose: 'flying', group: 'insects' })
    const pool = [solo]
    assert.equal(catalogPickerTileLabel(solo, pool, (p) => p, 'animal'), 'Bee')
    const noPose = row({ id: 'lamp', animalName: 'Lamp', group: 'farm' })
    assert.equal(catalogPickerTileLabel(noPose, [noPose], (p) => p, 'animal'), 'Lamp')
  })

  it('filters search by display name, pose, and group name', () => {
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
    assert.equal(filterCatalogPickerRows(items, 'pets', (p) => p, 'animal').length, 1)
    assert.equal(filterCatalogPickerRows(items, 'retriever', (p) => p, 'animal').length, 1)
    assert.equal(filterCatalogPickerRows(items, 'walking', (p) => p, 'animal').length, 1)
    assert.equal(filterCatalogPickerRows(items, 'wild fox', (p) => p, 'animal').length, 1)
  })

  it('includes unknown animal poses in the flat grid', () => {
    const skydiving = row({
      id: 'eagle-sky',
      animalId: 'eagle',
      animalName: 'Eagle',
      pose: 'skydiving',
      group: 'birds',
    })
    const pool = filterCatalogPickerRows([skydiving], '', (p) => p, 'animal')
    assert.equal(pool.length, 1)
    assert.equal(catalogPickerTileLabel(skydiving, pool, (p) => p.toUpperCase(), 'animal'), 'Eagle')
  })
})