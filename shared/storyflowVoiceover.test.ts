import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  audioAssetIdsInDocument,
  defaultVoiceoverBinding,
  effectiveTrimDurationSec,
  ensureSceneVoiceovers,
  normalizeImportAudioMime,
  parseVoiceoverBinding,
  sanitizeVoiceoverBinding,
} from './storyflowVoiceover'
import { createStoryflowDocument, parseStoryflowDocument } from './storyflowProject'

describe('storyflow voiceover', () => {
  it('parses bindings and document voiceover fields', () => {
    const binding = parseVoiceoverBinding({
      assetId: 'a1',
      volume: 1.2,
      trim: { startSec: 1, endSec: 5 },
      startOffsetSec: 0.5,
      source: 'imported',
    })
    assert.ok(binding)
    assert.equal(binding!.source, 'imported')
    const doc = createStoryflowDocument()
    doc.narrationClips = [{ id: 'vo1', ...binding! }]
    doc.continuousVoiceover = { ...binding!, enabled: true }
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.equal(parsed?.narrationClips?.length, 1)
    assert.ok(parsed?.continuousVoiceover?.enabled)
    assert.deepEqual(audioAssetIdsInDocument(parsed!).sort(), ['a1'])
  })

  it('sanitizes trim and volume', () => {
    const base = defaultVoiceoverBinding('x', 'recorded')
    const next = sanitizeVoiceoverBinding({ ...base, trim: { startSec: 2, endSec: 20 }, volume: 9 }, 10)
    assert.equal(next.volume, 2)
    assert.equal(next.trim.endSec, 10)
    assert.equal(effectiveTrimDurationSec(next.trim, 10), 8)
  })

  it('normalizes import mime from extension', () => {
    assert.equal(normalizeImportAudioMime('', 'clip.mp3'), 'audio/mpeg')
    assert.equal(normalizeImportAudioMime('application/octet-stream', 'voice.wav'), 'audio/wav')
    assert.equal(normalizeImportAudioMime('text/plain', 'notes.txt'), null)
  })

  it('ensureSceneVoiceovers repairs scenes missing voiceovers array', () => {
    const binding = defaultVoiceoverBinding('repair-asset', 'recorded')
    const scene = { id: 'scene-1', voiceover: binding }
    const list = ensureSceneVoiceovers(scene.id, scene)
    assert.equal(list.length, 1)
    assert.equal(list[0]?.assetId, 'repair-asset')
  })

  it('migrates legacy single scene voiceover to voiceovers array', () => {
    const binding = defaultVoiceoverBinding('legacy-asset', 'recorded')
    const doc = createStoryflowDocument()
    const sceneId = doc.scenes[0]!.id
    const legacy = JSON.parse(JSON.stringify(doc)) as ReturnType<typeof createStoryflowDocument>
    ;(legacy.scenes[0] as { voiceover?: unknown; voiceovers?: unknown }).voiceover = binding
    delete (legacy.scenes[0] as { voiceovers?: unknown }).voiceovers
    const parsed = parseStoryflowDocument(legacy)
    assert.equal(parsed?.narrationClips?.length, 1)
    assert.equal(parsed?.narrationClips?.[0]?.assetId, 'legacy-asset')
    assert.equal(parsed?.narrationClips?.[0]?.id, `${sceneId}-legacy-vo`)
    assert.deepEqual(parsed?.scenes[0]?.voiceovers, [])
  })

  it('round-trips projects without voiceover', () => {
    const doc = createStoryflowDocument()
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.ok(parsed)
    assert.deepEqual(parsed!.narrationClips, [])
    assert.deepEqual(parsed!.scenes[0]!.voiceovers, [])
  })
})