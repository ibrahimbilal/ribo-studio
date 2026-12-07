export type MicrophonePermissionState = 'unknown' | 'granted' | 'denied' | 'unsupported'

export type MicrophoneDevice = {
  deviceId: string
  label: string
}

export type MicrophoneErrorCode =
  | 'unsupported'
  | 'permission_denied'
  | 'no_device'
  | 'device_unavailable'
  | 'not_readable'

export class MicrophoneError extends Error {
  readonly code: MicrophoneErrorCode

  constructor(code: MicrophoneErrorCode, message: string) {
    super(message)
    this.code = code
    this.name = 'MicrophoneError'
  }
}

const PSEUDO_MICROPHONE_DEVICE_IDS = new Set(['default', 'communications'])

function mediaDevicesAvailable(): boolean {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
}

/** Chromium exposes virtual ids that must not be passed to getUserMedia with `exact`. */
export function isUsableMicrophoneDeviceId(deviceId: string | undefined | null): deviceId is string {
  return Boolean(deviceId && deviceId.trim() && !PSEUDO_MICROPHONE_DEVICE_IDS.has(deviceId))
}

export function normalizeMicrophoneDeviceId(deviceId: string | undefined | null): string | undefined {
  return isUsableMicrophoneDeviceId(deviceId) ? deviceId : undefined
}

export async function queryMicrophonePermission(): Promise<MicrophonePermissionState> {
  if (!mediaDevicesAvailable()) return 'unsupported'
  if (!navigator.permissions?.query) return 'unknown'
  try {
    const status = await navigator.permissions.query({ name: 'microphone' as PermissionName })
    if (status.state === 'granted') return 'granted'
    if (status.state === 'denied') return 'denied'
    return 'unknown'
  } catch {
    return 'unknown'
  }
}

export async function listMicrophoneDevices(): Promise<MicrophoneDevice[]> {
  if (!mediaDevicesAvailable()) return []
  const devices = await navigator.mediaDevices.enumerateDevices()
  const inputs = devices.filter((device) => device.kind === 'audioinput')
  return inputs
    .filter((device) => isUsableMicrophoneDeviceId(device.deviceId))
    .map((device, index) => ({
      deviceId: device.deviceId,
      label: device.label || `Microphone ${index + 1}`,
    }))
}

function mapGetUserMediaError(error: unknown): MicrophoneError {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return new MicrophoneError('permission_denied', 'Microphone permission was denied.')
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return new MicrophoneError('no_device', 'No microphone was found.')
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return new MicrophoneError('not_readable', 'The microphone could not be accessed.')
  }
  if (name === 'OverconstrainedError') {
    return new MicrophoneError('device_unavailable', 'The selected microphone is unavailable.')
  }
  return new MicrophoneError('device_unavailable', 'Could not access the microphone.')
}

async function requestMicrophoneStream(deviceId?: string): Promise<MediaStream> {
  const resolvedId = normalizeMicrophoneDeviceId(deviceId)
  const audio: boolean | MediaTrackConstraints = resolvedId ? { deviceId: { ideal: resolvedId } } : true
  return navigator.mediaDevices.getUserMedia({ audio, video: false })
}

export async function openMicrophoneStream(deviceId?: string): Promise<MediaStream> {
  if (!mediaDevicesAvailable()) {
    throw new MicrophoneError('unsupported', 'Recording is not supported in this browser.')
  }
  try {
    return await requestMicrophoneStream(deviceId)
  } catch (error) {
    if (normalizeMicrophoneDeviceId(deviceId)) {
      try {
        return await requestMicrophoneStream(undefined)
      } catch (retryError) {
        throw mapGetUserMediaError(retryError)
      }
    }
    throw mapGetUserMediaError(error)
  }
}

export function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return
  for (const track of stream.getTracks()) track.stop()
}

export function attachDeviceChangeListener(listener: () => void): () => void {
  if (!mediaDevicesAvailable()) return () => undefined
  navigator.mediaDevices.addEventListener('devicechange', listener)
  return () => navigator.mediaDevices.removeEventListener('devicechange', listener)
}