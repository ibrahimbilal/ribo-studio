import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  isBuiltinSoundEffectId,
  isSoundEffectAssetId,
  parseBundledSoundEffectFilename,
} from './bundledSoundEffects'

describe('bundled sound effects', () => {
  it('parses gallery filenames', () => {
    const parsed = parseBundledSoundEffectFilename('Rain_light-rain.mp3')
    assert.ok(parsed)
    assert.equal(parsed.id, 'default:sfx-light-rain')
    assert.equal(parsed.category, 'Rain')
    assert.equal(parsed.displayName, 'Light Rain')
  })

  it('recognizes asset ids', () => {
    assert.equal(isBuiltinSoundEffectId('default:sfx-light-rain'), true)
    assert.equal(isBuiltinSoundEffectId('default:frame-1'), false)
    assert.equal(
      isSoundEffectAssetId('11111111-1111-4111-8111-111111111111'),
      true,
    )
    assert.equal(isSoundEffectAssetId('default:sfx-light-rain'), true)
    assert.equal(isSoundEffectAssetId('not-an-id'), false)
  })
})