import { effectiveTrimDurationSec, sanitizeVoiceoverBinding, type StoryflowVoiceoverBinding } from '@shared/storyflowVoiceover'
import { computed, onBeforeUnmount, ref, shallowRef, watch, type Ref } from 'vue'

export type PreviewPlayerState = 'idle' | 'playing' | 'paused' | 'ended'

function clampTime(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function useAudioPreviewPlayer(
  src: Ref<string | null>,
  binding: Ref<StoryflowVoiceoverBinding | null>,
  assetDurationSec: Ref<number>,
) {
  const audio = shallowRef<HTMLAudioElement | null>(null)
  const state = ref<PreviewPlayerState>('idle')
  const currentTimeSec = ref(0)
  const volume = ref(1)

  const trimStart = computed(() => binding.value?.trim.startSec ?? 0)
  const trimEnd = computed(() => {
    const total = assetDurationSec.value
    const end = binding.value?.trim.endSec
    return end === null || end === undefined ? total : end
  })
  const playableDurationSec = computed(() =>
    binding.value ? effectiveTrimDurationSec(binding.value.trim, assetDurationSec.value) : assetDurationSec.value,
  )

  function disposeAudio(): void {
    const el = audio.value
    if (!el) return
    el.pause()
    el.removeAttribute('src')
    el.load()
    audio.value = null
  }

  function ensureAudio(url: string): HTMLAudioElement {
    if (audio.value && audio.value.src === url) return audio.value
    disposeAudio()
    const el = new Audio(url)
    el.preload = 'metadata'
    audio.value = el
    el.addEventListener('play', () => {
      state.value = 'playing'
    })
    el.addEventListener('pause', () => {
      if (el.ended || el.currentTime >= trimEnd.value - 0.02) state.value = 'ended'
      else state.value = 'paused'
    })
    el.addEventListener('timeupdate', () => {
      const rel = Math.max(0, el.currentTime - trimStart.value)
      currentTimeSec.value = rel
      if (el.currentTime >= trimEnd.value - 0.02) {
        el.pause()
        el.currentTime = trimEnd.value
        state.value = 'ended'
        currentTimeSec.value = playableDurationSec.value
      }
    })
    el.addEventListener('ended', () => {
      state.value = 'ended'
      currentTimeSec.value = playableDurationSec.value
    })
    return el
  }

  function applyVolume(): void {
    const el = audio.value
    if (!el) return
    const gain = binding.value?.volume ?? 1
    el.volume = clampTime(volume.value * gain, 0, 1)
  }

  watch(
    src,
    (url) => {
      disposeAudio()
      state.value = 'idle'
      currentTimeSec.value = 0
      if (!url) return
      ensureAudio(url)
      applyVolume()
    },
    { immediate: true },
  )

  watch(
    () => binding.value?.volume,
    () => applyVolume(),
  )

  watch(volume, () => applyVolume())

  function seekRelative(sec: number): void {
    const el = audio.value
    if (!el) return
    const next = clampTime(sec, 0, playableDurationSec.value)
    el.currentTime = trimStart.value + next
    currentTimeSec.value = next
  }

  async function play(): Promise<void> {
    const url = src.value
    if (!url) return
    const el = ensureAudio(url)
    applyVolume()
    if (state.value === 'ended' || el.currentTime < trimStart.value || el.currentTime >= trimEnd.value) {
      el.currentTime = trimStart.value
      currentTimeSec.value = 0
    }
    try {
      await el.play()
    } catch {
      state.value = 'paused'
    }
  }

  function pause(): void {
    audio.value?.pause()
  }

  function restart(): void {
    seekRelative(0)
    void play()
  }

  function stop(): void {
    const el = audio.value
    if (!el) return
    el.pause()
    el.currentTime = trimStart.value
    currentTimeSec.value = 0
    state.value = 'idle'
  }

  onBeforeUnmount(() => {
    disposeAudio()
  })

  return {
    state,
    currentTimeSec,
    playableDurationSec,
    volume,
    play,
    pause,
    restart,
    stop,
    seekRelative,
    sanitizeBinding: (next: StoryflowVoiceoverBinding) =>
      sanitizeVoiceoverBinding(next, assetDurationSec.value),
  }
}