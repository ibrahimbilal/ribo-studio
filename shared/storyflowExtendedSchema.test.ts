import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { storyflowAudioMixSegments } from './storyflowAudioMix'
import { resolveStoryflowSoundFxGlobalStartSec } from './storyflowAudioTimeline'
import { parseStoryflowSoundFxKitManifest } from './storyflowCatalogParse'
import {
  addElement,
  assetIdsInDocument,
  createDefaultTextElement,
  createStoryflowDocument,
  parseStoryflowDocument,
} from './storyflowProject'
import { defaultStoryflowSoundFxClip, soundFxClipAudioKey } from './storyflowSoundFx'
import { audioAssetIdsInDocument } from './storyflowVoiceover'

const LEGACY_DOC = {
  version: 2,
  id: 'legacy-1',
  name: 'Legacy',
  scenes: [
    {
      id: 's1',
      name: 'Scene',
      durationSec: 5,
      elements: [
        {
          id: 't1',
          kind: 'text',
          x: 0,
          y: 0,
          width: 200,
          height: 80,
          rotation: 0,
          opacity: 1,
          zIndex: 0,
          startTime: 0,
          endTime: 5,
          animation: { entrance: { enabled: false }, exit: { enabled: false } },
          content: 'Hi',
          fontFamily: 'Inter',
          fontSize: 32,
          fontWeight: 600,
          color: '#111827',
          textAlign: 'left',
        },
      ],
      voiceovers: [],
    },
  ],
  activeSceneId: 's1',
  export: { width: 1920, height: 1080, fps: 30 },
  updatedAt: 1,
}

describe('storyflow extended schema', () => {
  it('keeps legacy documents backward-compatible', () => {
    const parsed = parseStoryflowDocument(LEGACY_DOC)
    assert.ok(parsed)
    assert.equal(parsed!.soundFxClips?.length ?? 0, 0)
    assert.equal(parsed!.scenes[0]!.elements.length, 1)
    assert.equal(parsed!.scenes[0]!.elements[0]!.kind, 'text')
  })

  it('round-trips all six extended asset element kinds', () => {
    const doc = createStoryflowDocument('Extended')
    const scene = doc.scenes[0]!
    const base = {
      id: 'x',
      kind: 'icon' as const,
      x: 10,
      y: 10,
      width: 120,
      height: 120,
      rotation: 0,
      opacity: 1,
      zIndex: 1,
      startTime: 0,
      endTime: scene.durationSec,
      animation: createDefaultTextElement(scene).animation,
      iconId: 'bolt',
      color: '#111827',
      strokeWidth: 2,
      badgeShape: 'rounded' as const,
      badgeFill: '#2563eb',
      badgePadding: 6,
      shadow: { enabled: true, color: '#000000', blur: 8, offsetX: 0, offsetY: 4, opacity: 0.3 },
      drawReveal: true,
    }
    const elements = [
      base,
      {
        ...base,
        id: 'chart-1',
        kind: 'chart' as const,
        chartKind: 'donut' as const,
        title: 'Revenue',
        data: [{ label: 'Q1', value: 12, color: '#22c55e' }],
        palette: ['#22c55e'],
        showLabels: true,
        showGrid: false,
        animateReveal: false,
      },
      {
        ...base,
        id: 'fx-1',
        kind: 'effect' as const,
        effectKind: 'glow' as const,
        intensity: 0.8,
        speed: 1.2,
      },
      {
        ...base,
        id: 'char-1',
        kind: 'character' as const,
        catalogId: 'host-neutral',
        pose: 'pointing' as const,
        flipX: true,
        accentColor: '#3b82f6',
      },
      {
        ...base,
        id: 'obj-1',
        kind: 'object' as const,
        catalogId: 'laptop',
        assetId: 'custom-upload-1',
        flipX: false,
        flipY: true,
        fit: 'cover' as const,
        outlineColor: '#f97316',
      },
    ]
    for (const el of elements) addElement(scene, el as never)
    doc.soundFxClips = [
      {
        ...defaultStoryflowSoundFxClip('pop-soft'),
        id: 'sfx-1',
        source: 'catalog',
        linkedElementId: 't1',
        linkedTrigger: 'entrance',
        startOffsetSec: 0.25,
        volume: 1.1,
        trim: { startSec: 0.1, endSec: 1.2 },
        fadeInSec: 0.05,
        fadeOutSec: 0.1,
        playbackRate: 0.95,
      },
      {
        ...defaultStoryflowSoundFxClip(undefined, 'upload'),
        id: 'sfx-2',
        assetId: 'upload-sfx-1',
        source: 'upload',
      },
    ]
    const text = createDefaultTextElement(scene)
    text.id = 't1'
    addElement(scene, text)
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.ok(parsed)
    const kinds = parsed!.scenes[0]!.elements.map((el) => el.kind).sort()
    assert.deepEqual(kinds, ['character', 'chart', 'effect', 'icon', 'object', 'text'])
    assert.equal(parsed!.soundFxClips?.length, 2)
    assert.deepEqual(assetIdsInDocument(parsed!).sort(), ['custom-upload-1'])
    assert.deepEqual(audioAssetIdsInDocument(parsed!).sort(), ['upload-sfx-1'])
  })

  it('parses Soeffy soundFx kit.json shape', () => {
    const kit = parseStoryflowSoundFxKitManifest({
      schemaVersion: 1,
      id: 'ribo-sfx-core',
      name: 'Core SFX',
      version: '1.0.0',
      format: 'wav',
      defaultVolume: 0.45,
      defaultGainDb: -7,
      categories: [{ id: 'ui', label: 'UI', defaultAlign: 'peak' }],
      items: [
        {
          id: 'pop-soft',
          name: 'Pop Soft',
          category: 'ui',
          tags: ['pop'],
          file: 'sfx/pop-01.wav',
          mimeType: 'audio/wav',
          fileSize: 12000,
          durationSec: 0.42,
          sampleRate: 48000,
          channels: 2,
          align: 'peak',
          license: { spdx: 'CC0-1.0', attributionRequired: false },
        },
      ],
    })
    assert.ok(kit)
    assert.equal(kit!.items[0]!.file, 'sfx/pop-01.wav')
  })

  it('resolves linked soundFx start times on the global timeline', () => {
    const doc = createStoryflowDocument()
    const scene = doc.scenes[0]!
    const text = createDefaultTextElement(scene)
    text.id = 'vo-text'
    text.startTime = 1
    text.animation.entrance.enabled = true
    text.animation.entrance.startSec = 0.5
    text.animation.entrance.delaySec = 0.25
    addElement(scene, text)
    const clip = defaultStoryflowSoundFxClip('pop')
    clip.linkedElementId = 'vo-text'
    clip.linkedTrigger = 'entrance'
    clip.startOffsetSec = 0.1
    assert.equal(resolveStoryflowSoundFxGlobalStartSec(doc, clip), 0.85)
  })

  it('builds audio mix segments for catalog and upload sfx clips', () => {
    const doc = createStoryflowDocument()
    doc.soundFxClips = [
      { ...defaultStoryflowSoundFxClip('pop-soft'), startOffsetSec: 2, volume: 0.8, playbackRate: 0.9 },
      { ...defaultStoryflowSoundFxClip(undefined, 'upload'), assetId: 'upload-1', startOffsetSec: 1 },
    ]
    const catalogKey = soundFxClipAudioKey(doc.soundFxClips[0]!)!
    const segments = storyflowAudioMixSegments(doc, {
      assetPathById: {
        [catalogKey]: '/pack/sfx/pop.wav',
        'upload-1': '/tmp/upload-1.wav',
      },
      assetDurationById: {
        [catalogKey]: 0.5,
        'upload-1': 1,
      },
    })
    assert.equal(segments.length, 2)
    const catalogSeg = segments.find((row) => row.playbackRate !== 1)!
    assert.equal(catalogSeg.playbackRate, 0.9)
    assert.equal(catalogSeg.trimStartSec, 0)
  })
})