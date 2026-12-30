import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import {
  buildCharacterCatalogSwitcherEntries,
  catalogInspectorSwapStyleGroup,
  catalogInspectorSwapUsesStyleTabs,
  defaultCatalogInspectorStyleTab,
  filterCatalogInspectorSwapRows,
} from './storyflowCatalogInspectorSwap'

function row(partial: Partial<StoryflowCatalogVisualListItem> & { id: string }): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'objects',
    width: 512,
    height: 512,
    ...partial,
  }
}

describe('storyflowCatalogInspectorSwap', () => {
  const farmCow = row({ id: 'cow', name: 'Cow', group: 'farm', animalId: 'cow' })
  const wildElk = row({ id: 'elk', name: 'Elk', group: 'wild', animalId: 'elk' })
  const wildBear = row({ id: 'bear', name: 'Bear', group: 'wild', animalId: 'bear' })
  const legacyProp = row({ id: 'legacy-chair', name: 'Chair' })

  it('defaults style tab to the selected catalog item group', () => {
    assert.equal(catalogInspectorSwapStyleGroup(wildElk), 'wild')
    assert.equal(defaultCatalogInspectorStyleTab(wildElk, ['farm', 'wild', 'pets']), 'wild')
    assert.equal(defaultCatalogInspectorStyleTab(legacyProp, ['farm', 'wild']), 'farm')
  })

  it('filters swap rows by active style group', () => {
    const items = [farmCow, wildElk, wildBear, legacyProp]
    assert.deepEqual(
      filterCatalogInspectorSwapRows(items, 'wild').map((item) => item.id),
      ['elk', 'bear'],
    )
    assert.deepEqual(filterCatalogInspectorSwapRows(items, null).map((item) => item.id), ['cow', 'elk', 'bear'])
  })

  it('shows full list for legacy items without a group', () => {
    assert.equal(catalogInspectorSwapUsesStyleTabs(legacyProp), false)
    const items = [farmCow, wildElk, legacyProp]
    assert.deepEqual(
      filterCatalogInspectorSwapRows(items, null, { pickerOnly: false }).map((item) => item.id),
      ['cow', 'elk', 'legacy-chair'],
    )
  })

  it('builds character switcher entries only from rows in the active group pool', () => {
    const humaaansA = row({
      id: 'h-a',
      characterId: 'char-a',
      characterName: 'Alex',
      group: 'humaaans',
      pose: 'neutral',
    })
    const loreleiB = row({
      id: 'l-b',
      characterId: 'char-b',
      characterName: 'Blair',
      group: 'lorelei',
      pose: 'neutral',
    })
    const wildPool = filterCatalogInspectorSwapRows([humaaansA, loreleiB], 'humaaans')
    const entries = buildCharacterCatalogSwitcherEntries(wildPool, [], ['neutral'])
    assert.deepEqual(
      entries.map((entry) => entry.characterId),
      ['char-a'],
    )
  })
})