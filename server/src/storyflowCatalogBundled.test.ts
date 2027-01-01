import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { describe, it, before } from 'node:test'
import {
  storyflowCatalogItemFilePath,
  storyflowCatalogSoundFxFilePath,
  type StoryflowCatalogVisualListItem,
  type StoryflowPhotyCharactersManifest,
  type StoryflowPhotyAnimalsManifest,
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
  storyflowCatalogPackRoot,
} from './storyflowCatalog'

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const BUNDLED_LEGACY_VISUAL_FILES: Array<{ kind: 'animals' | 'characters'; baseName: string }> = [
  { kind: 'animals', baseName: 'smartphone' },
  { kind: 'animals', baseName: 'laptop' },
  { kind: 'characters', baseName: 'alex-neutral' },
]

async function assertBundledLegacyVisualFile(
  kind: 'animals' | 'characters',
  ext: 'svg' | 'png',
  baseName: string,
): Promise<void> {
  const filePath = path.join(storyflowCatalogPackRoot(kind), `${baseName}.${ext}`)
  const fileStat = await stat(filePath)
  assert.ok(fileStat.isFile(), `${filePath} should exist`)
  if (ext === 'png') {
    assert.ok(fileStat.size > 100, `${filePath} should be a non-trivial PNG`)
    const head = await readFile(filePath, { encoding: null, flag: 'r' }).then((buf) => buf.subarray(0, 8))
    assert.ok(head.equals(PNG_SIGNATURE), `${filePath} should have PNG signature`)
    return
  }
  const text = await readFile(filePath, 'utf8')
  const trimmed = text.trimStart()
  assert.ok(trimmed.startsWith('<svg') || trimmed.startsWith('<?xml'), `${filePath} should be SVG markup`)
  assert.ok(text.length > 200, `${filePath} should be a non-trivial SVG`)
}

const CHARACTER_GROUP_ORDER = [
  'humaaans',
  'open-peeps',
  'open-doodles',
  'lorelei',
  'notionists',
] as const

const CHARACTER_GROUP_SAMPLE_IDS: Record<(typeof CHARACTER_GROUP_ORDER)[number], string> = {
  humaaans: 'humaaans-standing-1',
  'open-peeps': 'peep-liam-smiling',
  'open-doodles': 'doodle-reading',
  lorelei: 'lorelei-nora-happy',
  notionists: 'notionist-sam-neutral',
}

const LEGACY_CHARACTER_IDS = [
  'alex-neutral',
  'maya-happy',
] as const

describe('storyflow bundled starter packs', () => {
  before(() => {
    clearStoryflowCatalogCaches()
  })

  it('bundled legacy visual assets on disk are intact (smartphone, laptop, alex-neutral)', async () => {
    for (const { kind, baseName } of BUNDLED_LEGACY_VISUAL_FILES) {
      await assertBundledLegacyVisualFile(kind, 'svg', baseName)
      await assertBundledLegacyVisualFile(kind, 'png', baseName)
    }
    for (const legacyId of ['smartphone', 'laptop'] as const) {
      const svg = await listStoryflowCatalogItemFile('animals', legacyId, { format: 'svg' })
      const png = await listStoryflowCatalogItemFile('animals', legacyId, { format: 'png' })
      assert.ok(svg, `bundled svg for animals/${legacyId}`)
      assert.ok(png, `bundled png for animals/${legacyId}`)
    }
    const alexSvg = await listStoryflowCatalogItemFile('characters', 'alex-neutral', { format: 'svg' })
    const alexPng = await listStoryflowCatalogItemFile('characters', 'alex-neutral', { format: 'png' })
    assert.ok(alexSvg, 'bundled svg for characters/alex-neutral')
    assert.ok(alexPng, 'bundled png for characters/alex-neutral')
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

  it('bundled characters catalog has 56 listable poses across five style groups', async () => {
    const list = await storyflowCatalogListResponse('characters')
    assert.equal(list.kind, 'characters')
    assert.ok(list.pack, 'characters pack metadata should load')
    assert.equal(list.license, 'CC0')
    assert.equal(list.items.length, 66)

    assert.ok(list.groups?.length, 'characters list should include groups')
    assert.deepEqual(
      list.groups!.map((group) => group.id),
      [...CHARACTER_GROUP_ORDER],
    )
    const groupCounts = Object.fromEntries(list.groups!.map((group) => [group.id, group.count]))
    assert.equal(groupCounts.humaaans, 10)
    assert.equal(groupCounts['open-peeps'], 12)
    assert.equal(groupCounts['open-doodles'], 10)
    assert.equal(groupCounts.lorelei, 12)
    assert.equal(groupCounts.notionists, 12)

    const pack = (await loadStoryflowVisualPack('characters')) as StoryflowPhotyCharactersManifest | null
    assert.ok(pack)
    assert.equal(pack!.items.length, 66, 'manifest retains legacy Alex/Maya rows for file serving')
    assert.equal(pack!.items.filter((row) => row.legacy).length, 10)

    for (const legacyId of LEGACY_CHARACTER_IDS) {
      const legacyRow: StoryflowCatalogVisualListItem | undefined = list.items.find(
        (row) => row.id === legacyId,
      )
      assert.ok(legacyRow, `${legacyId} should be in catalog list for project resolution`)
      assert.equal(legacyRow!.legacy, true, `${legacyId} should be flagged legacy`)
      assert.equal(legacyRow!.svgUrl, storyflowCatalogItemFilePath('characters', legacyId, 'svg'))
      assert.equal(legacyRow!.pngUrl, storyflowCatalogItemFilePath('characters', legacyId, 'png'))
    }

    const listIds = new Set(list.items.map((row) => row.id))
    for (const item of pack!.items.filter((row) => !row.legacy)) {
      assert.ok(item.svg, `${item.id} should declare svg`)
      assert.ok(item.png, `${item.id} should declare png`)
      assert.ok(listIds.has(item.id), `list includes ${item.id}`)

      const listRow: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === item.id)
      assert.ok(listRow, `list row for ${item.id}`)
      assert.ok(listRow!.group, `${item.id} should include group`)
      assert.ok(listRow!.groupName, `${item.id} should include groupName`)
      assert.equal(listRow!.svgUrl, storyflowCatalogItemFilePath('characters', item.id, 'svg'))
      assert.equal(listRow!.pngUrl, storyflowCatalogItemFilePath('characters', item.id, 'png'))

      const svg = await listStoryflowCatalogItemFile('characters', item.id, { format: 'svg' })
      const png = await listStoryflowCatalogItemFile('characters', item.id, { format: 'png' })
      assert.ok(svg, `svg file for ${item.id}`)
      assert.ok(png, `png file for ${item.id}`)
      assert.equal(svg!.mimeType, mimeTypeForCatalogVisualFormat('svg'))
      assert.equal(png!.mimeType, mimeTypeForCatalogVisualFormat('png'))
    }

    for (const groupId of CHARACTER_GROUP_ORDER) {
      const sampleId = CHARACTER_GROUP_SAMPLE_IDS[groupId]
      const sample: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === sampleId)
      assert.ok(sample, `sample item ${sampleId} for group ${groupId}`)
      assert.equal(sample!.group, groupId)
      const svg = await listStoryflowCatalogItemFile('characters', sampleId, { format: 'svg' })
      const png = await listStoryflowCatalogItemFile('characters', sampleId, { format: 'png' })
      assert.ok(svg?.filePath.endsWith('.svg'), `svg for ${sampleId}`)
      assert.ok(png?.filePath.endsWith('.png'), `png for ${sampleId}`)
    }

    const unknown = await listStoryflowCatalogItemFile('characters', 'no-such-character', { format: 'svg' })
    assert.equal(unknown, null)

    const invalid = resolveCatalogFileFormatQuery('characters', 'jpg')
    assert.equal(invalid.ok, false)
    if (!invalid.ok) assert.equal(invalid.status, 400)
  })

  const OBJECT_GROUP_ORDER = ['farm', 'pets', 'wild', 'sea', 'birds', 'small'] as const

  const OBJECT_GROUP_SAMPLE_IDS: Record<(typeof OBJECT_GROUP_ORDER)[number], string> = {
    farm: 'animal-cow',
    pets: 'animal-cat',
    wild: 'animal-bear',
    sea: 'animal-walrus',
    birds: 'animal-owl',
    small: 'animal-mouse',
  }

  const LEGACY_OBJECT_IDS = [
    'laptop',
    'smartphone',
    'clock',
  ] as const

  it('bundled animals catalog has 42 CC0 animals across six groups with legacy props hidden', async () => {
    const list = await storyflowCatalogListResponse('animals')
    assert.equal(list.kind, 'animals')
    assert.ok(list.pack, 'animals pack metadata should load')
    assert.equal(list.license, 'CC0')
    assert.ok(typeof list.style === 'string', 'animals pack style should be a string')
    assert.match(list.style, /openclipart/i)
    assert.equal(list.items.length, 54)

    assert.ok(list.groups?.length, 'animals list should include groups')
    assert.deepEqual(
      list.groups!.map((group) => group.id),
      [...OBJECT_GROUP_ORDER],
    )
    const groupCounts = Object.fromEntries(list.groups!.map((group) => [group.id, group.count]))
    assert.equal(groupCounts.farm, 5)
    assert.equal(groupCounts.pets, 4)
    assert.equal(groupCounts.wild, 18)
    assert.equal(groupCounts.sea, 5)
    assert.equal(groupCounts.birds, 5)
    assert.equal(groupCounts.small, 5)

    const pack = (await loadStoryflowVisualPack('animals')) as StoryflowPhotyAnimalsManifest | null
    assert.ok(pack)
    assert.equal(pack!.license, 'CC0')
    assert.equal(pack!.items.length, 54, 'manifest retains legacy explainer props for file serving')
    assert.equal(pack!.items.filter((row) => row.legacy).length, 12)

    for (const legacyId of LEGACY_OBJECT_IDS) {
      const legacyRow: StoryflowCatalogVisualListItem | undefined = list.items.find(
        (row) => row.id === legacyId,
      )
      assert.ok(legacyRow, `${legacyId} should be in catalog list for project resolution`)
      assert.equal(legacyRow!.legacy, true, `${legacyId} should be flagged legacy`)
      assert.equal(legacyRow!.svgUrl, storyflowCatalogItemFilePath('animals', legacyId, 'svg'))
      assert.equal(legacyRow!.pngUrl, storyflowCatalogItemFilePath('animals', legacyId, 'png'))
    }

    const listIds = new Set(list.items.map((row) => row.id))
    for (const item of pack!.items.filter((row) => !row.legacy)) {
      assert.ok(item.svg, `${item.id} should declare svg`)
      assert.ok(item.png, `${item.id} should declare png`)
      assert.ok(listIds.has(item.id), `list includes ${item.id}`)

      const listRow: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === item.id)
      assert.ok(listRow, `list row for ${item.id}`)
      assert.ok(listRow!.animalId, `${item.id} should include animalId`)
      assert.ok(listRow!.animalName, `${item.id} should include animalName`)
      assert.ok(listRow!.group, `${item.id} should include group`)
      assert.ok(listRow!.groupName, `${item.id} should include groupName`)
      assert.equal(listRow!.accentAttribute, undefined, `${item.id} should not expose accent recolor hooks`)
      assert.equal(listRow.svgUrl, storyflowCatalogItemFilePath('animals', item.id, 'svg'))
      assert.equal(listRow.pngUrl, storyflowCatalogItemFilePath('animals', item.id, 'png'))

      const svg = await listStoryflowCatalogItemFile('animals', item.id, { format: 'svg' })
      const png = await listStoryflowCatalogItemFile('animals', item.id, { format: 'png' })
      assert.ok(svg, `svg file for ${item.id}`)
      assert.ok(png, `png file for ${item.id}`)
      assert.equal(svg!.mimeType, mimeTypeForCatalogVisualFormat('svg'))
      assert.equal(png!.mimeType, mimeTypeForCatalogVisualFormat('png'))
    }

    for (const groupId of OBJECT_GROUP_ORDER) {
      const sampleId = OBJECT_GROUP_SAMPLE_IDS[groupId]
      const sample: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === sampleId)
      assert.ok(sample, `sample item ${sampleId} for group ${groupId}`)
      assert.equal(sample!.group, groupId)
      const svg = await listStoryflowCatalogItemFile('animals', sampleId, { format: 'svg' })
      const png = await listStoryflowCatalogItemFile('animals', sampleId, { format: 'png' })
      assert.ok(svg?.filePath.endsWith('.svg'), `svg for ${sampleId}`)
      assert.ok(png?.filePath.endsWith('.png'), `png for ${sampleId}`)
    }

    const invalid = resolveCatalogFileFormatQuery('animals', 'jpg')
    assert.equal(invalid.ok, false)
    if (!invalid.ok) assert.equal(invalid.status, 400)
  })
})