let stopActivePreview: (() => void) | null = null

/** Ensures only one in-app sound-effect preview plays at a time. */
export function useExclusiveAudioPreview() {
  function register(stop: () => void) {
    stopActivePreview?.()
    stopActivePreview = stop
  }

  function stopOthers() {
    stopActivePreview?.()
    stopActivePreview = null
  }

  function release(stop: () => void) {
    if (stopActivePreview === stop) stopActivePreview = null
  }

  return { register, stopOthers, release }
}

export const exclusiveAudioPreview = useExclusiveAudioPreview()