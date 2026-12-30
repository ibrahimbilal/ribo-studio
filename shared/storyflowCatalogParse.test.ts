import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  parseCatalogVisualFormatQuery,
  pickStoryflowVisualItemAsset,
  storyflowCatalogItemFilePath,
  storyflowVisualItemRelativePath,
} from './storyflowCatalog'
import {
  deriveStoryflowCharactersFromItems,
  parseStoryflowCharactersManifest,
  parseStoryflowAnimalsManifest,
  parseStoryflowObjectsManifest,
  StoryflowCatalogManifestError,
} from './storyflowCatalogParse'

describe('Photy visual catalog manifests', () => {
  it('parses characters/manifest.json shape', () => {
    const manifest = parseStoryflowCharactersManifest({
      pack: 'ribo-characters-core',
      name: 'Core characters',
      category: 'characters',
      version: '1.0.0',
      license: { spdx: 'CC0-1.0' },
      style: { stroke: 'rounded' },
      characters: [{ id: 'host', name: 'Host', defaultAccent: '#3b82f6', poses: ['neutral', 'pointing'] }],
      items: [
        {
          id: 'host-neutral',
          name: 'Host — neutral',
          category: 'hosts',
          tags: ['host'],
          svg: 'svg/host-neutral.svg',
          png: 'png/host-neutral.png',
          width: 640,
          height: 960,
          defaultAccent: '#3b82f6',
          accentAttribute: 'data-accent',
          characterId: 'host',
          characterName: 'Host',
          pose: 'neutral',
          license: { spdx: 'CC0-1.0' },
          settings: { shadow: true },
        },
      ],
    })
    assert.ok(manifest)
    assert.equal(manifest!.pack, 'ribo-characters-core')
    assert.equal(manifest!.items[0]!.svg, 'svg/host-neutral.svg')
    assert.equal(manifest!.characters?.[0]!.poses.length, 2)
  })

  it('accepts string license and style on visual manifests', () => {
    const manifest = parseStoryflowObjectsManifest({
      pack: 'props',
      name: 'Props',
      category: 'objects',
      version: '1',
      license: 'CC0',
      style: 'flat',
      items: [
        {
          id: 'laptop',
          name: 'Laptop',
          category: 'tech',
          svg: 'laptop.svg',
          width: 100,
          height: 80,
          license: 'CC-BY-4.0',
        },
      ],
    })
    assert.ok(manifest)
    assert.equal(manifest!.license, 'CC0')
    assert.equal(manifest!.style, 'flat')
    assert.equal(manifest!.items[0]!.license, 'CC-BY-4.0')
  })

  it('parses animals/manifest.json shape', () => {
    const manifest = parseStoryflowAnimalsManifest({
      pack: 'ribo-animals-core',
      name: 'Animals',
      category: 'animals',
      version: '1.0.0',
      items: [
        {
          id: 'laptop',
          name: 'Laptop',
          category: 'tech',
          svg: 'assets/laptop.svg',
          png: 'assets/laptop.png',
          width: 512,
          height: 320,
          defaultAccent: '#94a3b8',
        },
      ],
    })
    assert.ok(manifest)
    assert.equal(manifest!.items[0]!.id, 'laptop')
  })

  it('normalizes format query case and rejects unknown values', () => {
    assert.deepEqual(parseCatalogVisualFormatQuery('PNG'), { kind: 'format', format: 'png' })
    assert.deepEqual(parseCatalogVisualFormatQuery('SVG'), { kind: 'format', format: 'svg' })
    assert.deepEqual(parseCatalogVisualFormatQuery(undefined), { kind: 'auto' })
    assert.deepEqual(parseCatalogVisualFormatQuery('gif'), { kind: 'invalid' })
  })

  it('derives characters[] from items when the manifest omits characters', () => {
    const manifest = parseStoryflowCharactersManifest({
      pack: 'chars-no-roster',
      name: 'Derived roster',
      category: 'characters',
      version: '1',
      items: [
        {
          id: 'host-neutral',
          name: 'Host — neutral',
          category: 'characters',
          svg: 'host-neutral.svg',
          png: 'host-neutral.png',
          width: 512,
          height: 512,
          characterId: 'host',
          characterName: 'Host',
          pose: 'neutral',
          defaultAccent: '#22c55e',
        },
        {
          id: 'host-pointing',
          name: 'Host — pointing',
          category: 'characters',
          svg: 'host-pointing.svg',
          width: 512,
          height: 512,
          characterId: 'host',
          characterName: 'Host',
          pose: 'pointing',
          defaultAccent: '#22c55e',
        },
      ],
    })
    assert.ok(manifest)
    assert.equal(manifest!.characters?.length, 1)
    assert.deepEqual(manifest!.characters![0]!.poses, ['neutral', 'pointing'])
    assert.equal(manifest!.characters![0]!.defaultAccent, '#22c55e')
    assert.deepEqual(deriveStoryflowCharactersFromItems(manifest!.items)[0]!.poses, ['neutral', 'pointing'])
  })

  it('parses legacy character rows for hidden catalog items', () => {
    const manifest = parseStoryflowCharactersManifest({
      pack: 'chars',
      name: 'Chars',
      category: 'characters',
      version: '1',
      items: [
        {
          id: 'alex-neutral',
          name: 'Alex',
          category: 'characters',
          svg: 'alex-neutral.svg',
          png: 'alex-neutral.png',
          width: 1024,
          height: 1024,
          legacy: true,
          characterId: 'alex',
          characterName: 'Alex',
          pose: 'neutral',
        },
        {
          id: 'humaaans-standing-1',
          name: 'Standing',
          category: 'characters',
          svg: 'humaaans/humaaans-standing-1.svg',
          width: 1024,
          height: 1024,
          group: 'humaaans',
          groupName: 'Humaaans',
        },
      ],
    })
    assert.ok(manifest)
    assert.equal(manifest!.items[0]!.legacy, true)
    assert.equal(manifest!.characters?.length, 1)
    assert.equal(manifest!.characters![0]!.id, 'humaaans-standing-1')
  })

  it('rejects duplicate character item ids', () => {
    assert.throws(
      () =>
        parseStoryflowCharactersManifest({
          pack: 'dup',
          name: 'Dup',
          category: 'characters',
          version: '1',
          items: [
            { id: 'same', name: 'A', category: 'characters', svg: 'a.svg', width: 1, height: 1 },
            { id: 'same', name: 'B', category: 'characters', svg: 'b.svg', width: 1, height: 1 },
          ],
        }),
      StoryflowCatalogManifestError,
    )
  })

  it('accepts legacy objects category in animals manifest', () => {
    const manifest = parseStoryflowObjectsManifest({
      pack: 'legacy-objects-pack',
      name: 'Legacy',
      category: 'objects',
      version: '1',
      items: [{ id: 'cow', name: 'Cow', category: 'farm', svg: 'cow.svg', width: 1, height: 1 }],
    })
    assert.ok(manifest)
    assert.equal(manifest!.category, 'animals')
  })

  it('rejects duplicate animal item ids', () => {
    assert.throws(
      () =>
        parseStoryflowAnimalsManifest({
          pack: 'dup',
          name: 'Dup',
          category: 'animals',
          version: '1',
          items: [
            { id: 'same', name: 'A', category: 'farm', svg: 'a.svg', width: 1, height: 1 },
            { id: 'same', name: 'B', category: 'farm', svg: 'b.svg', width: 1, height: 1 },
          ],
        }),
      StoryflowCatalogManifestError,
    )
  })

  it('picks svg by default when both assets exist', () => {
    const item = { svg: 'a.svg', png: 'a.png' }
    assert.equal(pickStoryflowVisualItemAsset(item), 'svg')
    assert.equal(pickStoryflowVisualItemAsset(item, 'png'), 'png')
    assert.equal(storyflowVisualItemRelativePath(item), 'a.svg')
    assert.equal(
      storyflowCatalogItemFilePath('characters', 'host-neutral', 'svg'),
      '/api/storyflow/catalog/characters/host-neutral/file?format=svg',
    )
  })
})