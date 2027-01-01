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

  it('yields 12 multi-pose characters plus 40 singleton people rows', () => {
    const poses = ['standing', 'walking', 'sitting', 'pointing', 'gesturing', 'arms-crossed'] as const
    const names = [
      'maya',
      'zara',
      'omar',
      'emma',
      'noah',
      'aisha',
      'leo',
      'sofia',
      'ben',
      'sam',
      'yuki',
      'layla',
    ] as const
    const items: StoryflowCatalogVisualListItem[] = []
    for (const name of names) {
      const characterId = `open-peeps-char-${name}`
      for (const pose of poses) {
        const id = `${characterId}-${pose}`
        items.push(
          row({
            id,
            group: 'open-peeps-characters',
            groupName: 'Characters',
            characterId,
            characterName: name.charAt(0).toUpperCase() + name.slice(1),
            pose,
          }),
        )
      }
    }
    for (let n = 1; n <= 40; n += 1) {
      const id = `open-peeps-standing-${n}`
      items.push(
        row({
          id,
          group: 'open-peeps',
          groupName: 'People',
          characterId: id,
          characterName: `Standing ${n}`,
          pose: 'standing',
        }),
      )
    }
    const groups = groupCharacterCatalogItemsByCharacterId(items)
    assert.equal(groups.length, 52)
    const multi = groups.filter((group) => group.items.length > 1)
    const singletons = groups.filter((group) => group.items.length === 1)
    assert.equal(multi.length, 12)
    assert.equal(singletons.length, 40)
    for (const group of multi) {
      assert.equal(group.items.length, 6)
      assert.match(group.characterId, /^open-peeps-char-/)
    }
  })
})