const CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
] as const

export type IsMimeTypeSupported = (mime: string) => boolean

export function pickStoryflowRecordingMime(
  isSupported: IsMimeTypeSupported = (mime) =>
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime),
): string | null {
  for (const mime of CANDIDATES) {
    if (isSupported(mime)) return mime
  }
  return null
}

export function storyflowRecordingFileExtension(mime: string): string {
  const base = mime.toLowerCase().split(';')[0]?.trim() ?? ''
  if (base.includes('ogg')) return 'ogg'
  if (base.includes('mp4')) return 'm4a'
  return 'webm'
}