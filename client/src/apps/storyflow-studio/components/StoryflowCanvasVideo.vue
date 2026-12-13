<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

const props = defineProps<{
  src: string
  localTimeSec: number
  startTime: number
  endTime: number
  sourceDurationSec: number
}>()

const videoRef = ref<HTMLVideoElement | null>(null)

function syncPlaybackTime(): void {
  const video = videoRef.value
  if (!video) return
  const local = props.localTimeSec
  if (local < props.startTime - 0.02 || local > props.endTime + 0.02) return
  const clipTime = Math.max(0, Math.min(props.sourceDurationSec, local - props.startTime))
  if (Math.abs(video.currentTime - clipTime) > 0.04) {
    video.currentTime = clipTime
  }
}

watch(() => props.localTimeSec, syncPlaybackTime)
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