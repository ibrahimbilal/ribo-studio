const PSEUDO_MICROPHONE_DEVICE_IDS = new Set(['default', 'communications'])

/** Chromium exposes virtual ids that must not be persisted or passed to getUserMedia with `exact`. */
export function isUsableMicrophoneDeviceId(deviceId: string | undefined | null): deviceId is string {
  return Boolean(deviceId && deviceId.trim() && !PSEUDO_MICROPHONE_DEVICE_IDS.has(deviceId))
}

export function normalizeMicrophoneDeviceId(deviceId: string | undefined | null): string | undefined {
  return isUsableMicrophoneDeviceId(deviceId) ? deviceId : undefined
}

export function sanitizeStoredMicrophoneDeviceId(value: unknown): string | null {
  if (value == null || value === '') return null
  if (typeof value !== 'string') return null
  const trimmed = value.trim().slice(0, 512)
  return isUsableMicrophoneDeviceId(trimmed) ? trimmed : null
}