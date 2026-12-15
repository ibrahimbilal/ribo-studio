import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createStoryflowDocument } from './storyflowProject'
import {
  storyflowLocateSceneAtTime,
  storyflowSceneSegments,
  storyflowTotalDurationSec,
} from './storyflowTimeline'

describe('storyflowTimeline', () => {
  it('builds contiguous scene segments', () => {
    const doc = createStoryflowDocument()
    doc.scenes[0]!.durationSec = 3
    const segments = storyflowSceneSegments(doc.scenes)
    assert.equal(segments.length, 1)
    assert.equal(segments[0]!.startSec, 0)
    assert.equal(segments[0]!.endSec, 3)
    assert.equal(storyflowTotalDurationSec(doc.scenes), 3)
  })

  it('locates scene from global time', () => {
    const doc = createStoryflowDocument()
    doc.scenes[0]!.durationSec = 2
    const second = doc.scenes[0]!
    doc.scenes.push({ ...second, id: 'scene-2', name: 'Scene 2', durationSec: 4 })
    const segments = storyflowSceneSegments(doc.scenes)
    assert.equal(storyflowTotalDurationSec(doc.scenes), 6)
    assert.deepEqual(storyflowLocateSceneAtTime(segments, 0.5), {
      sceneId: doc.scenes[0]!.id,
      localTimeSec: 0.5,
    })
    assert.deepEqual(storyflowLocateSceneAtTime(segments, 2.5), {
      sceneId: doc.scenes[1]!.id,
      localTimeSec: 0.5,
    })
  })
})