import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  mixPlaylistWithSoundEffect,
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

  it('mixes without scaling the playlist down', () => {
    const line = mixPlaylistWithSoundEffect('playlist', 'sfx', 4)
    assert.match(line, /\[playlist\]\[sfx\]amix=inputs=2:duration=first:dropout_transition=0:normalize=0/)
    assert.match(line, /alimiter=limit=0\.95:level=0:latency=0/)
    assert.match(line, /atrim=0:4\.000/)
    assert.match(line, /\[aout\]$/)
  })
})
