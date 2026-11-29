import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  DEFAULT_SCREENSAVER_SOUND_EFFECTS,
  normalizeScreensaverSoundEffects,
  soundEffectsWillMix,
} from './screensaverSoundEffects'

describe('screensaver sound effects settings', () => {
  it('defaults to off at 30% with no file', () => {
    assert.deepEqual(normalizeScreensaverSoundEffects(undefined), DEFAULT_SCREENSAVER_SOUND_EFFECTS)
    assert.deepEqual(normalizeScreensaverSoundEffects(null), DEFAULT_SCREENSAVER_SOUND_EFFECTS)
    assert.equal(soundEffectsWillMix(DEFAULT_SCREENSAVER_SOUND_EFFECTS), false)
  })

  it('keeps old projects working when the field is missing', () => {
    const saved = { name: 'legacy' }
    assert.deepEqual(normalizeScreensaverSoundEffects((saved as { soundEffects?: unknown }).soundEffects), {
      enabled: false,
      audioFileId: null,
      volume: 30,
      fileName: null,
    })
  })

  it('restores enabled, file, and volume', () => {
    const settings = normalizeScreensaverSoundEffects({
      enabled: true,
      audioFileId: ' asset-1 ',
      volume: 30,
      fileName: 'rain.mp3',
    })
    assert.deepEqual(settings, {
      enabled: true,
      audioFileId: 'asset-1',
      volume: 30,
      fileName: 'rain.mp3',
    })
    assert.equal(soundEffectsWillMix(settings), true)
  })

  it('disabling keeps the selected file and volume', () => {
    const settings = normalizeScreensaverSoundEffects({
      enabled: false,
      audioFileId: 'asset-1',
      volume: 45,
      fileName: 'rain.mp3',
    })
    assert.equal(settings.enabled, false)
    assert.equal(settings.audioFileId, 'asset-1')
    assert.equal(settings.volume, 45)
    assert.equal(soundEffectsWillMix(settings), false)
  })

  it('clamps volume to 0–100', () => {
    assert.equal(normalizeScreensaverSoundEffects({ volume: -10 }).volume, 0)
    assert.equal(normalizeScreensaverSoundEffects({ volume: 0 }).volume, 0)
    assert.equal(normalizeScreensaverSoundEffects({ volume: 100 }).volume, 100)
    assert.equal(normalizeScreensaverSoundEffects({ volume: 140 }).volume, 100)
    assert.equal(normalizeScreensaverSoundEffects({ volume: 29.4 }).volume, 29)
  })

  it('does not mix when no file is selected or volume is zero', () => {
    assert.equal(
      soundEffectsWillMix(normalizeScreensaverSoundEffects({ enabled: true, audioFileId: null, volume: 30 })),
      false,
    )
    assert.equal(
      soundEffectsWillMix(normalizeScreensaverSoundEffects({ enabled: true, audioFileId: 'asset-1', volume: 0 })),
      false,
    )
  })
})
