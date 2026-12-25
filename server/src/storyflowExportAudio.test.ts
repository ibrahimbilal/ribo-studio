import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { StoryflowAudioMixSegment } from '../../shared/storyflowAudioMix'
import { storyflowAudioMixGraph, storyflowAudioSegmentFilter } from './storyflowExportAudio'

function segment(overrides: Partial<StoryflowAudioMixSegment> = {}): StoryflowAudioMixSegment {
  return {
    path: '/tmp/a.mp3',
    startSec: 0,
    trimStartSec: 0,
    durationSec: 10,
    volume: 1,
    fadeInSec: 0,
    fadeOutSec: 0,
    playbackRate: 1,
    label: 'test',
    ...overrides,
  }
}

describe('storyflow export audio filters', () => {
  it('trims from non-zero start in the source file', () => {
    const parts = storyflowAudioSegmentFilter(segment({ trimStartSec: 3, durationSec: 5 }), 1)
    assert.match(parts[0]!, /atrim=start=3(\.0+)?(:end=8(\.0+)?)?/)
  })

  it('applies playback rate when exporting', () => {
    const parts = storyflowAudioSegmentFilter(segment({ playbackRate: 0.9, durationSec: 4 }), 1)
    assert.match(parts[0]!, /atempo=0\.9/)
  })

  it('disables amix normalization and adds a limiter for multi-track', () => {
    const graph = storyflowAudioMixGraph([segment({ label: 'a' }), segment({ label: 'b', startSec: 1 })])
    assert.match(graph, /normalize=0/)
    assert.match(graph, /alimiter=/)
    assert.match(graph, /amix=inputs=2/)
  })
})