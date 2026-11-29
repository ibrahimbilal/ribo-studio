import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  mixPlaylistWithSoundEffects,
  mixSoundEffectsOnly,
  soundEffectChain,
} from './screensaverSoundEffectMix'

describe('sound effect filter graph', () => {
  it('loops by trim, applies volume, and matches the mix rate', () => {
    const line = soundEffectChain(2, 0.3, 4, 48000, 'sfx')
    assert.match(line, /^\[2:a\]/)
    assert.match(line, /aresample=48000/)
    assert.match(line, /channel_layouts=stereo/)
    assert.match(line, /volume=0\.300/)
    assert.match(line, /atrim=0:4\.000/)
    assert.match(line, /\[sfx\]$/)
  })

  it('mixes playlist with one effect without scaling the playlist down', () => {
    const line = mixPlaylistWithSoundEffects('playlist', ['sfx'], 4)
    assert.match(line, /\[playlist\]\[sfx\]amix=inputs=2:duration=first:dropout_transition=0:normalize=0/)
    assert.match(line, /alimiter=limit=0\.95:level=0:latency=0/)
    assert.match(line, /atrim=0:4\.000/)
    assert.match(line, /\[aout\]$/)
  })

  it('mixes playlist with three effects', () => {
    const line = mixPlaylistWithSoundEffects('playlist', ['sfx0', 'sfx1', 'sfx2'], 120)
    assert.match(line, /amix=inputs=4:duration=first/)
    assert.match(line, /\[playlist\]\[sfx0\]\[sfx1\]\[sfx2\]/)
  })

  it('mixes sound-effect-only layers', () => {
    const line = mixSoundEffectsOnly(['sfx0', 'sfx1'], 60)
    assert.match(line, /amix=inputs=2:duration=longest/)
    assert.match(line, /\[sfx0\]\[sfx1\]/)
  })
})