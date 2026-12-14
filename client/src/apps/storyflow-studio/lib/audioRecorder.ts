import { storyflowRecordingFileExtension } from '@shared/storyflowRecordingMime'
import { recordingElapsedSec, recordingStopAccumulatedMs } from '@shared/storyflowRecordingState'
import { createMediaRecorder } from './createMediaRecorder'
import { MicrophoneError, openMicrophoneStream, stopMediaStream } from './microphoneManager'

export type RecordingState = 'idle' | 'recording' | 'paused' | 'processing' | 'ready' | 'error'

export type RecordedTake = {
  blob: Blob
  mime: string
  durationSec: number
  fileName: string
}

export type AudioRecorderListener = (state: RecordingState) => void

type ChunkList = BlobPart[]

export class AudioRecorder {
  private state: RecordingState = 'idle'
  private stream: MediaStream | null = null
  private recorder: MediaRecorder | null = null
  private chunks: ChunkList = []
  private mime: string | null = null
  private startedAt = 0
  private accumulatedMs = 0
  private listeners = new Set<AudioRecorderListener>()
  private take: RecordedTake | null = null
  private lastError: string | null = null
  private trackEndedHandler: (() => void) | null = null

  getState(): RecordingState {
    return this.state
  }

  getTake(): RecordedTake | null {
    return this.take
  }

  getError(): string | null {
    return this.lastError
  }

  getMediaStream(): MediaStream | null {
    return this.stream
  }

  getElapsedSec(): number {
    return recordingElapsedSec(this.accumulatedMs, this.startedAt, this.state === 'recording')
  }

  subscribe(listener: AudioRecorderListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private setState(next: RecordingState): void {
    this.state = next
    for (const listener of this.listeners) listener(next)
  }

  private attachTrackEnded(stream: MediaStream): void {
    const track = stream.getAudioTracks()[0]
    if (!track) return
    const onEnded = (): void => {
      if (this.state === 'recording' || this.state === 'paused') {
        this.lastError = 'Microphone disconnected.'
        void this.stop()
        this.setState('error')
      }
    }
    this.trackEndedHandler = onEnded
    track.addEventListener('ended', onEnded)
  }

  private detachTrackEnded(): void {
    const track = this.stream?.getAudioTracks()[0]
    if (track && this.trackEndedHandler) track.removeEventListener('ended', this.trackEndedHandler)
    this.trackEndedHandler = null
  }

  async start(deviceId?: string): Promise<void> {
    if (this.state === 'recording' || this.state === 'paused') return
    this.disposeTake()
    this.lastError = null
    try {
      this.stream = await openMicrophoneStream(deviceId)
      this.attachTrackEnded(this.stream)
      const { recorder, mime } = createMediaRecorder(this.stream)
      this.recorder = recorder
      this.mime = mime
      this.chunks = []
      this.accumulatedMs = 0
      this.recorder.ondataavailable = (event) => {
        if (event.data.size > 0) this.chunks.push(event.data)
      }
      this.recorder.onerror = () => {
        this.lastError = 'Recording failed.'
        this.cleanupMedia()
        this.setState('error')
      }
      this.recorder.start(250)
      this.startedAt = performance.now()
      this.setState('recording')
    } catch (error) {
      this.cleanupMedia()
      if (error instanceof MicrophoneError) this.lastError = error.message
      else this.lastError = error instanceof Error ? error.message : 'Could not start recording.'
      this.setState('error')
    }
  }

  pause(): void {
    if (this.state !== 'recording' || !this.recorder) return
    this.recorder.pause()
    this.accumulatedMs = recordingStopAccumulatedMs(this.accumulatedMs, this.startedAt, performance.now())
    this.setState('paused')
  }

  resume(): void {
    if (this.state !== 'paused' || !this.recorder) return
    this.recorder.resume()
    this.startedAt = performance.now()
    this.setState('recording')
  }

  async stop(): Promise<RecordedTake | null> {
    if (this.state !== 'recording' && this.state !== 'paused') return this.take
    const recorder = this.recorder
    if (!recorder) return null
    const wasRecording = this.state === 'recording'
    this.setState('processing')
    if (wasRecording) {
      this.accumulatedMs = recordingStopAccumulatedMs(this.accumulatedMs, this.startedAt, performance.now())
    }
    if (recorder.state === 'recording' || recorder.state === 'paused') {
      await new Promise<void>((resolve) => {
        recorder.addEventListener('stop', () => resolve(), { once: true })
        try {
          recorder.stop()
        } catch {
          resolve()
        }
      })
    }
    const durationSec = this.accumulatedMs / 1000
    const mime = this.mime ?? recorder.mimeType ?? 'audio/webm'
    const blob = new Blob(this.chunks, { type: mime })
    const ext = storyflowRecordingFileExtension(mime)
    const take: RecordedTake = {
      blob,
      mime,
      durationSec,
      fileName: `recording-${Date.now()}.${ext}`,
    }
    this.take = take
    this.cleanupMedia()
    this.setState('ready')
    return take
  }

  cancel(): void {
    if (
      this.state !== 'recording' &&
      this.state !== 'paused' &&
      this.state !== 'processing'
    ) {
      return
    }
    this.cleanupMedia()
    this.disposeTake()
    this.lastError = null
    this.setState('idle')
  }

  discardTake(): void {
    this.disposeTake()
    this.lastError = null
    this.setState('idle')
  }

  dispose(): void {
    this.cleanupMedia()
    this.disposeTake()
    this.setState('idle')
  }

  private disposeTake(): void {
    this.take = null
    this.chunks = []
    this.accumulatedMs = 0
  }

  private cleanupMedia(): void {
    this.detachTrackEnded()
    if (this.recorder && this.recorder.state !== 'inactive') {
      try {
        this.recorder.stop()
      } catch {
        // ignore
      }
    }
    this.recorder = null
    stopMediaStream(this.stream)
    this.stream = null
  }
}