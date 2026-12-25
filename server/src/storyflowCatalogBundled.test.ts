import assert from 'node:assert/strict'
import { describe, it, before } from 'node:test'
import {
  storyflowCatalogItemFilePath,
  storyflowCatalogSoundFxFilePath,
  type StoryflowCatalogVisualListItem,
  type StoryflowSoundFxKitItem,
} from '../../shared/storyflowCatalog'
import {
  clearStoryflowCatalogCaches,
  listStoryflowCatalogItemFile,
  loadStoryflowSoundFxKit,
  loadStoryflowVisualPack,
  mimeTypeForCatalogVisualFormat,
  resolveCatalogFileFormatQuery,
  storyflowCatalogListResponse,
} from './storyflowCatalog'

describe('storyflow bundled starter packs', () => {
  before(() => {
    clearStoryflowCatalogCaches()
  })

  it('bundled soundFx kit has 35 items in 7 categories with resolvable wav files', async () => {
    const list = await storyflowCatalogListResponse('soundFx')
    assert.equal(list.kind, 'soundFx')
    assert.ok(list.pack, 'soundFx pack metadata should load')
    assert.equal(list.defaultVolume, 0.45)
    assert.equal(list.defaultGainDb, -7)
    assert.equal(list.items.length, 35)
    assert.equal(list.categories.length, 7)

    const kit = await loadStoryflowSoundFxKit()
    assert.ok(kit)
    assert.equal(kit!.items.length, 35)
    assert.equal(kit!.defaultVolume, 0.45)

    for (const row of list.items) {
      const kitItem: StoryflowSoundFxKitItem | undefined = kit!.items.find((entry) => entry.id === row.id)
      assert.ok(kitItem, `kit item ${row.id}`)
      const fileUrl = storyflowCatalogSoundFxFilePath(row.id)
      assert.equal(row.fileUrl, fileUrl)
      assert.equal(row.audioUrl, fileUrl)
      if (kitItem!.peakOffsetSec !== undefined) {
        assert.equal(row.peakOffsetSec, kitItem!.peakOffsetSec)
      }

      const resolved = await listStoryflowCatalogItemFile('soundFx', row.id)
      assert.ok(resolved, `wav for ${row.id}`)
      assert.equal(resolved!.mimeType, kitItem!.mimeType)
      assert.match(resolved!.filePath, /\.wav$/i)
    }

    const rejectsFormat = resolveCatalogFileFormatQuery('soundFx', 'wav')
    assert.equal(rejectsFormat.ok, false)
    if (!rejectsFormat.ok) assert.equal(rejectsFormat.status, 400)
  })

  it('bundled characters pack has 10 poses with svg and png assets', async () => {
    const list = await storyflowCatalogListResponse('characters')
    assert.equal(list.kind, 'characters')
    assert.ok(list.pack, 'characters pack metadata should load')
    assert.equal(list.license, 'CC0')
    assert.ok(typeof list.style === 'string', 'characters pack style should be a string')
    assert.match(list.style, /explainer/i)
    assert.equal(list.items.length, 10)

    const pack = await loadStoryflowVisualPack('characters')
    assert.ok(pack)
    assert.equal(pack!.license, 'CC0')
    assert.equal(pack!.items.length, 10)

    for (const item of pack!.items) {
      assert.ok(item.svg, `${item.id} should declare svg`)
      assert.ok(item.png, `${item.id} should declare png`)

      const svgQuery = resolveCatalogFileFormatQuery('characters', 'SVG')
      assert.equal(svgQuery.ok, true)
      const svg = await listStoryflowCatalogItemFile(
        'characters',
        item.id,
        svgQuery.ok ? { format: svgQuery.format } : undefined,
      )
      const png = await listStoryflowCatalogItemFile('characters', item.id, { format: 'png' })
      assert.ok(svg, `svg file for ${item.id}`)
      assert.ok(png, `png file for ${item.id}`)
      assert.equal(svg!.mimeType, mimeTypeForCatalogVisualFormat('svg'))
      assert.equal(png!.mimeType, mimeTypeForCatalogVisualFormat('png'))

      const listRow: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === item.id)
      assert.ok(listRow)
      assert.equal(listRow.svgUrl, storyflowCatalogItemFilePath('characters', item.id, 'svg'))
      assert.equal(listRow.pngUrl, storyflowCatalogItemFilePath('characters', item.id, 'png'))
    }
  })

  it('bundled objects pack has 12 props with svg and png assets', async () => {
    const list = await storyflowCatalogListResponse('objects')
    assert.equal(list.kind, 'objects')
    assert.ok(list.pack, 'objects pack metadata should load')
    assert.equal(list.license, 'CC0')
    assert.ok(typeof list.style === 'string', 'objects pack style should be a string')
    assert.match(list.style, /explainer/i)
    assert.equal(list.items.length, 12)

    const pack = await loadStoryflowVisualPack('objects')
    assert.ok(pack)
    assert.equal(pack!.license, 'CC0')
    assert.equal(pack!.items.length, 12)

    for (const item of pack!.items) {
      assert.ok(item.svg, `${item.id} should declare svg`)
      assert.ok(item.png, `${item.id} should declare png`)

      const svg = await listStoryflowCatalogItemFile('objects', item.id, { format: 'svg' })
      const png = await listStoryflowCatalogItemFile('objects', item.id, { format: 'png' })
      assert.ok(svg, `svg file for ${item.id}`)
      assert.ok(png, `png file for ${item.id}`)
      assert.equal(svg!.mimeType, mimeTypeForCatalogVisualFormat('svg'))
      assert.equal(png!.mimeType, mimeTypeForCatalogVisualFormat('png'))

      const listRow: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === item.id)
      assert.ok(listRow)
      assert.equal(listRow.svgUrl, storyflowCatalogItemFilePath('objects', item.id, 'svg'))
      assert.equal(listRow.pngUrl, storyflowCatalogItemFilePath('objects', item.id, 'png'))
    }

    const invalid = resolveCatalogFileFormatQuery('objects', 'jpg')
    assert.equal(invalid.ok, false)
    if (!invalid.ok) assert.equal(invalid.status, 400)
  })
})