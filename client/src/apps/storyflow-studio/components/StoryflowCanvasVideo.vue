<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

const props = defineProps<{
  src: string
  localTimeSec: number
  startTime: number
  endTime: number
  sourceDurationSec: number
  playing?: boolean
}>()

const videoRef = ref<HTMLVideoElement | null>(null)

function isInClipRange(local: number): boolean {
  return local >= props.startTime - 0.02 && local <= props.endTime + 0.02
}

function clipTimeAt(local: number): number {
  return Math.max(0, Math.min(props.sourceDurationSec, local - props.startTime))
}

function syncPlaybackTime(): void {
  const video = videoRef.value
  if (!video) return
  const local = props.localTimeSec
  if (!isInClipRange(local)) {
    video.pause()
    return
  }
  const target = clipTimeAt(local)
  const applyTime = (): void => {
    if (Math.abs(video.currentTime - target) > 0.04) {
      video.currentTime = target
    }
    if (props.playing) {
      void video.play().catch(() => undefined)
    } else {
      video.pause()
    }
  }
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    applyTime()
  } else {
    video.addEventListener('loadeddata', applyTime, { once: true })
  }
}

watch(() => props.localTimeSec, syncPlaybackTime)
watch(() => props.playing, syncPlaybackTime)
watch(() => props.src, () => {
  const video = videoRef.value
  if (video) video.load()
  syncPlaybackTime()
})

onMounted(() => syncPlaybackTime())
</script>

<template>
  <video
    ref="videoRef"
    :src="src"
    class="pointer-events-none h-full w-full object-contain"
    muted
    playsinline
    preload="auto"
  />
</template>