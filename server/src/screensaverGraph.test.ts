import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  planVideoLoopCycleCoverage,
  shouldReuseFilteredVideoCycle,
  videoLoopCycleFrameCount,
} from './screensaverGraph'

describe('filtered video loop cycle', () => {
  it('reuses a cycle only when the export covers at least two source playthroughs', () => {
    assert.equal(shouldReuseFilteredVideoCycle(10, 20), true)
    assert.equal(shouldReuseFilteredVideoCycle(10, 19.9), false)
    assert.equal(shouldReuseFilteredVideoCycle(0.4, 30), false)
    assert.equal(shouldReuseFilteredVideoCycle(Number.NaN, 30), false)
  })

  it('counts one source playthrough in output frames', () => {
    assert.equal(videoLoopCycleFrameCount(2, 15), 30)
    assert.equal(videoLoopCycleFrameCount(0, 30), 0)
  })

  it('tiles whole cycles and an exact remainder once two copies fit', () => {
    assert.deepEqual(planVideoLoopCycleCoverage(50, 20, false), { repeats: 2, remainderFrames: 10 })
    assert.equal(planVideoLoopCycleCoverage(30, 20, false), null)
    assert.deepEqual(planVideoLoopCycleCoverage(30, 20, true), { repeats: 1, remainderFrames: 10 })
    assert.deepEqual(planVideoLoopCycleCoverage(20, 20, true), { repeats: 1, remainderFrames: 0 })
    assert.equal(planVideoLoopCycleCoverage(19, 20, true), null)
  })
})
