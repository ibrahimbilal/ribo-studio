export function recordingElapsedSec(
  accumulatedMs: number,
  startedAtMs: number,
  isRecording: boolean,
  now: () => number = () => performance.now(),
): number {
  if (isRecording) return (accumulatedMs + (now() - startedAtMs)) / 1000
  return accumulatedMs / 1000
}

export function recordingStopAccumulatedMs(accumulatedMs: number, startedAtMs: number, nowMs: number): number {
  return accumulatedMs + (nowMs - startedAtMs)
}