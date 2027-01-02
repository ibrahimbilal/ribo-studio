import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import {
  buildStoryflowCharacterCatalogPoseCounts,
  compareStoryflowCharacterPoseIds,
  filterCatalogItemsByPose,
} from './storyflowCharacterCatalogPose'

function row(partial: Partial<StoryflowCatalogVisualListItem> & { id: string }): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'characters',
    width: 1,
    height: 1,
    ...partial,
  }
}

describe('storyflowCharacterCatalogPose', () => {
  it('orders known poses before unknown alphabetically', () => {
    assert.ok(compareStoryflowCharacterPoseIds('standing', 'sitting') < 0)
    assert.ok(compareStoryflowCharacterPoseIds('dancing', 'zebra') < 0)
    assert.ok(compareStoryflowCharacterPoseIds('zebra', 'alpha') > 0)
  })

  it('builds pose counts for picker-visible rows only', () => {
    const items = [
      row({ id: 'a', group: 'open-peeps', pose: 'standing' }),
      row({ id: 'b', group: 'open-peeps', pose: 'standing' }),
      row({ id: 'c', group: 'open-peeps', pose: 'walking' }),
      row({ id: 'legacy', group: 'humaaans', pose: 'standing', legacy: true }),
      row({ id: 'orphan', pose: 'sitting' }),
    ]
    assert.deepEqual(buildStoryflowCharacterCatalogPoseCounts(items), [
      { id: 'standing', count: 2 },
      { id: 'walking', count: 1 },
    ])
  })

  it('filterCatalogItemsByPose returns visible items and filters by pose', () => {
    const items = [
      row({ id: 'a', group: 'open-peeps', pose: 'standing' }),
      row({ id: 'b', group: 'open-peeps', pose: 'sitting' }),
      row({ id: 'c', group: 'open-peeps', pose: 'standing', legacy: true }),
    ]
    assert.equal(filterCatalogItemsByPose(items, null).length, 2)
    assert.deepEqual(
      filterCatalogItemsByPose(items, 'standing').map((r) => r.id),
      ['a'],
    )
    assert.equal(filterCatalogItemsByPose(items, '  ').length, 2)
  })
})