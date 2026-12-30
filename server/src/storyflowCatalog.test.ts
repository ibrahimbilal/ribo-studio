import assert from 'node:assert/strict'
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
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
import {
  LEGACY_STORYFLOW_OBJECTS_CATALOG_ROUTE,
  resolveStoryflowCatalogHttpKind,
  storyflowCatalogListResponseForHttpRoute,
} from './storyflowCatalogHttp'
import { createStoryflowDocument } from '../../shared/storyflowProject'
import { defaultStoryflowSoundFxClip } from '../../shared/storyflowSoundFx'
import {
  resolveStoryflowCatalogVisualListItem,
  storyflowSoundFxCatalogAssetKey,
  type StoryflowCatalogListResponse,
} from '../../shared/storyflowCatalog'
import { filterCatalogPickerItems } from '../../shared/storyflowCatalogStyleGroups'

type StoryflowVisualCatalogListResponse = Extract<
  StoryflowCatalogListResponse,
  { kind: 'characters' | 'animals' }
>

type LegacyObjectsCatalogListResponse = Omit<StoryflowVisualCatalogListResponse, 'kind'> & { kind: 'objects' }

describe('storyflow catalog', () => {
  it('clears catalog caches before mutating pack fixtures', () => {
    clearStoryflowCatalogCaches()
  })

  it('rejects path traversal for catalog files', () => {
    const root = '/tmp/storyflow-pack'
    assert.equal(resolveStoryflowCatalogRelativeFile(root, '../secret.wav'), null)
    assert.equal(resolveStoryflowCatalogRelativeFile(root, '/etc/passwd'), null)
    const inside = resolveStoryflowCatalogRelativeFile(root, 'sfx/pop.wav')
    assert.ok(inside?.endsWith(`${path.sep}sfx${path.sep}pop.wav`))
  })

  it('serves svg/png by format query for Photy visual items', async () => {
    clearStoryflowCatalogCaches()
    const packRoot = storyflowCatalogPackRoot('animals')
    const manifestPath = path.join(packRoot, 'manifest.json')
    const manifestBackup = await readFile(manifestPath, 'utf8')
    const svgPath = path.join(packRoot, 'assets', 'laptop.svg')
    const pngPath = path.join(packRoot, 'assets', 'laptop.png')
    try {
      await mkdir(path.join(packRoot, 'assets'), { recursive: true })
      await writeFile(svgPath, '<svg xmlns="http://www.w3.org/2000/svg"/>', 'utf8')
      await writeFile(pngPath, 'PNG', 'utf8')
      await writeFile(
        manifestPath,
        JSON.stringify({
          pack: 'test-animals',
          name: 'Test animals',
          category: 'animals',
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
      clearStoryflowCatalogCaches()
      const list = await storyflowCatalogListResponse('animals')
      assert.equal(list.kind, 'animals')
      assert.equal(list.license, 'CC0')
      assert.equal(list.style, 'outline')
      assert.equal(list.items[0]?.svgUrl, '/api/storyflow/catalog/animals/laptop/file?format=svg')
      assert.equal(list.items[0]?.license, 'CC0')

      const pngResolved = resolveCatalogFileFormatQuery('animals', 'PNG')
      assert.equal(pngResolved.ok, true)
      if (pngResolved.ok) {
        const png = await listStoryflowCatalogItemFile('animals', 'laptop', { format: pngResolved.format })
        assert.ok(png)
        assert.equal(png!.filePath, pngPath)
      }

      const invalid = resolveCatalogFileFormatQuery('animals', 'gif')
      assert.equal(invalid.ok, false)
    } finally {
      clearStoryflowCatalogCaches()
      await writeFile(manifestPath, manifestBackup, 'utf8')
      await rm(svgPath, { force: true })
      await rm(pngPath, { force: true })
    }
  })

  it('legacy objects HTTP route maps to animals with objects list kind and animals file URLs', async () => {
    clearStoryflowCatalogCaches()
    assert.equal(resolveStoryflowCatalogHttpKind(LEGACY_STORYFLOW_OBJECTS_CATALOG_ROUTE), 'animals')
    assert.equal(storyflowCatalogPackRoot('animals'), storyflowCatalogPackRoot('animals'))
    const animalsList = (await storyflowCatalogListResponse('animals')) as StoryflowVisualCatalogListResponse
    const objectsList = storyflowCatalogListResponseForHttpRoute(
      LEGACY_STORYFLOW_OBJECTS_CATALOG_ROUTE,
      animalsList,
    ) as unknown as LegacyObjectsCatalogListResponse
    assert.equal(objectsList.kind, 'objects')
    assert.equal(animalsList.kind, 'animals')
    assert.equal(objectsList.items.length, animalsList.items.length)
    assert.ok(objectsList.items[0]?.svgUrl?.includes('/catalog/animals/'))
    const legacyKind = resolveStoryflowCatalogHttpKind(LEGACY_STORYFLOW_OBJECTS_CATALOG_ROUTE)!
    const sampleId = objectsList.items[0]!.id
    const legacyFile = await listStoryflowCatalogItemFile(legacyKind, sampleId, { format: 'svg' })
    const canonicalFile = await listStoryflowCatalogItemFile('animals', sampleId, { format: 'svg' })
    assert.equal(legacyFile?.filePath, canonicalFile?.filePath)
  })

  it('exposes soundFx kit defaults, item metadata, and file URLs', async () => {
    clearStoryflowCatalogCaches()
    const packRoot = storyflowCatalogPackRoot('soundFx')
    const kitPath = path.join(packRoot, 'kit.json')
    const kitBackup = await readFile(kitPath, 'utf8').catch(() => null)
    await mkdir(path.join(packRoot, 'sfx'), { recursive: true })
    const wavPath = path.join(packRoot, 'sfx', 'pop-test.wav')
    await writeFile(wavPath, 'RIFF')
    await writeFile(
      kitPath,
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
    if (kitBackup !== null) {
      await writeFile(kitPath, kitBackup, 'utf8')
    } else {
      await rm(kitPath, { force: true })
    }
    if (await stat(wavPath).then(() => true).catch(() => false)) {
      await rm(wavPath, { force: true })
    }
  })

  it('uses correct mime type for svg assets', async () => {
    assert.equal(mimeTypeForCatalogVisualFormat('svg'), 'image/svg+xml')
  })

  it('includes legacy visual items in list with legacy:true for project resolution', async () => {
    clearStoryflowCatalogCaches()
    const packRoot = storyflowCatalogPackRoot('animals')
    const manifestPath = path.join(packRoot, 'manifest.json')
    const manifestBackup = await readFile(manifestPath, 'utf8')
    const smartphoneSvg = path.join(packRoot, 'smartphone.svg')
    const smartphonePng = path.join(packRoot, 'smartphone.png')
    const modernSvg = path.join(packRoot, 'assets', 'modem.svg')
    const modernPng = path.join(packRoot, 'assets', 'modem.png')
    try {
      await mkdir(path.join(packRoot, 'assets'), { recursive: true })
      await writeFile(smartphoneSvg, '<svg xmlns="http://www.w3.org/2000/svg"/>', 'utf8')
      await writeFile(smartphonePng, 'PNG', 'utf8')
      await writeFile(modernSvg, '<svg xmlns="http://www.w3.org/2000/svg"/>', 'utf8')
      await writeFile(modernPng, 'PNG', 'utf8')
      await writeFile(
        manifestPath,
        JSON.stringify({
          pack: 'test-animals-legacy',
          name: 'Test animals legacy',
          category: 'animals',
          version: '1',
          groups: [
            { id: 'farm', name: 'Farm', count: 1 },
            { id: 'wild', name: 'Wild', count: 0 },
          ],
          items: [
            {
              id: 'smartphone',
              name: 'Smartphone',
              category: 'objects',
              svg: 'smartphone.svg',
              png: 'smartphone.png',
              width: 100,
              height: 80,
              legacy: true,
            },
            {
              id: 'animal-cow',
              name: 'Cow',
              category: 'farm',
              svg: 'assets/modem.svg',
              png: 'assets/modem.png',
              width: 100,
              height: 80,
              group: 'farm',
              groupName: 'Farm',
            },
          ],
        }),
        'utf8',
      )
      clearStoryflowCatalogCaches()
      const list = (await storyflowCatalogListResponse('animals')) as StoryflowVisualCatalogListResponse
      assert.equal(list.items.length, 2)
      const legacy = resolveStoryflowCatalogVisualListItem(list.items, 'smartphone')
      assert.ok(legacy)
      assert.equal(legacy!.legacy, true)
      assert.equal(legacy!.svgUrl, '/api/storyflow/catalog/animals/smartphone/file?format=svg')
      assert.equal(legacy!.pngUrl, '/api/storyflow/catalog/animals/smartphone/file?format=png')
      assert.equal(list.groups?.find((g) => g.id === 'farm')?.count, 1)
      assert.equal(filterCatalogPickerItems(list.items).map((row) => row.id).join(','), 'animal-cow')
    } finally {
      clearStoryflowCatalogCaches()
      await writeFile(manifestPath, manifestBackup, 'utf8')
      await rm(smartphoneSvg, { force: true })
      await rm(smartphonePng, { force: true })
      await rm(modernSvg, { force: true })
      await rm(modernPng, { force: true })
    }
  })

  it('includes legacy characters in list and resolves alex-neutral urls', async () => {
    clearStoryflowCatalogCaches()
    const packRoot = storyflowCatalogPackRoot('characters')
    const manifestPath = path.join(packRoot, 'manifest.json')
    const manifestBackup = await readFile(manifestPath, 'utf8')
    const alexSvg = path.join(packRoot, 'alex-neutral.svg')
    const alexPng = path.join(packRoot, 'alex-neutral.png')
    try {
      await writeFile(alexSvg, '<svg xmlns="http://www.w3.org/2000/svg"/>', 'utf8')
      await writeFile(alexPng, 'PNG', 'utf8')
      await writeFile(
        manifestPath,
        JSON.stringify({
          pack: 'test-characters-legacy',
          name: 'Test characters legacy',
          category: 'characters',
          version: '1',
          groups: [{ id: 'humaaans', name: 'Humaaans', count: 1 }],
          items: [
            {
              id: 'alex-neutral',
              name: 'Alex neutral',
              category: 'characters',
              svg: 'alex-neutral.svg',
              png: 'alex-neutral.png',
              width: 100,
              height: 80,
              characterId: 'alex',
              pose: 'neutral',
              legacy: true,
            },
            {
              id: 'maya-smiling',
              name: 'Maya smiling',
              category: 'characters',
              svg: 'alex-neutral.svg',
              png: 'alex-neutral.png',
              width: 100,
              height: 80,
              characterId: 'maya',
              pose: 'smiling',
              group: 'humaaans',
              groupName: 'Humaaans',
            },
          ],
        }),
        'utf8',
      )
      clearStoryflowCatalogCaches()
      const list = (await storyflowCatalogListResponse('characters')) as StoryflowVisualCatalogListResponse
      const alex = resolveStoryflowCatalogVisualListItem(list.items, 'alex-neutral')
      assert.ok(alex)
      assert.equal(alex!.legacy, true)
      assert.equal(alex!.svgUrl, '/api/storyflow/catalog/characters/alex-neutral/file?format=svg')
      assert.equal(list.groups?.find((g) => g.id === 'humaaans')?.count, 1)
      assert.equal(filterCatalogPickerItems(list.items).length, 1)
    } finally {
      clearStoryflowCatalogCaches()
      await writeFile(manifestPath, manifestBackup, 'utf8')
      await rm(alexSvg, { force: true })
      await rm(alexPng, { force: true })
    }
  })
})