import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createStoryflowDocument } from './storyflowProject'
import { defaultVoiceoverBinding } from './storyflowVoiceover'
import { storyflowAudioMixSegments } from './storyflowAudioMix'

describe('storyflow audio mix segments', () => {
  it('forwards trim start into export segments', () => {
    const doc = createStoryflowDocument()
    const assetId = 'audio-1'
    doc.narrationClips = [
      {
        id: 'n1',
        ...defaultVoiceoverBinding(assetId, 'imported'),
        trim: { startSec: 2.5, endSec: null },
        startOffsetSec: 0,
      },
    ]
    const segments = storyflowAudioMixSegments(doc, {
      assetPathById: { [assetId]: '/tmp/narration.mp3' },
      assetDurationById: { [assetId]: 30 },
    })
    assert.equal(segments.length, 1)
    assert.equal(segments[0]!.trimStartSec, 2.5)
    assert.equal(segments[0]!.durationSec, 27.5)
  })
})