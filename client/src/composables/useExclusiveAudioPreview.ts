let stopActivePreview: (() => void) | null = null

/** Ensures only one library/Looper inline preview plays at a time (canvas SFX bars are independent). */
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