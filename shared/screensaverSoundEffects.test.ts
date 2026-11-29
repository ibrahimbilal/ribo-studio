import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  DEFAULT_SCREENSAVER_SOUND_EFFECTS,
  LEGACY_SOUND_EFFECT_ITEM_ID,
  MAX_SCREENSAVER_SOUND_EFFECT_LAYERS,
  activeSoundEffectItemsForMix,
  collectSoundEffectAssetIds,
  normalizeScreensaverSoundEffects,
  soundEffectsWillMix,
} from './screensaverSoundEffects'

describe('screensaver sound effects settings', () => {
  it('defaults to off with no items', () => {
    assert.deepEqual(normalizeScreensaverSoundEffects(undefined), DEFAULT_SCREENSAVER_SOUND_EFFECTS)
    assert.deepEqual(normalizeScreensaverSoundEffects(null), DEFAULT_SCREENSAVER_SOUND_EFFECTS)
    assert.equal(soundEffectsWillMix(DEFAULT_SCREENSAVER_SOUND_EFFECTS), false)
  })

  it('keeps old projects working when the field is missing', () => {
    const saved = { name: 'legacy' }
    assert.deepEqual(normalizeScreensaverSoundEffects((saved as { soundEffects?: unknown }).soundEffects), {
      enabled: false,
      items: [],
    })
  })

  it('migrates legacy flat shape to one item', () => {
    const settings = normalizeScreensaverSoundEffects({
      enabled: true,
      audioFileId: ' asset-1 ',
      volume: 30,
      fileName: 'rain.mp3',
    })
    assert.equal(settings.enabled, true)
    assert.equal(settings.items.length, 1)
    assert.equal(settings.items[0]?.id, LEGACY_SOUND_EFFECT_ITEM_ID)
    assert.equal(settings.items[0]?.audioFileId, 'asset-1')
    assert.equal(settings.items[0]?.volume, 30)
    assert.equal(settings.items[0]?.fileName, 'rain.mp3')
    assert.equal(soundEffectsWillMix(settings), true)
  })

  it('legacy migration with enabled but no file yields empty items', () => {
    const settings = normalizeScreensaverSoundEffects({
      enabled: true,
      audioFileId: null,
      volume: 30,
    })
    assert.equal(settings.enabled, true)
    assert.equal(settings.items.length, 0)
    assert.equal(soundEffectsWillMix(settings), false)
  })

  it('disabling master keeps items', () => {
    const settings = normalizeScreensaverSoundEffects({
      enabled: false,
      items: [{ id: 'a', audioFileId: 'asset-1', enabled: true, volume: 45, fileName: 'rain.mp3' }],
    })
    assert.equal(settings.enabled, false)
    assert.equal(settings.items[0]?.audioFileId, 'asset-1')
    assert.equal(soundEffectsWillMix(settings), false)
  })

  it('normalizes multiple items', () => {
    const settings = normalizeScreensaverSoundEffects({
      enabled: true,
      items: [
        { id: '  rain ', audioFileId: 'id-rain', enabled: true, volume: 30, fileName: 'rain.mp3' },
        { id: 'wind', audioFileId: 'id-wind', enabled: false, volume: 20, fileName: 'wind.mp3' },
        { id: 'thunder', audioFileId: 'id-thunder', enabled: true, volume: 0, fileName: 'thunder.mp3' },
      ],
    })
    assert.equal(settings.items.length, 3)
    assert.equal(settings.items[0]?.id, 'rain')
    assert.deepEqual(activeSoundEffectItemsForMix(settings).map((i) => i.id), ['rain'])
    assert.equal(soundEffectsWillMix(settings), true)
  })

  it('clamps volume to 0–100 per item', () => {
    const settings = normalizeScreensaverSoundEffects({
      enabled: true,
      items: [{ id: 'a', audioFileId: 'x', enabled: true, volume: 140, fileName: null }],
    })
    assert.equal(settings.items[0]?.volume, 100)
    const zero = normalizeScreensaverSoundEffects({
      enabled: true,
      items: [{ id: 'a', audioFileId: 'x', enabled: true, volume: -10, fileName: null }],
    })
    assert.equal(zero.items[0]?.volume, 0)
  })

  it('caps item count', () => {
    const items = Array.from({ length: MAX_SCREENSAVER_SOUND_EFFECT_LAYERS + 3 }, (_, i) => ({
      id: `i${i}`,
      audioFileId: `id${i}`,
      enabled: true,
      volume: 10,
      fileName: null,
    }))
    const settings = normalizeScreensaverSoundEffects({ enabled: true, items })
    assert.equal(settings.items.length, MAX_SCREENSAVER_SOUND_EFFECT_LAYERS)
  })

  it('collects unique asset ids', () => {
    const settings = normalizeScreensaverSoundEffects({
      enabled: true,
      items: [
        { id: 'a', audioFileId: 'same', enabled: true, volume: 10, fileName: null },
        { id: 'b', audioFileId: 'same', enabled: true, volume: 20, fileName: null },
        { id: 'c', audioFileId: 'other', enabled: true, volume: 15, fileName: null },
      ],
    })
    assert.deepEqual(collectSoundEffectAssetIds(settings).sort(), ['other', 'same'])
  })

  it('does not mix when no active item', () => {
    assert.equal(
      soundEffectsWillMix(
        normalizeScreensaverSoundEffects({
          enabled: true,
          items: [{ id: 'a', audioFileId: null, enabled: true, volume: 30, fileName: null }],
        }),
      ),
      false,
    )
    assert.equal(
      soundEffectsWillMix(
        normalizeScreensaverSoundEffects({
          enabled: true,
          items: [{ id: 'a', audioFileId: 'x', enabled: true, volume: 0, fileName: null }],
        }),
      ),
      false,
    )
    assert.equal(
      soundEffectsWillMix(
        normalizeScreensaverSoundEffects({
          enabled: true,
          items: [{ id: 'a', audioFileId: 'x', enabled: false, volume: 50, fileName: null }],
        }),
      ),
      false,
    )
  })
})