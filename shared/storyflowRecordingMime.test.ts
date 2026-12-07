import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { pickStoryflowRecordingMime, storyflowRecordingFileExtension } from './storyflowRecordingMime'

describe('storyflow recording mime', () => {
  it('picks first supported candidate', () => {
    const mime = pickStoryflowRecordingMime((candidate) => candidate.startsWith('audio/webm'))
    assert.equal(mime, 'audio/webm;codecs=opus')
  })

  it('returns null when nothing supported', () => {
    assert.equal(pickStoryflowRecordingMime(() => false), null)
  })

  it('maps file extensions', () => {
    assert.equal(storyflowRecordingFileExtension('audio/webm;codecs=opus'), 'webm')
    assert.equal(storyflowRecordingFileExtension('audio/ogg'), 'ogg')
  })
})