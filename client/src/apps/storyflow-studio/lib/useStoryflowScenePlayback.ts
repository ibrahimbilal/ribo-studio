import { advancePlaybackClock } from '@shared/storyflowAnimationTimeline'
import { seekStoryflowGlobalTime } from '@shared/storyflowTimeline'
import { onScopeDispose, readonly, ref } from 'vue'

export type StoryflowPreviewMode = 'edit' | 'scene' | 'element'

export function useStoryflowScenePlayback(getTotalDuration: () => number) {
  const timeSec = ref(0)
  const playing = ref(false)
  const loop = ref(false)
  const previewMode = ref<StoryflowPreviewMode>('edit')
  const isolateElementId = ref<string | null>(null)

  let rafId = 0
  let lastTickMs = 0

  function stopRaf(): void {
    if (rafId) cancelAnimationFrame(rafId)
    rafId = 0
    lastTickMs = 0
  }

  function tick(now: number): void {
    if (!playing.value) return
    if (!lastTickMs) lastTickMs = now
    const deltaSec = (now - lastTickMs) / 1000
    lastTickMs = now
    const duration = getTotalDuration()
    const next = advancePlaybackClock(timeSec.value, deltaSec, duration, loop.value)
    timeSec.value = next
    if (!loop.value && next >= duration) {
      playing.value = false
      stopRaf()
      return
    }
    rafId = requestAnimationFrame(tick)
  }

  function play(): void {
    if (previewMode.value === 'edit') previewMode.value = 'scene'
    const duration = getTotalDuration()
    if (timeSec.value >= duration) timeSec.value = 0
    playing.value = true
    stopRaf()
    rafId = requestAnimationFrame(tick)
  }

  function pause(): void {
    playing.value = false
    stopRaf()
  }

  function restart(): void {
    timeSec.value = 0
    playing.value = false
    stopRaf()
    if (previewMode.value === 'edit') previewMode.value = 'scene'
  }

  function seek(sec: number): void {
    timeSec.value = seekStoryflowGlobalTime(sec, getTotalDuration())
    if (playing.value) {
      stopRaf()
      rafId = requestAnimationFrame(tick)
    }
  }

  function toggle(): void {
    if (playing.value) pause()
    else play()
  }

  function exitPreview(): void {
    pause()
    previewMode.value = 'edit'
    isolateElementId.value = null
    timeSec.value = 0
  }

  function previewElement(elementId: string): void {
    isolateElementId.value = elementId
    previewMode.value = 'element'
    pause()
  }

  function resetForSceneChange(): void {
    isolateElementId.value = null
    if (previewMode.value === 'element') previewMode.value = 'scene'
  }

  onScopeDispose(() => stopRaf())

  return {
    timeSec: readonly(timeSec),
    playing: readonly(playing),
    loop: readonly(loop),
    previewMode: readonly(previewMode),
    isolateElementId: readonly(isolateElementId),
    play,
    pause,
    restart,
    seek,
    toggle,
    exitPreview,
    previewElement,
    resetForSceneChange,
    setLoop(value: boolean) {
      loop.value = value
    },
    setPreviewMode(mode: StoryflowPreviewMode) {
      previewMode.value = mode
    },
  }
}