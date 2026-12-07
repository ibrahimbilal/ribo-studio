import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  audioAssetIdsInDocument,
  defaultVoiceoverBinding,
  effectiveTrimDurationSec,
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
    doc.scenes[0]!.voiceover = binding!
    doc.continuousVoiceover = { ...binding!, enabled: true }
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.ok(parsed?.scenes[0]?.voiceover)
    assert.ok(parsed?.continuousVoiceover?.enabled)
    assert.deepEqual(audioAssetIdsInDocument(parsed!), ['a1'])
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

  it('round-trips projects without voiceover', () => {
    const doc = createStoryflowDocument()
    const parsed = parseStoryflowDocument(JSON.parse(JSON.stringify(doc)))
    assert.ok(parsed)
    assert.equal(parsed!.scenes[0]!.voiceover, undefined)
  })
})