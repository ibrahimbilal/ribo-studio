import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import {
  animalPoseTiles,
  animalPosesForGroup,
  catalogAnimalPoseLabelFallback,
  groupAnimalCatalogRows,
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

  it('renders every pose from catalog rows without a fixed pose list', () => {
    const items = [
      row({ id: 'cow-walk', animalId: 'cow', animalName: 'Cow', pose: 'walking', group: 'farm' }),
      row({ id: 'cow-rest', animalId: 'cow', animalName: 'Cow', pose: 'resting', group: 'farm' }),
      row({ id: 'cow-fly', animalId: 'cow', animalName: 'Cow', pose: 'flying', group: 'farm' }),
      row({ id: 'cow-swim', animalId: 'cow', animalName: 'Cow', pose: 'swimming', group: 'farm' }),
      row({ id: 'cow-head', animalId: 'cow', animalName: 'Cow', pose: 'head_portrait', group: 'farm' }),
    ]
    const grouped = groupAnimalCatalogRows(items, '', (p) => p)
    assert.equal(grouped.length, 1)
    assert.deepEqual(animalPosesForGroup(grouped[0]!.group), [
      'walking',
      'resting',
      'flying',
      'swimming',
      'head_portrait',
    ])
    assert.equal(animalPoseTiles(grouped[0]!.group).length, 5)
    const skydivingRow = row({
      id: 'eagle-sky',
      animalId: 'eagle',
      pose: 'skydiving',
      group: 'birds',
    })
    const skyGroup = { rows: [skydivingRow] }
    assert.deepEqual(animalPosesForGroup(skyGroup), ['skydiving'])
    assert.ok(animalPoseTiles(skyGroup)[0]!.row)
    assert.equal(catalogAnimalPoseLabelFallback('skydiving'), 'Skydiving')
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
    assert.equal(groupAnimalCatalogRows(items, 'pets', (p) => p).length, 1)
    assert.equal(groupAnimalCatalogRows(items, 'retriever', (p) => p).length, 1)
    assert.equal(groupAnimalCatalogRows(items, 'wild fox', (p) => p).length, 1)
  })
})