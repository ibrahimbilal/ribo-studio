import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { describe, it, before } from 'node:test'
import {
  resolveStoryflowCatalogVisualListItem,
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
import { groupCharacterCatalogItemsByCharacterId } from '../../shared/storyflowCharacterCatalogCharacterId'
import { filterCatalogItemsByPose } from '../../shared/storyflowCharacterCatalogPose'
import {
  expectedOpenPeepsPeopleCharacterNames,
  sortCharacterCatalogListItems,
  storyflowPeoplePoseDisplayLabel,
} from '../../shared/storyflowCharacterCatalogSort'
import { filterCatalogPickerItems } from '../../shared/storyflowCatalogStyleGroups'
import { compareCharacterCatalogPickerRows } from '../../client/src/apps/storyflow-studio/lib/storyflowCharacterCatalogPicker'

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const VISIBLE_CHARACTER_GROUP_ORDER = ['open-peeps-characters', 'open-peeps'] as const

const OPEN_PEEP_COLOR_SAMPLE_ID = 'open-peeps-standing-1'
const OPEN_PEEP_CHARACTER_SAMPLE_ID = 'open-peeps-char-maya-standing'

const REMOVED_CATALOG_IDS = {
  characters: ['alex-neutral', 'humaaans-standing-1'] as const,
  animals: ['smartphone', 'laptop', 'clock'] as const,
}

const OBJECT_GROUP_ORDER = ['farm', 'pets', 'wild', 'sea', 'birds', 'small'] as const

const OBJECT_GROUP_SAMPLE_IDS: Record<(typeof OBJECT_GROUP_ORDER)[number], string> = {
  farm: 'animal-cow',
  pets: 'animal-cat',
  wild: 'animal-bear',
  sea: 'animal-walrus',
  birds: 'animal-owl',
  small: 'animal-mouse',
}

async function assertValidSvgPngOnDisk(svgPath: string, pngPath: string, label: string): Promise<void> {
  const svgStat = await stat(svgPath)
  const pngStat = await stat(pngPath)
  assert.ok(svgStat.isFile(), `${label} svg exists`)
  assert.ok(pngStat.isFile(), `${label} png exists`)
  assert.ok(pngStat.size > 100, `${label} png non-trivial`)
  const svgText = await readFile(svgPath, 'utf8')
  const trimmed = svgText.trimStart()
  assert.ok(trimmed.startsWith('<svg') || trimmed.startsWith('<?xml'), `${label} valid svg`)
  const pngHead = await readFile(pngPath, { encoding: null, flag: 'r' }).then((buf) => buf.subarray(0, 8))
  assert.ok(pngHead.equals(PNG_SIGNATURE), `${label} valid png`)
}

describe('storyflow bundled starter packs', () => {
  before(() => {
    clearStoryflowCatalogCaches()
  })

  it('bundled production catalog has no legacy rows and removed ids are missing', async () => {
    const characters = await storyflowCatalogListResponse('characters')
    const animals = await storyflowCatalogListResponse('animals')
    assert.equal(characters.kind, 'characters')
    assert.equal(animals.kind, 'animals')
    assert.equal(characters.items.length, 112)
    assert.equal(animals.items.length, 42)
    assert.equal(
      characters.items.some((row) => row.legacy === true),
      false,
    )
    assert.equal(
      animals.items.some((row) => row.legacy === true),
      false,
    )

    for (const id of REMOVED_CATALOG_IDS.characters) {
      assert.equal(resolveStoryflowCatalogVisualListItem(characters.items, id), null)
      assert.equal(await listStoryflowCatalogItemFile('characters', id, { format: 'svg' }), null)
    }
    for (const id of REMOVED_CATALOG_IDS.animals) {
      assert.equal(resolveStoryflowCatalogVisualListItem(animals.items, id), null)
      assert.equal(await listStoryflowCatalogItemFile('animals', id, { format: 'svg' }), null)
    }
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

  it('bundled characters catalog has Open Peeps Characters and People packs with valid assets on disk', async () => {
    const list = await storyflowCatalogListResponse('characters')
    assert.equal(list.kind, 'characters')
    assert.ok(list.pack, 'characters pack metadata should load')
    assert.equal(list.license, 'CC0')
    assert.equal(list.items.length, 112)

    assert.ok(list.groups?.length, 'characters list should include groups')
    assert.deepEqual(
      list.groups!.map((group) => group.id),
      [...VISIBLE_CHARACTER_GROUP_ORDER],
    )
    assert.deepEqual(
      list.groups!.map((group) => group.name),
      ['Characters', 'People'],
    )
    const groupCounts = Object.fromEntries(list.groups!.map((group) => [group.id, group.count]))
    assert.equal(groupCounts['open-peeps-characters'], 72)
    assert.equal(groupCounts['open-peeps'], 40)
    assert.equal(filterCatalogPickerItems(list.items).length, 112)

    assert.ok(list.poses?.length, 'characters list should include pose counts')
    assert.deepEqual(
      list.poses!.map((pose) => pose.id),
      ['standing', 'walking', 'sitting', 'pointing', 'gesturing', 'arms-crossed', 'dancing'],
    )
    const poseCounts = Object.fromEntries(list.poses!.map((pose) => [pose.id, pose.count]))
    assert.equal(poseCounts.standing, 29)
    assert.equal(poseCounts.walking, 15)
    assert.equal(poseCounts.sitting, 25)
    assert.equal(poseCounts.pointing, 14)
    assert.equal(poseCounts.gesturing, 12)
    assert.equal(poseCounts['arms-crossed'], 14)
    assert.equal(poseCounts.dancing, 3)
    assert.equal(filterCatalogItemsByPose(list.items, 'gesturing').length, 12)

    const byCharacter = groupCharacterCatalogItemsByCharacterId(list.items)
    const multiPose = byCharacter.filter((group) => group.items.length > 1)
    const singletons = byCharacter.filter((group) => group.items.length === 1)
    assert.equal(multiPose.length, 12)
    assert.equal(singletons.length, 40)
    for (const group of multiPose) {
      assert.equal(group.items.length, 6)
      assert.match(group.characterId, /^open-peeps-char-/)
    }

    const pack = (await loadStoryflowVisualPack('characters')) as StoryflowPhotyCharactersManifest | null
    assert.ok(pack)
    assert.equal(pack!.items.length, 112)

    const packRoot = storyflowCatalogPackRoot('characters')
    const peopleItems = pack!.items.filter((item) => item.group === 'open-peeps')
    const characterItems = pack!.items.filter((item) => item.group === 'open-peeps-characters')
    assert.equal(peopleItems.length, 40)
    assert.equal(characterItems.length, 72)

    for (const item of peopleItems) {
      const pose = item.pose?.trim()
      assert.ok(pose, `${item.id} should declare pose`)
      const poseLabel = storyflowPeoplePoseDisplayLabel(pose!)
      assert.ok(
        item.characterName?.startsWith(`${poseLabel} `),
        `${item.id} characterName ${item.characterName} should start with ${poseLabel}`,
      )
      assert.match(item.svg!, /^open-peeps-color\//)
      assert.match(item.png!, /^open-peeps-color\//)
      const listRow: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === item.id)
      assert.ok(listRow)
      assert.equal(listRow!.group, 'open-peeps')
      assert.equal(listRow!.groupName, 'People')
      const svg = await listStoryflowCatalogItemFile('characters', item.id, { format: 'svg' })
      const png = await listStoryflowCatalogItemFile('characters', item.id, { format: 'png' })
      assert.ok(svg && png)
      await assertValidSvgPngOnDisk(svg!.filePath, png!.filePath, item.id)
      assert.ok(svg!.filePath.startsWith(path.join(packRoot, 'open-peeps-color') + path.sep))
    }

    for (const item of characterItems) {
      assert.match(item.svg!, /^open-peeps-characters\//)
      assert.match(item.png!, /^open-peeps-characters\//)
      assert.ok(item.characterId?.startsWith('open-peeps-char-'))
      const listRow: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === item.id)
      assert.ok(listRow)
      assert.equal(listRow!.group, 'open-peeps-characters')
      assert.equal(listRow!.groupName, 'Characters')
      const svg = await listStoryflowCatalogItemFile('characters', item.id, { format: 'svg' })
      const png = await listStoryflowCatalogItemFile('characters', item.id, { format: 'png' })
      assert.ok(svg && png)
      await assertValidSvgPngOnDisk(svg!.filePath, png!.filePath, item.id)
      assert.ok(svg!.filePath.startsWith(path.join(packRoot, 'open-peeps-characters') + path.sep))
    }

    assert.ok(list.items.find((row) => row.id === OPEN_PEEP_COLOR_SAMPLE_ID))
    assert.ok(list.items.find((row) => row.id === OPEN_PEEP_CHARACTER_SAMPLE_ID))

    const peopleNames = list.items
      .filter((row) => row.group === 'open-peeps')
      .map((row) => row.characterName)
    assert.deepEqual(peopleNames, expectedOpenPeepsPeopleCharacterNames())

    const sortedPeopleNames = sortCharacterCatalogListItems(list.items)
      .filter((row) => row.group === 'open-peeps')
      .map((row) => row.characterName)
    assert.deepEqual(sortedPeopleNames, expectedOpenPeepsPeopleCharacterNames())

    const characterRows = list.items.filter((row) => row.group === 'open-peeps-characters')
    const characterIdsFromList = characterRows.map((row) => row.id)
    const characterIdsPickerOrder = [...characterRows]
      .sort(compareCharacterCatalogPickerRows)
      .map((row) => row.id)
    assert.deepEqual(characterIdsFromList, characterIdsPickerOrder)

    const invalid = resolveCatalogFileFormatQuery('characters', 'jpg')
    assert.equal(invalid.ok, false)
    if (!invalid.ok) assert.equal(invalid.status, 400)
  })

  it('bundled animals catalog has 42 CC0 animals across six groups with valid assets on disk', async () => {
    const list = await storyflowCatalogListResponse('animals')
    assert.equal(list.kind, 'animals')
    assert.ok(list.pack, 'animals pack metadata should load')
    assert.equal(list.license, 'CC0')
    assert.ok(typeof list.style === 'string', 'animals pack style should be a string')
    assert.match(list.style, /openclipart/i)
    assert.equal(list.items.length, 42)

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
    assert.equal(pack!.items.length, 42)

    const packRoot = storyflowCatalogPackRoot('animals')
    for (const item of pack!.items) {
      assert.ok(item.svg, `${item.id} should declare svg`)
      assert.ok(item.png, `${item.id} should declare png`)
      assert.match(item.id, /^animal-/, `${item.id} should be an animal id`)

      const listRow: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === item.id)
      assert.ok(listRow, `list row for ${item.id}`)
      assert.ok(listRow!.animalId, `${item.id} should include animalId`)
      assert.ok(listRow!.group, `${item.id} should include group`)
      assert.equal(listRow.svgUrl, storyflowCatalogItemFilePath('animals', item.id, 'svg'))
      assert.equal(listRow.pngUrl, storyflowCatalogItemFilePath('animals', item.id, 'png'))

      const svg = await listStoryflowCatalogItemFile('animals', item.id, { format: 'svg' })
      const png = await listStoryflowCatalogItemFile('animals', item.id, { format: 'png' })
      assert.ok(svg, `svg file for ${item.id}`)
      assert.ok(png, `png file for ${item.id}`)
      await assertValidSvgPngOnDisk(svg!.filePath, png!.filePath, item.id)
      const rel = path.relative(packRoot, svg!.filePath)
      assert.ok(!rel.startsWith('..') && !path.isAbsolute(rel))
    }

    for (const groupId of OBJECT_GROUP_ORDER) {
      const sampleId = OBJECT_GROUP_SAMPLE_IDS[groupId]
      const sample: StoryflowCatalogVisualListItem | undefined = list.items.find((row) => row.id === sampleId)
      assert.ok(sample, `sample item ${sampleId} for group ${groupId}`)
      assert.equal(sample!.group, groupId)
    }

    const invalid = resolveCatalogFileFormatQuery('animals', 'jpg')
    assert.equal(invalid.ok, false)
    if (!invalid.ok) assert.equal(invalid.status, 400)
  })
})