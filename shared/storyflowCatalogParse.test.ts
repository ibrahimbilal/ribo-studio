import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  parseCatalogVisualFormatQuery,
  pickStoryflowVisualItemAsset,
  storyflowCatalogItemFilePath,
  storyflowVisualItemRelativePath,
} from './storyflowCatalog'
import {
  parseStoryflowCharactersManifest,
  parseStoryflowObjectsManifest,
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

  it('parses objects/manifest.json shape', () => {
    const manifest = parseStoryflowObjectsManifest({
      pack: 'ribo-objects-core',
      name: 'Props',
      category: 'objects',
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