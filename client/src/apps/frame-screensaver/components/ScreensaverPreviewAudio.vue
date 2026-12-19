<script setup lang="ts">
import {
  AudioLines,
  Pause,
  Play,
  Repeat,
  SixteenthNotes,
  Volume2,
  VolumeX,
} from '@/lib/riboIcons'
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import AudioPreviewVolumeSlider from '../../../components/audio/AudioPreviewVolumeSlider.vue'
import * as api from '../../../lib/api'
import { formatClock } from '../../../lib/format'
import { useScreensaverStore } from '../stores/screensaver'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'
import { DEFAULT_SCREENSAVER_SOUND_EFFECT_ITEM } from '@shared/screensaverSoundEffects'

type PlaylistTrack = {
  index: number
  name: string
  url: string
  duration: number
  trimStart: number
  trimEnd: number
}

type TimelineSegment = {
  track: PlaylistTrack
  start: number
  length: number
}

type SfxBarUi = {
  playing: boolean
  volumeBeforeMute: number
  previewLoop: boolean
  ready: boolean
  seeking: boolean
  timelineTime: number
  duration: number
}

function defaultSfxBarUi(): SfxBarUi {
  return {
    playing: false,
    volumeBeforeMute: DEFAULT_SCREENSAVER_SOUND_EFFECT_ITEM.volume,
    previewLoop: true,
    ready: false,
    seeking: false,
    timelineTime: 0,
    duration: 0,
  }
}

const store = useScreensaverStore()
const { t } = useI18n()
const audioEl = ref<HTMLAudioElement | null>(null)
const playing = ref(false)
const volumeBeforeMute = ref(100)
const timelineTime = ref(0)
const ready = ref(false)
const seeking = ref(false)
const tracks = ref<PlaylistTrack[]>([])
const trackIndex = ref(0)
const playlistError = ref<string | null>(null)

const sfxAudioEls = reactive<Record<string, HTMLAudioElement | null>>({})
const sfxUi = reactive<Record<string, SfxBarUi>>({})

let playlistLoadId = 0
let advanceLock = false

const visible = computed(
  () => store.audioMode === 'upload' && Boolean(store.audioUrl) && store.audioAvailability === 'available',
)

const previewItemIds = computed(() => {
  if (!store.soundEffectsEnabled) return []
  return store.soundEffectItems.map((item) => item.id)
})

const segments = computed<TimelineSegment[]>(() => {
  let offset = 0
  return tracks.value.map((track) => {
    const length = Math.max(0, track.trimEnd - track.trimStart || track.duration)
    const segment = { track, start: offset, length }
    offset += length
    return segment
  })
})

const totalDuration = computed(() => segments.value.reduce((sum, segment) => sum + segment.length, 0))
const currentSegment = computed(() => segments.value[trackIndex.value] ?? null)
const isPlaylist = computed(() => tracks.value.length > 1)
const progress = computed(() => {
  if (totalDuration.value <= 0) return 0
  return Math.min(100, Math.max(0, (timelineTime.value / totalDuration.value) * 100))
})
const boundaryMarks = computed(() => {
  if (totalDuration.value <= 0 || segments.value.length < 2) return []
  return segments.value.slice(1).map((segment) => ({
    percent: (segment.start / totalDuration.value) * 100,
  }))
})
const label = computed(
  () => currentSegment.value?.track.name || store.audioFileName || t(S('previewAudio.fallbackLabel')),
)

const volumePercent = computed({
  get: () => Math.round(Math.max(0, Math.min(1, store.audioVolume)) * 100),
  set: (value: number) => {
    const next = Number(value)
    store.audioVolume = Number.isFinite(next) ? Math.max(0, Math.min(100, Math.round(next))) / 100 : store.audioVolume
  },
})

const isMuted = computed(() => volumePercent.value <= 0)

function ensureSfxUi(itemId: string): SfxBarUi {
  if (!sfxUi[itemId]) sfxUi[itemId] = defaultSfxBarUi()
  return sfxUi[itemId]
}

function sfxItem(itemId: string) {
  return store.soundEffectItems.find((row) => row.id === itemId) ?? null
}

function sfxLayer(itemId: string) {
  const row = sfxItem(itemId)
  if (!row?.audioFileId) return null
  const runtime = store.soundEffectRuntime[row.id]
  if (runtime?.availability !== 'available' || !runtime.url) return null
  return { item: row, url: runtime.url }
}

function sfxLabel(itemId: string) {
  return sfxItem(itemId)?.fileName || t(S('previewSoundEffect.fallbackLabel'))
}

function sfxProgress(itemId: string) {
  const ui = ensureSfxUi(itemId)
  if (ui.duration <= 0) return 0
  return Math.min(100, Math.max(0, (ui.timelineTime / ui.duration) * 100))
}

function sfxVolumePercent(itemId: string) {
  return sfxItem(itemId)?.volume ?? 0
}

function setSfxVolumePercent(itemId: string, value: number) {
  if (!sfxItem(itemId)) return
  store.setSoundEffectEntryVolume(itemId, value)
}

function sfxVolumeDisabled(itemId: string) {
  const ui = ensureSfxUi(itemId)
  return !ui.ready || !sfxItem(itemId)?.audioFileId
}

function sfxIsMuted(itemId: string) {
  return sfxVolumePercent(itemId) <= 0
}

function setSfxAudioRef(itemId: string, el: unknown) {
  if (el instanceof HTMLAudioElement) {
    sfxAudioEls[itemId] = el
    bindSfxSource(itemId)
  } else if (el == null) delete sfxAudioEls[itemId]
}

function trackWindow(track: PlaylistTrack): { start: number; end: number; length: number } {
  const start = track.trimStart
  const end = track.trimEnd > track.trimStart ? track.trimEnd : Math.max(track.trimStart, track.duration)
  return { start, end, length: Math.max(0, end - start) }
}

function locateTimeline(time: number): { index: number; local: number } {
  const total = totalDuration.value
  const clamped = Math.max(0, Math.min(total > 0 ? total : time, time))
  for (let index = 0; index < segments.value.length; index += 1) {
    const segment = segments.value[index]!
    const end = segment.start + segment.length
    if (clamped < end || index === segments.value.length - 1) {
      return {
        index,
        local: segment.track.trimStart + Math.max(0, Math.min(segment.length, clamped - segment.start)),
      }
    }
  }
  const last = segments.value[segments.value.length - 1]
  if (!last) return { index: 0, local: 0 }
  return { index: last.track.index, local: last.track.trimEnd }
}

function syncFromElement() {
  const audio = audioEl.value
  const segment = currentSegment.value
  if (!audio || !segment) return
  const absolute = Number.isFinite(audio.currentTime) ? audio.currentTime : segment.track.trimStart
  if (!seeking.value) {
    timelineTime.value = segment.start + Math.max(0, absolute - segment.track.trimStart)
  }
  const { end } = trackWindow(segment.track)
  if (!seeking.value && !advanceLock && playing.value && absolute >= end - 0.05) {
    void advanceTrack(1)
  }
}

function applyPlaybackSettings() {
  const audio = audioEl.value
  if (!audio) return
  audio.loop = store.loopAudio && !isPlaylist.value
  audio.volume = Math.max(0, Math.min(1, store.audioVolume))
}

async function togglePlay() {
  const audio = audioEl.value
  const segment = currentSegment.value
  if (!audio || !ready.value || !segment) return
  if (audio.paused) {
    const { start, end } = trackWindow(segment.track)
    if (audio.currentTime < start || audio.currentTime >= end - 0.05) {
      try {
        audio.currentTime = start
      } catch {
        // ignore
      }
      timelineTime.value = segment.start
    }
    try {
      await audio.play()
      playing.value = true
    } catch {
      playing.value = false
    }
    return
  }
  audio.pause()
  playing.value = false
}

function toggleMute() {
  if (volumePercent.value > 0) {
    volumeBeforeMute.value = volumePercent.value
    volumePercent.value = 0
  } else {
    volumePercent.value = volumeBeforeMute.value > 0 ? volumeBeforeMute.value : 100
  }
  applyPlaybackSettings()
}

async function seekTimeline(next: number) {
  if (!Number.isFinite(next) || segments.value.length === 0) return
  const total = totalDuration.value
  const clamped = Math.max(0, Math.min(total > 0 ? total : next, next))
  timelineTime.value = clamped
  const spot = locateTimeline(clamped)
  if (spot.index !== trackIndex.value) {
    trackIndex.value = spot.index
    await bindCurrentTrack({ autoplay: playing.value, localTime: spot.local })
    return
  }
  const audio = audioEl.value
  if (!audio) return
  try {
    audio.currentTime = spot.local
  } catch {
    // ignore
  }
}

function onSeekInput(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  seeking.value = true
  void seekTimeline(Number(target.value))
}

function onSeekCommit(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  seeking.value = true
  void seekTimeline(Number(target.value))
}

function onSeeked() {
  seeking.value = false
  syncFromElement()
}

function stopPlayback() {
  const audio = audioEl.value
  if (!audio) return
  audio.pause()
  playing.value = false
}

async function bindCurrentTrack(opts: { autoplay?: boolean; localTime?: number } = {}) {
  await nextTick()
  const audio = audioEl.value
  const segment = currentSegment.value
  if (!audio || !segment) return
  const wasPlaying = opts.autoplay ?? playing.value
  const { start } = trackWindow(segment.track)
  const local = opts.localTime != null ? opts.localTime : start
  stopPlayback()
  ready.value = false
  timelineTime.value = segment.start + Math.max(0, local - start)
  if (audio.getAttribute('src') !== segment.track.url) {
    audio.src = segment.track.url
    audio.load()
  } else {
    try {
      audio.currentTime = local
    } catch {
      // ignore
    }
    ready.value = audio.readyState >= 1
  }
  applyPlaybackSettings()
  if (wasPlaying) {
    try {
      await audio.play()
      playing.value = true
    } catch {
      playing.value = false
    }
  }
}

async function advanceTrack(step: number) {
  if (tracks.value.length === 0 || advanceLock) return
  advanceLock = true
  try {
    const count = tracks.value.length
    let next = trackIndex.value + step
    if (next >= count) {
      if (!store.loopAudio) {
        stopPlayback()
        trackIndex.value = count - 1
        timelineTime.value = totalDuration.value
        return
      }
      next = 0
    } else if (next < 0) {
      next = 0
    }
    trackIndex.value = next
    await bindCurrentTrack({ autoplay: true })
  } finally {
    advanceLock = false
  }
}

function onEnded() {
  if (isPlaylist.value) {
    void advanceTrack(1)
    return
  }
  playing.value = false
  if (store.loopAudio) return
  timelineTime.value = 0
}

function fallbackTracks(): PlaylistTrack[] {
  const url = store.audioUrl
  if (!url) return []
  const durationSec = store.audioDurationSec != null && store.audioDurationSec > 0 ? store.audioDurationSec : 0
  return [
    {
      index: 0,
      name: store.audioFileName || t(S('previewAudio.fallbackLabel')),
      url,
      duration: durationSec,
      trimStart: 0,
      trimEnd: durationSec,
    },
  ]
}

async function loadPlaylist() {
  const loadId = ++playlistLoadId
  playlistError.value = null
  if (!visible.value) {
    tracks.value = []
    trackIndex.value = 0
    timelineTime.value = 0
    return
  }

  const assetId = store.audioAssetId
  if (!assetId) {
    tracks.value = fallbackTracks()
    trackIndex.value = 0
    await bindCurrentTrack({ autoplay: false })
    return
  }

  try {
    const meta = await api.fetchScreensaverAudioMeta(assetId)
    if (loadId !== playlistLoadId) return
    if (!meta) {
      tracks.value = fallbackTracks()
      trackIndex.value = 0
      await bindCurrentTrack({ autoplay: false })
      return
    }
    const metaTracks = meta.tracks && meta.tracks.length > 0 ? meta.tracks : null
    if (meta.hasRecipe && metaTracks && metaTracks.length > 1) {
      tracks.value = metaTracks.map((track) => ({
        index: track.index,
        name: track.name,
        url: api.screensaverAudioTrackUrl(assetId, track.index),
        duration: track.duration,
        trimStart: track.trimStart,
        trimEnd: track.trimEnd > track.trimStart ? track.trimEnd : track.duration,
      }))
    } else if (metaTracks && metaTracks.length === 1) {
      const track = metaTracks[0]!
      tracks.value = [
        {
          index: 0,
          name: track.name || meta.name,
          url: store.audioUrl || api.screensaverAudioUrl(assetId),
          duration: track.duration || meta.duration,
          trimStart: track.trimStart,
          trimEnd: track.trimEnd > track.trimStart ? track.trimEnd : track.duration || meta.duration,
        },
      ]
    } else {
      tracks.value = [
        {
          index: 0,
          name: meta.name,
          url: store.audioUrl || api.screensaverAudioUrl(assetId),
          duration: meta.duration,
          trimStart: 0,
          trimEnd: meta.duration,
        },
      ]
    }
    trackIndex.value = 0
    await bindCurrentTrack({ autoplay: false })
  } catch (error) {
    if (loadId !== playlistLoadId) return
    playlistError.value = error instanceof Error ? error.message : t(S('previewAudio.loadError'))
    tracks.value = fallbackTracks()
    trackIndex.value = 0
    await bindCurrentTrack({ autoplay: false })
  }
}

function onLoadedMetadata() {
  ready.value = true
  const audio = audioEl.value
  const segment = currentSegment.value
  if (audio && segment) {
    const { start } = trackWindow(segment.track)
    try {
      if (Math.abs(audio.currentTime - start) > 0.05 && timelineTime.value <= segment.start + 0.05) {
        audio.currentTime = start
      }
    } catch {
      // ignore
    }
  }
  syncFromElement()
  applyPlaybackSettings()
}

function applySfxPlaybackSettings(itemId: string) {
  const audio = sfxAudioEls[itemId]
  const layer = sfxLayer(itemId)
  const item = sfxItem(itemId)
  if (!audio || !layer || !item) return
  const ui = ensureSfxUi(itemId)
  audio.loop = ui.previewLoop
  audio.volume = Math.max(0, Math.min(1, item.volume / 100))
}

function syncSfxFromElement(itemId: string) {
  const audio = sfxAudioEls[itemId]
  const ui = ensureSfxUi(itemId)
  if (!audio || ui.seeking) return
  if (Number.isFinite(audio.currentTime)) ui.timelineTime = audio.currentTime
}

function stopSfxPlayback(itemId: string) {
  const audio = sfxAudioEls[itemId]
  if (!audio) return
  audio.pause()
  ensureSfxUi(itemId).playing = false
}

async function toggleSfxPlay(itemId: string) {
  const audio = sfxAudioEls[itemId]
  const ui = ensureSfxUi(itemId)
  if (!audio || !ui.ready) return
  if (audio.paused) {
    try {
      await audio.play()
      ui.playing = true
    } catch {
      ui.playing = false
    }
    return
  }
  stopSfxPlayback(itemId)
}

function toggleSfxMute(itemId: string) {
  const ui = ensureSfxUi(itemId)
  const current = sfxVolumePercent(itemId)
  if (current > 0) {
    ui.volumeBeforeMute = current
    setSfxVolumePercent(itemId, 0)
  } else {
    const fallback = DEFAULT_SCREENSAVER_SOUND_EFFECT_ITEM.volume
    setSfxVolumePercent(itemId, ui.volumeBeforeMute > 0 ? ui.volumeBeforeMute : fallback)
  }
  applySfxPlaybackSettings(itemId)
}

function toggleSfxLoop(itemId: string) {
  const ui = ensureSfxUi(itemId)
  ui.previewLoop = !ui.previewLoop
  applySfxPlaybackSettings(itemId)
}

function onSfxSeekInput(itemId: string, event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  const ui = ensureSfxUi(itemId)
  ui.seeking = true
  ui.timelineTime = Number(target.value)
  const audio = sfxAudioEls[itemId]
  if (!audio) return
  try {
    audio.currentTime = ui.timelineTime
  } catch {
    // ignore
  }
}

function onSfxSeekCommit(itemId: string) {
  const ui = ensureSfxUi(itemId)
  ui.seeking = false
  syncSfxFromElement(itemId)
}

function onSfxLoadedMetadata(itemId: string) {
  const ui = ensureSfxUi(itemId)
  ui.ready = true
  const audio = sfxAudioEls[itemId]
  if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
    ui.duration = audio.duration
  }
  applySfxPlaybackSettings(itemId)
  syncSfxFromElement(itemId)
}

function onSfxEnded(itemId: string) {
  const ui = ensureSfxUi(itemId)
  if (ui.previewLoop) return
  ui.playing = false
  ui.timelineTime = 0
}

function bindSfxSource(itemId: string) {
  const audio = sfxAudioEls[itemId]
  const nextUrl = sfxLayer(itemId)?.url ?? null
  const ui = ensureSfxUi(itemId)
  if (!audio) return

  if (!nextUrl) {
    stopSfxPlayback(itemId)
    ui.ready = false
    ui.duration = 0
    ui.timelineTime = 0
    audio.removeAttribute('src')
    audio.load()
    return
  }

  try {
    const current = new URL(audio.src, window.location.origin).pathname
    const next = new URL(nextUrl, window.location.origin).pathname
    if (current === next) {
      applySfxPlaybackSettings(itemId)
      return
    }
  } catch {
    // load below
  }

  stopSfxPlayback(itemId)
  ui.ready = false
  ui.duration = 0
  ui.timelineTime = 0
  audio.src = nextUrl
  audio.load()
  applySfxPlaybackSettings(itemId)
}

function cleanupSfxBar(itemId: string) {
  stopSfxPlayback(itemId)
  const audio = sfxAudioEls[itemId]
  if (audio) {
    audio.removeAttribute('src')
    audio.load()
  }
  delete sfxAudioEls[itemId]
  delete sfxUi[itemId]
}

function syncSfxBars() {
  const active = new Set(previewItemIds.value)
  for (const id of Object.keys(sfxUi)) {
    if (!active.has(id)) cleanupSfxBar(id)
  }
  for (const itemId of previewItemIds.value) {
    ensureSfxUi(itemId)
    bindSfxSource(itemId)
  }
}

watch(
  () => [visible.value, store.audioUrl, store.audioAssetId, store.audioAvailability] as const,
  () => {
    void loadPlaylist()
  },
  { flush: 'post', immediate: true },
)

watch(
  () => [store.audioVolume, store.loopAudio, isPlaylist.value] as const,
  () => applyPlaybackSettings(),
)

watch(
  () =>
    previewItemIds.value.map((id) => ({
      id,
      url: sfxLayer(id)?.url ?? null,
      volume: sfxItem(id)?.volume,
    })),
  () => syncSfxBars(),
  { flush: 'post', immediate: true, deep: true },
)

watch(
  () => store.soundEffectItems.map((item) => ({ id: item.id, volume: item.volume })),
  () => {
    for (const itemId of previewItemIds.value) applySfxPlaybackSettings(itemId)
  },
  { deep: true },
)

onBeforeUnmount(() => {
  playlistLoadId += 1
  stopPlayback()
  const audio = audioEl.value
  if (audio) {
    audio.removeAttribute('src')
    audio.load()
  }
  for (const itemId of [...previewItemIds.value, ...Object.keys(sfxUi)]) {
    cleanupSfxBar(itemId)
  }
})
</script>

<template>
  <div v-if="visible" class="mt-3 shrink-0 rounded-lg border border-line bg-elevated/90 px-3 py-2">
    <div class="flex min-w-0 items-center gap-3 text-zinc-200">
      <button
        class="cursor-pointer disabled:cursor-default disabled:opacity-40"
        type="button"
        :aria-label="playing ? t(S('previewAudio.pauseAria')) : t(S('previewAudio.playAria'))"
        :title="playing ? t(S('previewAudio.pauseTitle')) : t(S('previewAudio.playTitle'))"
        :disabled="!ready"
        @click="togglePlay"
      >
        <Pause v-if="playing" :size="18" />
        <Play v-else :size="18" />
      </button>
      <div class="flex shrink-0 items-center gap-1.5">
        <button
          class="cursor-pointer"
          type="button"
          :aria-label="isMuted ? t(S('previewAudio.unmuteAria')) : t(S('previewAudio.muteAria'))"
          :title="isMuted ? t(S('previewAudio.unmuteTitle')) : t(S('previewAudio.muteTitle'))"
          @click="toggleMute"
        >
          <VolumeX v-if="isMuted" :size="18" />
          <Volume2 v-else :size="18" />
        </button>
        <AudioPreviewVolumeSlider
          v-model="volumePercent"
          :ariaLabel="t(S('previewAudio.volume'))"
          :disabled="!ready"
        />
      </div>
      <SixteenthNotes class="hidden size-4 shrink-0 text-zinc-500 sm:block" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate text-sm text-zinc-300" :title="label">{{ label }}</span>
      <span class="shrink-0 text-sm tabular-nums text-zinc-400">
        {{ formatClock(timelineTime) }} / {{ formatClock(totalDuration) }}
      </span>
    </div>
    <div class="relative mt-2">
      <div
        v-for="(mark, index) in boundaryMarks"
        :key="index"
        class="pointer-events-none absolute top-0 z-10 h-3 w-px -translate-x-1/2 bg-zinc-500"
        :style="{ left: `${mark.percent}%` }"
        aria-hidden="true"
      />
      <input
        class="preview-seek relative z-0"
        type="range"
        min="0"
        :max="Math.max(totalDuration, 0.01)"
        step="0.01"
        :value="Math.min(timelineTime, totalDuration || timelineTime)"
        :disabled="!ready || totalDuration <= 0"
        :style="{ '--progress': `${progress}%` }"
        :aria-label="t(S('previewAudio.seekAria'))"
        @pointerdown="seeking = true"
        @input="onSeekInput"
        @change="onSeekCommit"
        @pointerup="onSeekCommit"
        @pointercancel="onSeeked"
      />
    </div>
    <p v-if="playlistError" class="mt-1 text-xs text-amber-300">{{ playlistError }}</p>
    <audio
      ref="audioEl"
      class="hidden"
      preload="metadata"
      @loadedmetadata="onLoadedMetadata"
      @durationchange="syncFromElement"
      @timeupdate="syncFromElement"
      @seeked="onSeeked"
      @play="playing = true"
      @pause="playing = false"
      @ended="onEnded"
      @error="ready = false"
    />
  </div>

  <div v-if="store.soundEffectsEnabled" class="mt-2 flex shrink-0 flex-col gap-2">
    <div
      v-for="itemId in previewItemIds"
      :key="itemId"
      class="shrink-0 rounded-lg border border-line bg-elevated/90 px-3 py-2"
    >
      <div class="flex min-w-0 items-center gap-3 text-zinc-200">
        <button
          class="cursor-pointer disabled:cursor-default disabled:opacity-40"
          type="button"
          :aria-label="
            ensureSfxUi(itemId).playing ? t(S('previewAudio.pauseAria')) : t(S('previewAudio.playAria'))
          "
          :title="
            ensureSfxUi(itemId).playing ? t(S('previewAudio.pauseTitle')) : t(S('previewAudio.playTitle'))
          "
          :disabled="!ensureSfxUi(itemId).ready"
          @click="toggleSfxPlay(itemId)"
        >
          <Pause v-if="ensureSfxUi(itemId).playing" :size="18" />
          <Play v-else :size="18" />
        </button>
        <div class="flex shrink-0 items-center gap-1.5">
          <button
            class="cursor-pointer"
            type="button"
            :aria-label="sfxIsMuted(itemId) ? t(S('previewAudio.unmuteAria')) : t(S('previewAudio.muteAria'))"
            :title="sfxIsMuted(itemId) ? t(S('previewAudio.unmuteTitle')) : t(S('previewAudio.muteTitle'))"
            @click="toggleSfxMute(itemId)"
          >
            <VolumeX v-if="sfxIsMuted(itemId)" :size="18" />
            <Volume2 v-else :size="18" />
          </button>
          <AudioPreviewVolumeSlider
            :model-value="sfxVolumePercent(itemId)"
            :ariaLabel="t(S('previewSoundEffect.volume'))"
            :disabled="sfxVolumeDisabled(itemId)"
            @update:model-value="setSfxVolumePercent(itemId, $event)"
          />
        </div>
        <button
          class="cursor-pointer rounded p-0.5 disabled:cursor-default disabled:opacity-40"
          type="button"
          :class="ensureSfxUi(itemId).previewLoop ? 'text-brand' : 'text-zinc-400 hover:text-zinc-200'"
          :aria-label="
            ensureSfxUi(itemId).previewLoop
              ? t(S('previewSoundEffect.loopOffAria'))
              : t(S('previewSoundEffect.loopOnAria'))
          "
          :title="
            ensureSfxUi(itemId).previewLoop
              ? t(S('previewSoundEffect.loopOffTitle'))
              : t(S('previewSoundEffect.loopOnTitle'))
          "
          :disabled="!ensureSfxUi(itemId).ready"
          @click="toggleSfxLoop(itemId)"
        >
          <Repeat :size="18" />
        </button>
        <AudioLines class="hidden size-4 shrink-0 text-zinc-500 sm:block" aria-hidden="true" />
        <span class="min-w-0 flex-1 truncate text-sm text-zinc-300" :title="sfxLabel(itemId)">{{
          sfxLabel(itemId)
        }}</span>
        <span class="shrink-0 text-sm tabular-nums text-zinc-400">
          {{ formatClock(ensureSfxUi(itemId).timelineTime) }} /
          {{ formatClock(ensureSfxUi(itemId).duration) }}
        </span>
      </div>
      <div class="relative mt-2">
        <input
          class="preview-seek relative z-0"
          type="range"
          min="0"
          :max="Math.max(ensureSfxUi(itemId).duration, 0.01)"
          step="0.01"
          :value="Math.min(ensureSfxUi(itemId).timelineTime, ensureSfxUi(itemId).duration || ensureSfxUi(itemId).timelineTime)"
          :disabled="!ensureSfxUi(itemId).ready || ensureSfxUi(itemId).duration <= 0"
          :style="{ '--progress': `${sfxProgress(itemId)}%` }"
          :aria-label="t(S('previewSoundEffect.seekAria'))"
          @pointerdown="ensureSfxUi(itemId).seeking = true"
          @input="onSfxSeekInput(itemId, $event)"
          @change="onSfxSeekCommit(itemId)"
          @pointerup="onSfxSeekCommit(itemId)"
          @pointercancel="onSfxSeekCommit(itemId)"
        />
      </div>
      <audio
        :ref="(el) => setSfxAudioRef(itemId, el)"
        class="hidden"
        preload="metadata"
        @loadedmetadata="onSfxLoadedMetadata(itemId)"
        @durationchange="onSfxLoadedMetadata(itemId)"
        @timeupdate="syncSfxFromElement(itemId)"
        @seeked="onSfxSeekCommit(itemId)"
        @play="ensureSfxUi(itemId).playing = true"
        @pause="ensureSfxUi(itemId).playing = false"
        @ended="onSfxEnded(itemId)"
        @error="ensureSfxUi(itemId).ready = false"
      />
    </div>
  </div>
</template>

<style scoped>
.preview-seek {
  -webkit-appearance: none;
  appearance: none;
  display: block;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: linear-gradient(to right, #f4f4f5 var(--progress, 0%), #3f3f46 var(--progress, 0%));
  cursor: pointer;
}

.preview-seek:disabled {
  cursor: default;
  opacity: 0.45;
}

.preview-seek::-webkit-slider-runnable-track {
  height: 3px;
  background: transparent;
}

.preview-seek::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 10px;
  margin-top: -3.5px;
  border: 0;
  border-radius: 999px;
  background: #f4f4f5;
}

.preview-seek::-moz-range-track {
  height: 3px;
  background: transparent;
  border: 0;
}

.preview-seek::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border: 0;
  border-radius: 999px;
  background: #f4f4f5;
}
</style>