<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { ImagePlus, Pause, Play } from '@/lib/riboIcons'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { computed, ref, watch } from 'vue'
import { useScreensaverStore } from '../stores/screensaver'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'

const store = useScreensaverStore()
const { t } = useI18n()
const videoRef = ref<HTMLVideoElement | null>(null)
const videoBackRef = ref<HTMLVideoElement | null>(null)
const playing = ref(false)
const audioRef = ref<HTMLAudioElement | null>(null)

const foregroundFit = computed(() => {
  if (store.fit === 'cover') return 'object-cover'
  return 'object-contain'
})

const showBlur = computed(() => store.fit === 'blur')

function syncVideoElements() {
  const main = videoRef.value
  const back = videoBackRef.value
  if (!main || !back || store.mediaKind !== 'video') return
  if (showBlur.value && playing.value && !main.paused) {
    back.currentTime = main.currentTime
  }
}

function togglePlay() {
  const video = videoRef.value
  const back = videoBackRef.value
  if (!video) return
  if (video.paused) {
    void video.play().then(() => {
      playing.value = true
      if (back && showBlur.value) {
        back.currentTime = video.currentTime
        void back.play().catch(() => undefined)
      }
    })
  } else {
    video.pause()
    back?.pause()
    playing.value = false
  }
}

watch(
  () => store.audioUrl,
  (url) => {
    const audio = audioRef.value
    if (!audio) return
    if (url && store.audioMode === 'upload') {
      audio.src = url
      audio.loop = store.loopAudio
      audio.volume = store.audioVolume
    } else {
      audio.removeAttribute('src')
    }
  },
)

watch(
  () => store.objectUrl,
  () => {
    playing.value = false
  },
)
</script>

<template>
  <div class="flex h-full flex-col">
    <div class="flex flex-1 items-center justify-center">
      <div
        class="relative w-full max-h-full overflow-hidden rounded-lg border border-line shadow-lg"
        style="aspect-ratio: 16 / 9"
        :style="{ backgroundColor: store.backgroundColor }"
      >
        <template v-if="store.objectUrl">
          <!-- Blur background -->
          <img
            v-if="store.mediaKind === 'image' && showBlur"
            :src="store.objectUrl"
            alt=""
            class="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl"
          />
          <video
            v-if="store.mediaKind === 'video' && showBlur"
            ref="videoBackRef"
            :src="store.objectUrl"
            class="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl"
            muted
            playsinline
          />

          <!-- Foreground -->
          <img
            v-if="store.mediaKind === 'image'"
            :src="store.objectUrl"
            alt=""
            class="absolute inset-0 h-full w-full"
            :class="foregroundFit"
          />
          <video
            v-else
            ref="videoRef"
            :src="store.objectUrl"
            class="absolute inset-0 h-full w-full"
            :class="foregroundFit"
            playsinline
            :loop="store.mode === 'loop'"
            muted
            @timeupdate="syncVideoElements"
            @play="playing = true"
            @pause="playing = false"
          />
        </template>
        <AppEmptyState
          v-else
          fill
          surface="dark"
          class="absolute inset-0 z-[1] px-4"
          :title="t(S('preview.emptyTitle'))"
          :text="t(S('preview.emptyDescription'))"
        >
          <template #icon><ImagePlus :size="16" /></template>
        </AppEmptyState>

        <Button
          v-if="store.mediaKind === 'video'"
          class="absolute bottom-3 left-3 z-10"
          type="button"
          @click="togglePlay"
        >
          <Play v-if="!playing" :size="16" />
          <Pause v-else :size="16" />
          {{ playing ? t('common.pause') : t('common.play') }}
        </Button>
      </div>
    </div>
    <audio ref="audioRef" class="hidden" />
    <dl class="mt-3 grid grid-cols-3 gap-2 text-xs text-zinc-500">
      <div>
        <dt class="text-zinc-600">{{ t(S('preview.fit')) }}</dt>
        <dd class="text-zinc-300 capitalize">{{ store.fit }}</dd>
      </div>
      <div>
        <dt class="text-zinc-600">{{ t(S('preview.duration')) }}</dt>
        <dd class="text-zinc-300">{{ store.durationLabel }}</dd>
      </div>
      <div>
        <dt class="text-zinc-600">{{ t(S('preview.output')) }}</dt>
        <dd class="text-zinc-300">
          {{ t(S('preview.outputValue'), { width: store.outputWidth, height: store.outputHeight, fps: store.fps }) }}
        </dd>
      </div>
    </dl>
  </div>
</template>
