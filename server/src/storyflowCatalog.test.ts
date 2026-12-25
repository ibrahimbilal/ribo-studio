import assert from 'node:assert/strict'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { describe, it } from 'node:test'
import {
  clearStoryflowCatalogCaches,
  listStoryflowCatalogItemFile,
  loadStoryflowSoundFxKit,
  mimeTypeForCatalogVisualFormat,
  resolveCatalogFileFormatQuery,
  resolveStoryflowCatalogAudioForExport,
  resolveStoryflowCatalogRelativeFile,
  storyflowCatalogListResponse,
  storyflowCatalogPackRoot,
} from './storyflowCatalog'
import { createStoryflowDocument } from '../../shared/storyflowProject'
import { defaultStoryflowSoundFxClip } from '../../shared/storyflowSoundFx'
import { storyflowSoundFxCatalogAssetKey } from '../../shared/storyflowCatalog'

describe('storyflow catalog', () => {
  it('rejects path traversal for catalog files', () => {
    const root = '/tmp/storyflow-pack'
    assert.equal(resolveStoryflowCatalogRelativeFile(root, '../secret.wav'), null)
    assert.equal(resolveStoryflowCatalogRelativeFile(root, '/etc/passwd'), null)
    const inside = resolveStoryflowCatalogRelativeFile(root, 'sfx/pop.wav')
    assert.ok(inside?.endsWith(`${path.sep}sfx${path.sep}pop.wav`))
  })

  it('serves svg/png by format query for Photy visual items', async () => {
    clearStoryflowCatalogCaches()
    const packRoot = storyflowCatalogPackRoot('objects')
    await mkdir(path.join(packRoot, 'assets'), { recursive: true })
    const svgPath = path.join(packRoot, 'assets', 'laptop.svg')
    const pngPath = path.join(packRoot, 'assets', 'laptop.png')
    await writeFile(svgPath, '<svg xmlns="http://www.w3.org/2000/svg"/>', 'utf8')
    await writeFile(pngPath, 'PNG', 'utf8')
    await writeFile(
      path.join(packRoot, 'manifest.json'),
      JSON.stringify({
        pack: 'test-objects',
        name: 'Test objects',
        category: 'objects',
        version: '1',
        license: 'CC0',
        style: 'outline',
        items: [
          {
            id: 'laptop',
            name: 'Laptop',
            category: 'tech',
            svg: 'assets/laptop.svg',
            png: 'assets/laptop.png',
            width: 100,
            height: 80,
            license: 'CC0',
          },
        ],
      }),
      'utf8',
    )
    const list = await storyflowCatalogListResponse('objects')
    assert.equal(list.kind, 'objects')
    assert.equal(list.license, 'CC0')
    assert.equal(list.style, 'outline')
    assert.equal(list.items[0]?.svgUrl, '/api/storyflow/catalog/objects/laptop/file?format=svg')
    assert.equal(list.items[0]?.license, 'CC0')

    const pngResolved = resolveCatalogFileFormatQuery('objects', 'PNG')
    assert.equal(pngResolved.ok, true)
    if (pngResolved.ok) {
      const png = await listStoryflowCatalogItemFile('objects', 'laptop', { format: pngResolved.format })
      assert.ok(png)
      assert.equal(png!.filePath, pngPath)
    }

    const invalid = resolveCatalogFileFormatQuery('objects', 'gif')
    assert.equal(invalid.ok, false)

    clearStoryflowCatalogCaches()
    await rm(path.join(packRoot, 'manifest.json'), { force: true })
    await rm(svgPath, { force: true })
    await rm(pngPath, { force: true })
    await rm(path.join(packRoot, 'assets'), { recursive: true, force: true })
  })

  it('returns empty catalog lists when pack folders are missing', async () => {
    clearStoryflowCatalogCaches()
    const list = await storyflowCatalogListResponse('characters')
    assert.equal(list.kind, 'characters')
    assert.deepEqual(list.items, [])
    assert.equal(list.pack, null)
  })

  it('exposes soundFx kit defaults, item metadata, and file URLs', async () => {
    clearStoryflowCatalogCaches()
    const packRoot = storyflowCatalogPackRoot('soundFx')
    await mkdir(path.join(packRoot, 'sfx'), { recursive: true })
    const wavPath = path.join(packRoot, 'sfx', 'pop-test.wav')
    await writeFile(wavPath, 'RIFF')
    await writeFile(
      path.join(packRoot, 'kit.json'),
      JSON.stringify({
        schemaVersion: 1,
        id: 'test-kit',
        name: 'Test kit',
        version: '0.1.0',
        format: 'wav',
        defaultVolume: 0.45,
        defaultGainDb: -7,
        categories: [],
        items: [
          {
            id: 'pop-test',
            name: 'Pop test',
            category: 'ui',
            file: 'sfx/pop-test.wav',
            mimeType: 'audio/wav',
            fileSize: 4,
            durationSec: 0.33,
            sampleRate: 48000,
            channels: 2,
            align: 'peak',
            peakOffsetSec: 0.08,
            levelHintDb: -6,
            peakDbfs: -3.1,
          },
        ],
      }),
      'utf8',
    )
    const list = await storyflowCatalogListResponse('soundFx')
    assert.equal(list.kind, 'soundFx')
    assert.equal(list.defaultVolume, 0.45)
    assert.equal(list.defaultGainDb, -7)
    const item = list.items[0]
    assert.ok(item)
    assert.equal(item!.align, 'peak')
    assert.equal(item!.peakOffsetSec, 0.08)
    assert.equal(item!.levelHintDb, -6)
    assert.equal(item!.fileUrl, '/api/storyflow/catalog/soundFx/pop-test/file')
    assert.equal(item!.audioUrl, item!.fileUrl)

    const kit = await loadStoryflowSoundFxKit()
    assert.ok(kit)
    const doc = createStoryflowDocument()
    doc.soundFxClips = [{ ...defaultStoryflowSoundFxClip('pop-test'), source: 'catalog', catalogId: 'pop-test' }]
    const resolved = await resolveStoryflowCatalogAudioForExport(doc)
    const key = storyflowSoundFxCatalogAssetKey('pop-test')
    assert.equal(resolved.audioPaths[key], wavPath)
    assert.equal(resolved.audioDurations[key], 0.33)
    clearStoryflowCatalogCaches()
    await rm(path.join(packRoot, 'kit.json'), { force: true })
    await rm(wavPath, { force: true })
    await rm(path.join(packRoot, 'sfx'), { recursive: true, force: true })
  })

  it('uses correct mime type for svg assets', async () => {
    assert.equal(mimeTypeForCatalogVisualFormat('svg'), 'image/svg+xml')
  })
})