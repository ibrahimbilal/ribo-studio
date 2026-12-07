import { onBeforeUnmount, ref, shallowRef, watch, type Ref } from 'vue'

export function useLiveWaveform(active: Ref<boolean>, stream: Ref<MediaStream | null>) {
  const levels = ref<number[]>(new Array(48).fill(0))
  const audioContext = shallowRef<AudioContext | null>(null)
  const analyser = shallowRef<AnalyserNode | null>(null)
  const rafId = ref(0)
  let sourceNode: MediaStreamAudioSourceNode | null = null

  function stopLoop(): void {
    if (rafId.value) {
      cancelAnimationFrame(rafId.value)
      rafId.value = 0
    }
  }

  function disposeNodes(): void {
    stopLoop()
    sourceNode?.disconnect()
    sourceNode = null
    analyser.value?.disconnect()
    analyser.value = null
    if (audioContext.value) {
      void audioContext.value.close().catch(() => undefined)
      audioContext.value = null
    }
    levels.value = new Array(48).fill(0)
  }

  function tick(): void {
    const node = analyser.value
    if (!node) return
    const bins = new Uint8Array(node.frequencyBinCount)
    node.getByteFrequencyData(bins)
    const bucketSize = Math.max(1, Math.floor(bins.length / levels.value.length))
    const next: number[] = []
    for (let i = 0; i < levels.value.length; i += 1) {
      let sum = 0
      const start = i * bucketSize
      for (let j = 0; j < bucketSize; j += 1) sum += bins[start + j] ?? 0
      next.push(sum / bucketSize / 255)
    }
    levels.value = next
    rafId.value = requestAnimationFrame(tick)
  }

  function attach(nextStream: MediaStream): void {
    disposeNodes()
    const context = new AudioContext()
    const nextAnalyser = context.createAnalyser()
    nextAnalyser.fftSize = 256
    nextAnalyser.smoothingTimeConstant = 0.75
    sourceNode = context.createMediaStreamSource(nextStream)
    sourceNode.connect(nextAnalyser)
    audioContext.value = context
    analyser.value = nextAnalyser
    void context.resume()
    rafId.value = requestAnimationFrame(tick)
  }

  watch(
    [active, stream],
    ([isActive, mediaStream]) => {
      if (!isActive || !mediaStream) {
        disposeNodes()
        return
      }
      attach(mediaStream)
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    disposeNodes()
  })

  return { levels }
}