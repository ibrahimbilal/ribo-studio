import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { defaultElementAnimation } from './storyflowAnimation'
import { createStoryflowEffectElement } from './storyflowElements'
import { moveAssetRefs, syncAssetRefs } from './storyflowAssets'
import { alignElementCenterHorizontal, clampElementGeometry } from './storyflowLayout'
import {
  addElement,
  addScene,
  assetIdsInDocument,
  createDefaultTextElement,
  createStoryflowAnimalElement,
  createStoryflowDocument,
  createImageElement,
  createVideoElement,
  deleteElement,
  normalizeStoryflowDocument,
  videoElementClipEndTime,
  deleteScene,
  duplicateElement,
  duplicateScene,
  moveElementLayer,
  nextZIndexForEffect,
  parseStoryflowDocument,
  reorderScenes,
  setSceneDuration,
  STORYFLOW_MAX_SCENES,
  STORYFLOW_PORTRAIT_HEIGHT,
  STORYFLOW_PORTRAIT_WIDTH,
  storyflowAspectRatioFromExport,
} from './storyflowProject'

describe('storyflow document', () => {
  it('rejects invalid payloads', () => {
    assert.equal(parseStoryflowDocument(null), null)
    assert.equal(parseStoryflowDocument({ version: 2 }), null)
  })

  it('round-trips portrait export size', () => {
    const doc = createStoryflowDocument()
    doc.export.width = STORYFLOW_PORTRAIT_WIDTH
    doc.export.height = STORYFLOW_PORTRAIT_HEIGHT
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.ok(parsed)
    assert.equal(parsed!.export.width, STORYFLOW_PORTRAIT_WIDTH)
    assert.equal(parsed!.export.height, STORYFLOW_PORTRAIT_HEIGHT)
  })

  it('round-trips square export size and aspect detection', () => {
    const doc = createStoryflowDocument()
    doc.export.width = 1080
    doc.export.height = 1080
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.ok(parsed)
    assert.equal(storyflowAspectRatioFromExport(parsed!.export), '1:1')
  })

  it('round-trips ultrawide export size and aspect detection', () => {
    const doc = createStoryflowDocument()
    doc.export.width = 2560
    doc.export.height = 1080
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.ok(parsed)
    assert.equal(storyflowAspectRatioFromExport(parsed!.export), '21:9')
  })

  it('round-trips a project', () => {
    const doc = createStoryflowDocument('Demo')
    const scene = addScene(doc, 'Intro')
    assert.ok(scene)
    const text = createDefaultTextElement(doc.scenes.find((s) => s.id === doc.activeSceneId)!)
    addElement(activeSceneOf(doc), text)
    const image = createImageElement(activeSceneOf(doc), 'asset-1', 800, 600)
    assert.ok(image)
    addElement(activeSceneOf(doc), image!)
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.ok(parsed)
    assert.equal(parsed!.name, 'Demo')
    assert.equal(parsed!.scenes.length, 2)
    assert.deepEqual(assetIdsInDocument(parsed!).sort(), ['asset-1'])
  })

  it('scene duplicate delete reorder', () => {
    const doc = createStoryflowDocument()
    const firstId = doc.scenes[0]!.id
    addScene(doc, 'B')
    const dup = duplicateScene(doc, firstId)
    assert.ok(dup)
    assert.equal(doc.scenes.length, 3)
    reorderScenes(doc, 2, 0)
    assert.equal(doc.scenes[0]!.id, dup!.id)
    assert.equal(deleteScene(doc, dup!.id), true)
    const remaining = doc.scenes[0]!.id
    assert.equal(deleteScene(doc, remaining), true)
    assert.equal(doc.scenes.length, 1)
    assert.equal(deleteScene(doc, doc.scenes[0]!.id), false)
  })

  it('element z-order and duplicate', () => {
    const doc = createStoryflowDocument()
    const scene = activeSceneOf(doc)
    const a = createDefaultTextElement(scene)
    const b = createDefaultTextElement(scene)
    addElement(scene, a)
    addElement(scene, b)
    moveElementLayer(scene, a.id, 'up')
    const copy = duplicateElement(scene, a.id)
    assert.ok(copy)
    assert.equal(deleteElement(scene, copy!.id), true)
    setSceneDuration(scene, 12)
    for (const el of scene.elements) {
      assert.equal(el.endTime, 12)
    }
  })

  it('keeps effects above newly added content by default', () => {
    const doc = createStoryflowDocument()
    const scene = activeSceneOf(doc)
    const effect = createStoryflowEffectElement({
      id: 'fx-1',
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      rotation: 0,
      opacity: 1,
      zIndex: nextZIndexForEffect(scene),
      startTime: 0,
      endTime: scene.durationSec,
      animation: defaultElementAnimation(),
    })
    addElement(scene, effect)
    const text = createDefaultTextElement(scene)
    const image = createImageElement(scene, 'asset-1', 800, 600)
    addElement(scene, text)
    addElement(scene, image!)
    assert.ok(effect.zIndex > text.zIndex)
    assert.ok(effect.zIndex > image!.zIndex)
    assert.ok(text.zIndex >= 0)
    assert.ok(image!.zIndex >= 0)
  })

  it('repairs negative z-index from older effect stacking on normalize', () => {
    const doc = createStoryflowDocument()
    const scene = activeSceneOf(doc)
    const effect = createStoryflowEffectElement({
      id: 'fx-1',
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      rotation: 0,
      opacity: 1,
      zIndex: 0,
      startTime: 0,
      endTime: scene.durationSec,
      animation: defaultElementAnimation(),
    })
    const text = createDefaultTextElement(scene)
    text.zIndex = -1
    addElement(scene, effect)
    addElement(scene, text)
    normalizeStoryflowDocument(doc)
    assert.ok(scene.elements.every((el) => el.zIndex >= 0))
    const fx = scene.elements.find((el) => el.id === effect.id)!
    const copy = scene.elements.find((el) => el.id === text.id)!
    assert.ok(fx.zIndex > copy.zIndex)
  })

  it('scene cap', () => {
    const doc = createStoryflowDocument()
    while (doc.scenes.length < STORYFLOW_MAX_SCENES) {
      assert.ok(addScene(doc, `S${doc.scenes.length}`))
    }
    assert.equal(addScene(doc, 'overflow'), null)
  })

  it('round-trips element animation config', () => {
    const doc = createStoryflowDocument()
    const scene = activeSceneOf(doc)
    const text = createDefaultTextElement(scene)
    text.animation.entrance.enabled = true
    text.animation.entrance.presetId = 'slideInUp'
    text.animation.entrance.durationSec = 0.5
    addElement(scene, text)
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.ok(parsed)
    const el = parsed!.scenes[0]!.elements[0]!
    assert.equal(el.animation.entrance.enabled, true)
    assert.equal(el.animation.entrance.presetId, 'slideInUp')
    assert.equal(el.animation.entrance.durationSec, 0.5)
  })

  it('limits video timeline clips to source duration', () => {
    const doc = createStoryflowDocument()
    const scene = activeSceneOf(doc)
    scene.durationSec = 10
    const el = createVideoElement(scene, 'asset-1', 1920, 1080, 6)
    assert.ok(el)
    assert.equal(el!.endTime, 6)
    assert.equal(videoElementClipEndTime(10, 6, 0), 6)
    scene.elements.push(el!)
    normalizeStoryflowDocument(doc)
    el!.endTime = 10
    normalizeStoryflowDocument(doc)
    assert.equal(el!.endTime, 6)
    setSceneDuration(scene, 12)
    assert.equal(el!.endTime, 6)
  })

  it('migrates legacy object elements to animal on parse and normalize', () => {
    const doc = createStoryflowDocument()
    const scene = activeSceneOf(doc)
    const animation = createDefaultTextElement(scene).animation
    const legacyOnDisk = {
      id: 'legacy-animal',
      kind: 'object',
      x: 40,
      y: 40,
      width: 200,
      height: 200,
      rotation: 0,
      opacity: 1,
      zIndex: 1,
      startTime: 0,
      endTime: scene.durationSec,
      animation,
      catalogId: 'cow',
      flipX: false,
      flipY: false,
      fit: 'contain',
      accentColor: '#3b82f6',
      alignH: 'center',
      alignV: 'center',
      shadow: { enabled: false, blur: 8, offsetY: 4, color: '#00000040' },
      outlineColor: '#000000',
    }
    const roundTrip = parseStoryflowDocument(
      JSON.parse(
        JSON.stringify({
          ...doc,
          scenes: [{ ...scene, elements: [legacyOnDisk] }],
        }),
      ),
    )
    assert.ok(roundTrip)
    assert.equal(roundTrip!.scenes[0]!.elements[0]?.kind, 'animal')

    const liveDoc = createStoryflowDocument()
    const liveScene = activeSceneOf(liveDoc)
    liveScene.elements.push({ ...legacyOnDisk, id: 'legacy-in-memory' } as never)
    normalizeStoryflowDocument(liveDoc)
    assert.equal(liveDoc.scenes[0]!.elements.find((el) => el.id === 'legacy-in-memory')?.kind, 'animal')
  })
})

describe('storyflow assets', () => {
  it('sync and move refs', () => {
    const assets = [{ id: 'a', refs: ['p1'] }]
    const sync = syncAssetRefs(assets, 'p1', ['a', 'missing'])
    assert.deepEqual(sync.removed, [])
    assert.ok(sync.assets[0]!.refs.includes('p1'))
    const moved = moveAssetRefs([{ id: 'a', refs: ['pending'] }], 'pending', 'p2')
    assert.deepEqual(moved.assets[0]!.refs, ['p2'])
  })
})

describe('storyflow layout', () => {
  it('clamps geometry inside canvas', () => {
    const g = clampElementGeometry(-10, 2000, 5000, 100, 1920, 1080)
    assert.equal(g.x, 0)
    assert.ok(g.width <= 1920)
    assert.equal(alignElementCenterHorizontal(200, 1920), 860)
  })
})

function activeSceneOf(doc: ReturnType<typeof createStoryflowDocument>) {
  return doc.scenes.find((s) => s.id === doc.activeSceneId)!
}