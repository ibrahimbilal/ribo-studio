import type { ScreensaverAudioAvailability } from '@shared/screensaverAudio'

export type AudioTrackCardStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'error'
  | 'warning'
  | 'compatibility'

export type TrackCompatLabelSet = {
  /** Visible label and tooltip for `stream-copy-ready`. */
  streamCopyReady: string
  analyzing: string
  processingRequired: string
  invalid: string
  unknown: string
  compatibility: string
}

export function humanizeCompatStateId(state: string): string {
  return state
    .split('-')
    .map((part) => (part ? part[0]!.toUpperCase() + part.slice(1) : part))
    .join(' ')
}

export function trackCompatStateLabel(
  state: string,
  labels: TrackCompatLabelSet,
  options?: { mismatch?: string | null; analyzingAudio?: boolean; error?: string | null },
): string {
  if (options?.analyzingAudio) return labels.analyzing
  if (options?.error) return options.error
  if (options?.mismatch) return options.mismatch
  switch (state) {
    case 'stream-copy-ready':
      return labels.streamCopyReady
    case 'analyzing':
      return labels.analyzing
    case 'processing-required':
      return labels.processingRequired
    case 'invalid':
      return labels.invalid
    case 'unknown':
      return labels.unknown
    default:
      return labels.compatibility
  }
}

export function trackCompatStateTooltip(state: string, labels: TrackCompatLabelSet): string {
  switch (state) {
    case 'stream-copy-ready':
      return labels.streamCopyReady
    case 'analyzing':
      return labels.analyzing
    case 'processing-required':
      return labels.processingRequired
    case 'invalid':
      return labels.invalid
    case 'unknown':
      return labels.unknown
    default:
      return humanizeCompatStateId(state)
  }
}

export function screensaverAudioToTrackCardStatus(
  availability: ScreensaverAudioAvailability | 'ready',
): AudioTrackCardStatus {
  if (availability === 'uploading' || availability === 'validating') return 'loading'
  if (availability === 'available' || availability === 'ready') return 'ready'
  if (availability === 'error' || availability === 'missing') return 'error'
  return 'idle'
}

export function looperTrackToCardStatus(
  trackState: string,
  trackReading: boolean,
  trackErrored: boolean,
): AudioTrackCardStatus {
  if (trackReading || trackState === 'analyzing') return 'loading'
  if (trackErrored || trackState === 'invalid') return 'error'
  if (trackState === 'stream-copy-ready') return 'ready'
  if (trackState === 'processing-required' || trackState === 'unknown') return 'warning'
  return 'compatibility'
}