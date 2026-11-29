import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { canDeleteAudioAsset, countProjectsReferencingAudioAsset } from './screensaverAudioRefs'

describe('screensaver audio asset refs', () => {
  it('counts playlist and sound-effect references', () => {
    const projects = [
      {
        id: 'p1',
        audioAssetId: null,
        soundEffects: {
          enabled: true,
          items: [{ id: 'a', audioFileId: 'rain', enabled: true, volume: 30, fileName: null }],
        },
      },
      {
        id: 'p2',
        audioAssetId: 'rain',
        soundEffects: { enabled: false, items: [] },
      },
    ]
    assert.equal(countProjectsReferencingAudioAsset(projects, 'rain'), 2)
    assert.equal(
      countProjectsReferencingAudioAsset(
        [{ id: 'p1', audioAssetId: 'song', soundEffects: { enabled: true, items: [{ id: 'b', audioFileId: 'song', enabled: true, volume: 10, fileName: null }] } }],
        'song',
      ),
      1,
    )
    assert.equal(canDeleteAudioAsset(projects, 'rain'), false)
    assert.equal(canDeleteAudioAsset(projects, 'missing'), true)
  })
})