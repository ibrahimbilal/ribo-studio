import assert from 'node:assert/strict'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { describe, it } from 'node:test'
import {
  clearStoryflowCatalogCaches,
  listStoryflowCatalogItemFile,
  loadStoryflowSoundFxKit,
  mimeTypeForCatalogVisualFormat,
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
    await writeFile(svgPath, '<svg xmlns="http://www.w3.org/2000/svg"/>', 'utf8')
    await writeFile(
      path.join(packRoot, 'manifest.json'),
      JSON.stringify({
        pack: 'test-objects',
        name: 'Test objects',
        category: 'objects',
        version: '1',
        items: [
          {
            id: 'laptop',
            name: 'Laptop',
            category: 'tech',
            svg: 'assets/laptop.svg',
            width: 100,
            height: 80,
          },
        ],
      }),
      'utf8',
    )
    const list = await storyflowCatalogListResponse('objects')
    assert.equal(list.items[0]?.svgUrl, '/api/storyflow/catalog/objects/laptop/file?format=svg')
    const svg = await listStoryflowCatalogItemFile('objects', 'laptop', { format: 'svg' })
    assert.ok(svg)
    assert.equal(svg!.mimeType, mimeTypeForCatalogVisualFormat('svg'))
    assert.equal(svg!.filePath, svgPath)
    clearStoryflowCatalogCaches()
    await rm(path.join(packRoot, 'manifest.json'), { force: true })
    await rm(svgPath, { force: true })
    await rm(path.join(packRoot, 'assets'), { recursive: true, force: true })
  })

  it('returns empty catalog lists when pack folders are missing', async () => {
    clearStoryflowCatalogCaches()
    const list = await storyflowCatalogListResponse('characters')
    assert.equal(list.kind, 'characters')
    assert.deepEqual(list.items, [])
    assert.equal(list.pack, null)
  })

  it('loads kit.json and resolves catalog export audio paths', async () => {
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
            align: 'start',
          },
        ],
      }),
      'utf8',
    )
    const kit = await loadStoryflowSoundFxKit()
    assert.ok(kit)
    assert.equal(kit!.items.length, 1)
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
})