<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  src: string
  objectPosition?: string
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
  const intoClip = Math.max(0, local - props.startTime)
  const clipSpan = Math.max(0.01, props.endTime - props.startTime)
  return Math.min(props.sourceDurationSec, Math.min(intoClip, clipSpan))
}

function syncPlaybackTime(): void {
  const video = videoRef.value
  if (!video) return
  const local = props.localTimeSec
  if (!isInClipRange(local)) {
    if (!video.paused) video.pause()
    return
  }
  const target = clipTimeAt(local)
  const drift = Math.abs(video.currentTime - target)
  if (props.playing) {
    if (drift > 0.25) video.currentTime = target
    if (video.paused) void video.play().catch(() => undefined)
    return
  }
  if (!video.paused) video.pause()
  if (drift > 0.04) video.currentTime = target
}

watch(() => props.localTimeSec, syncPlaybackTime)
watch(() => props.playing, syncPlaybackTime)
watch(
  () => props.src,
  () => {
    const video = videoRef.value
    if (video) video.load()
    syncPlaybackTime()
  },
)

onMounted(() => syncPlaybackTime())
onBeforeUnmount(() => {
  const video = videoRef.value
  if (video && !video.paused) video.pause()
})
</script>

<template>
  <video
    ref="videoRef"
    :src="src"
    class="pointer-events-none h-full w-full object-contain"
    :style="props.objectPosition ? { objectPosition: props.objectPosition } : undefined"
    muted
    playsinline
    preload="auto"
    @loadedmetadata="syncPlaybackTime"
    @loadeddata="syncPlaybackTime"
  />
</template>
