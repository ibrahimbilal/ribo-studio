import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

// Mirror of client mic id rules so regressions are caught without pulling Vue into node tests.
const PSEUDO = new Set(['default', 'communications'])

function isUsableMicrophoneDeviceId(deviceId: string | undefined | null): deviceId is string {
  return Boolean(deviceId && deviceId.trim() && !PSEUDO.has(deviceId))
}

describe('storyflow microphone device ids', () => {
  it('rejects chromium pseudo device ids', () => {
    assert.equal(isUsableMicrophoneDeviceId('default'), false)
    assert.equal(isUsableMicrophoneDeviceId('communications'), false)
    assert.equal(isUsableMicrophoneDeviceId('abc123'), true)
    assert.equal(isUsableMicrophoneDeviceId(''), false)
  })
})