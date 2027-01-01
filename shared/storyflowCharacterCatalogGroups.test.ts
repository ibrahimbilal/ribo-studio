import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildCharacterCatalogStyleTabs,
  characterCatalogGroupLabel,
  characterCatalogGroupLabelFallback,
  characterCatalogItemInPicker,
  compareCharacterCatalogStyleGroups,
  filterCharacterCatalogItemsByStyleGroup,
  filterCharacterCatalogPickerItems,
  resolveCharacterCatalogItemGroup,
} from './storyflowCharacterCatalogGroups'
import type { StoryflowCatalogVisualListItem } from './storyflowCatalog'
import { defaultElementAnimation } from './storyflowAnimation'
import { createStoryflowCharacterElement } from './storyflowElements'
import { addElement, createStoryflowDocument, parseStoryflowDocument } from './storyflowProject'

function row(partial: Partial<StoryflowCatalogVisualListItem> & { id: string }): StoryflowCatalogVisualListItem {
  return {
    name: partial.name ?? partial.id,
    category: 'characters',
    width: 1,
    height: 1,
    ...partial,
  }
}

describe('storyflowCharacterCatalogGroups', () => {
  it('excludes legacy rows without group from the picker', () => {
    assert.equal(characterCatalogItemInPicker({}), false)
    assert.equal(characterCatalogItemInPicker({ group: '  ' }), false)
    assert.equal(characterCatalogItemInPicker({ group: 'humaaans' }), true)
    assert.equal(characterCatalogItemInPicker({ group: 'humaaans', legacy: true }), false)
    assert.equal(filterCharacterCatalogPickerItems([row({ id: 'a' }), row({ id: 'b', group: 'lorelei' })]).length, 1)
    assert.equal(
      filterCharacterCatalogPickerItems([row({ id: 'legacy', group: 'humaaans', legacy: true })]).length,
      0,
    )
  })

  it('labels known and unknown groups', () => {
    assert.equal(characterCatalogGroupLabelFallback('open-peeps-characters'), 'Characters')
    assert.equal(characterCatalogGroupLabelFallback('open-peeps'), 'People')
    assert.equal(characterCatalogGroupLabelFallback('custom-pack'), 'Custom Pack')
    assert.equal(
      characterCatalogGroupLabel('humaaans', {
        serverGroups: [{ id: 'humaaans', name: 'Humaaans (server)', count: 1 }],
      }),
      'Humaaans (server)',
    )
    assert.equal(
      characterCatalogGroupLabel('lorelei', {
        items: [row({ id: 'x', group: 'lorelei', groupName: 'Lorelei Avatars' })],
      }),
      'Lorelei Avatars',
    )
  })

  it('orders tabs from server groups then fallback for unknown ids', () => {
    const items = [
      row({ id: 'z', group: 'zebra-pack' }),
      row({ id: 'n', group: 'notionists' }),
      row({ id: 'h', group: 'humaaans' }),
      row({ id: 'l', group: 'lorelei' }),
      row({ id: 'legacy', characterId: 'alex' }),
    ]
    const tabs = buildCharacterCatalogStyleTabs(items, [
      { id: 'notionists', name: 'Notionists', count: 1 },
      { id: 'humaaans', name: 'Humaaans', count: 1 },
      { id: 'lorelei', name: 'Lorelei', count: 1 },
    ])
    assert.deepEqual(
      tabs.map((tab) => tab.id),
      ['notionists', 'humaaans', 'lorelei', 'zebra-pack'],
    )
    assert.equal(tabs[0]!.label, 'Notionists')
  })

  it('falls back to known pack order when groups metadata is absent', () => {
    const items = [
      row({ id: 'l', group: 'lorelei' }),
      row({ id: 'h', group: 'humaaans' }),
      row({ id: 'o', group: 'open-peeps' }),
    ]
    assert.deepEqual(buildCharacterCatalogStyleTabs(items).map((tab) => tab.id), [
      'open-peeps',
      'humaaans',
      'lorelei',
    ])
    assert.deepEqual(
      buildCharacterCatalogStyleTabs([
        row({ id: 'p', group: 'open-peeps' }),
        row({ id: 'c', group: 'open-peeps-characters' }),
      ]).map((tab) => tab.id),
      ['open-peeps-characters', 'open-peeps'],
    )
  })

  it('compareCharacterCatalogStyleGroups ranks known before unknown', () => {
    assert.ok(compareCharacterCatalogStyleGroups('humaaans', 'notionists') < 0)
    assert.ok(compareCharacterCatalogStyleGroups('open-peeps', 'notionists') < 0)
    assert.ok(compareCharacterCatalogStyleGroups('humaaans', 'mystery') < 0)
  })

  it('filters picker items by style group', () => {
    const items = [
      row({ id: 'a', group: 'open-doodles' }),
      row({ id: 'b' }),
      row({ id: 'c', group: 'open-doodles' }),
    ]
    assert.equal(filterCharacterCatalogItemsByStyleGroup(items, 'open-doodles').length, 2)
    assert.equal(filterCharacterCatalogItemsByStyleGroup(items, 'missing').length, 0)
    assert.equal(resolveCharacterCatalogItemGroup(row({ id: 'x', group: 'lorelei' })), 'lorelei')
  })

  it('parses a legacy project that still references removed starter characters', () => {
    const base = createStoryflowDocument('Legacy Alex')
    const scene = base.scenes[0]!
    const legacyCharacter = createStoryflowCharacterElement(
      {
        id: 'char-alex',
        x: 120,
        y: 200,
        width: 320,
        height: 480,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        startTime: 0,
        endTime: scene.durationSec,
        animation: defaultElementAnimation(),
      },
      'alex-neutral',
    )
    assert.ok(legacyCharacter)
    legacyCharacter.pose = 'pointing'
    addElement(scene, legacyCharacter)
    const roundTrip = parseStoryflowDocument(JSON.parse(JSON.stringify(base)))
    assert.ok(roundTrip)
    const character = roundTrip!.scenes[0]!.elements.find((el) => el.kind === 'character')
    assert.ok(character && character.kind === 'character')
    assert.equal(character.catalogId, 'alex-neutral')
    assert.equal(character.pose, 'pointing')
  })
})