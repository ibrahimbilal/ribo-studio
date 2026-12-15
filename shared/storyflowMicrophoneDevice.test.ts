import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  isUsableMicrophoneDeviceId,
  normalizeMicrophoneDeviceId,
  sanitizeStoredMicrophoneDeviceId,
} from './storyflowMicrophoneDevice'

describe('storyflow microphone device ids', () => {
  it('rejects chromium pseudo device ids', () => {
    assert.equal(isUsableMicrophoneDeviceId('default'), false)
    assert.equal(isUsableMicrophoneDeviceId('communications'), false)
    assert.equal(isUsableMicrophoneDeviceId('abc123'), true)
    assert.equal(isUsableMicrophoneDeviceId(''), false)
  })

  it('sanitizes stored preference', () => {
    assert.equal(sanitizeStoredMicrophoneDeviceId(null), null)
    assert.equal(sanitizeStoredMicrophoneDeviceId('default'), null)
    assert.equal(sanitizeStoredMicrophoneDeviceId('device-a'), 'device-a')
    assert.equal(normalizeMicrophoneDeviceId('communications'), undefined)
    assert.equal(normalizeMicrophoneDeviceId('device-a'), 'device-a')
  })
})