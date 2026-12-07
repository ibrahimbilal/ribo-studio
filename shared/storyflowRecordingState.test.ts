import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { recordingElapsedSec, recordingStopAccumulatedMs } from './storyflowRecordingState'

describe('storyflow recording state', () => {
  it('computes elapsed seconds while recording', () => {
    const startedAt = 1000
    const now = 2500
    assert.equal(recordingElapsedSec(500, startedAt, true, () => now), 2)
    assert.equal(recordingElapsedSec(500, startedAt, false, () => now), 0.5)
  })

  it('accumulates time on stop', () => {
    assert.equal(recordingStopAccumulatedMs(1000, 1800, 4000), 3200)
  })
})