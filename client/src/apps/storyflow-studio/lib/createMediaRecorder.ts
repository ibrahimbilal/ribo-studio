import { pickStoryflowRecordingMime } from '@shared/storyflowRecordingMime'

export function createMediaRecorder(stream: MediaStream): { recorder: MediaRecorder; mime: string } {
  const preferred = pickStoryflowRecordingMime()
  const candidates = preferred
    ? [preferred, 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
    : ['audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']

  const tried = new Set<string>()
  for (const mime of candidates) {
    if (tried.has(mime)) continue
    tried.add(mime)
    if (typeof MediaRecorder !== 'undefined' && !MediaRecorder.isTypeSupported(mime)) continue
    try {
      const recorder =
        typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)
          ? new MediaRecorder(stream, { mimeType: mime })
          : new MediaRecorder(stream)
      const mimeType = recorder.mimeType || mime
      return { recorder, mime: mimeType }
    } catch {
      // try next candidate
    }
  }

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Recording is not supported in this browser.')
  }
  const recorder = new MediaRecorder(stream)
  return { recorder, mime: recorder.mimeType || 'audio/webm' }
}