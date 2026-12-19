<script setup lang="ts">
import {
  Loader,
  Mic,
  Pause,
  Play,
  Scissors,
  Square,
  Trash2,
  Volume2,
  X,
} from '@/lib/riboIcons'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import AudioTrackCard from '../../../components/audio/AudioTrackCard.vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import AppAlertDialog from '../../../components/studio/AppAlertDialog.vue'
import AppPanel from '../../../components/studio/AppPanel.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import { formatAudioTechnicalMetaLine } from '../../../lib/audioTechnicalMeta'
import { audioFormatLabel } from '../../../lib/media'
import { useI18n } from '../../../i18n'
import {
  STORYFLOW_IMPORT_AUDIO_EXTENSIONS,
  STORYFLOW_MAX_AUDIO_VOLUME,
  effectiveTrimDurationSec,
  type StoryflowNarrationClip,
} from '@shared/storyflowVoiceover'
import { AudioRecorder, type RecordingState } from '../lib/audioRecorder'
import { useGlobalSettingsStore } from '../../../stores/globalSettings'
import { useAudioPreviewPlayer } from '../lib/useAudioPreviewPlayer'
import { useLiveWaveform } from '../lib/useLiveWaveform'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowLiveWaveform from './StoryflowLiveWaveform.vue'

const store = useStoryflowStore()
const globalSettings = useGlobalSettingsStore()
const { t } = useI18n()

const panelRoot = ref<HTMLElement | null>(null)
const deleteAllOpen = ref(false)
const importAccept = ['audio/*', ...STORYFLOW_IMPORT_AUDIO_EXTENSIONS].join(',')

const recorder = shallowRef(new AudioRecorder())
const recordingState = ref<RecordingState>('idle')
const recordElapsedSec = ref(0)
const micError = ref<string | null>(null)
const savingAudio = ref(false)
const savingRecording = ref(false)
const RECORD_COUNTDOWN_SEC = 3
const recordCountdown = ref<number | null>(null)
let countdownToken = 0

const narrationClips = computed(() => store.narrationClips)
const selectedClipId = ref<string | null>(null)
const selectedClip = computed(() =>
  selectedClipId.value
    ? (narrationClips.value.find((item) => item.id === selectedClipId.value) ?? null)
    : null,
)
const savedBinding = computed(() => selectedClip.value)

const savedAsset = computed(() => store.audioAssetForId(savedBinding.value?.assetId))
const savedAssetDuration = computed(() => savedAsset.value?.durationSec ?? 0)

const previewSrc = computed(() => {
  const id = savedBinding.value?.assetId
  return id ? (store.audioUrls[id] ?? null) : null
})

const previewDurationSec = computed(() => savedAssetDuration.value)

const previewBinding = computed(() => savedBinding.value)

const player = useAudioPreviewPlayer(previewSrc, previewBinding, previewDurationSec)

const visualizing = computed(
  () => recordingState.value === 'recording' || recordingState.value === 'paused',
)
const recordStream = shallowRef<MediaStream | null>(null)
const { levels } = useLiveWaveform(visualizing, recordStream)

let recordTimer = 0
const recordedTimelineStartSec = ref<number | null>(null)

function globalPlayheadSec(): number {
  return roundTimingSec(Math.max(0, store.playback.timeSec))
}

function formatSec(value: number): string {
  const total = Math.max(0, Math.floor(value))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

function roundTimingSec(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round(Math.max(0, value) * 100) / 100
}

function volumeToDb(volume: number): string {
  if (volume <= 0) return '−∞ dB'
  const db = 20 * Math.log10(volume)
  const sign = db >= 0 ? '+' : ''
  return `${sign}${db.toFixed(1)} dB`
}

function recorderStatusLabel(): string {
  if (recordCountdown.value !== null) {
    return t('storyflow.voiceover.countdownStatus', { seconds: recordCountdown.value })
  }
  if (savingRecording.value || savingAudio.value) return t('storyflow.voiceover.saving')
  if (recordingState.value === 'idle' || recordingState.value === 'error') {
    return t('storyflow.voiceover.readyToRecord')
  }
  if (recordingState.value === 'ready') return t('storyflow.voiceover.saving')
  return t(`storyflow.voiceover.status.${recordingState.value}`)
}

function statusDotClass(): string {
  if (recordCountdown.value !== null) return 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]'
  switch (recordingState.value) {
    case 'recording':
      return 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.65)]'
    case 'paused':
      return 'bg-amber-400'
    case 'ready':
      return 'bg-brand'
    default:
      return 'bg-zinc-500'
  }
}

function syncCanvasPlayback(state: RecordingState): void {
  if (state === 'recording') {
    store.playback.play()
    return
  }
  if (state === 'paused') {
    store.playback.pause()
    return
  }
  if (state === 'idle' || state === 'error' || state === 'ready') {
    store.playback.pause()
  }
}

function clearRecordCountdown(): void {
  countdownToken += 1
  recordCountdown.value = null
  recordedTimelineStartSec.value = null
  syncSessionActive()
}

function syncSessionActive(): void {
  const active =
    recordCountdown.value !== null ||
    recordingState.value === 'recording' ||
    recordingState.value === 'paused' ||
    recordingState.value === 'processing'
  store.setVoiceoverSessionActive(active)
}

function startRecordCountdown(): void {
  countdownToken += 1
  const token = countdownToken
  micError.value = null
  player.stop()
  recorder.value.discardTake()
  recordElapsedSec.value = 0
  recordedTimelineStartSec.value = globalPlayheadSec()
  recordCountdown.value = RECORD_COUNTDOWN_SEC
  syncSessionActive()

  const tick = (remaining: number): void => {
    if (token !== countdownToken) return
    if (remaining <= 0) {
      recordCountdown.value = null
      syncSessionActive()
      void beginMicrophoneRecording()
      return
    }
    recordCountdown.value = remaining
    window.setTimeout(() => tick(remaining - 1), 1000)
  }
  window.setTimeout(() => tick(RECORD_COUNTDOWN_SEC - 1), 1000)
}

function startRecordTimer(): void {
  window.clearInterval(recordTimer)
  recordTimer = window.setInterval(() => {
    recordElapsedSec.value = recorder.value.getElapsedSec()
  }, 200)
}

function stopRecordTimer(): void {
  window.clearInterval(recordTimer)
}

recorder.value.subscribe((state) => {
  recordingState.value = state
  syncSessionActive()
  syncCanvasPlayback(state)
  if (state === 'recording' || state === 'paused') startRecordTimer()
  else stopRecordTimer()
  if (state === 'error') {
    micError.value = recorder.value.getError()
    recordStream.value = null
  }
  if (state === 'ready') {
    recordStream.value = null
  }
})

function onRecordButtonClick(): void {
  if (savingAudio.value || savingRecording.value) return
  if (recordCountdown.value !== null) {
    clearRecordCountdown()
    return
  }
  if (recordingState.value !== 'idle' && recordingState.value !== 'error') return
  startRecordCountdown()
}

async function beginMicrophoneRecording(): Promise<void> {
  const deviceId = globalSettings.general.microphoneDeviceId ?? undefined
  await recorder.value.start(deviceId)
  recordStream.value = recorder.value.getMediaStream()
  syncSessionActive()
}

function onPauseRecording(): void {
  recorder.value.pause()
}

function onResumeRecording(): void {
  recorder.value.resume()
}

async function onStopRecording(): Promise<void> {
  if (savingRecording.value || savingAudio.value) return
  savingRecording.value = true
  try {
    const take = await recorder.value.stop()
    if (!take) return
    savingAudio.value = true
    try {
      const timelineStartSec = recordedTimelineStartSec.value
      const saved = await store.persistNarrationAudioBlob(
        take.blob,
        take.fileName,
        'recorded',
        take.mime,
        take.durationSec,
        timelineStartSec ?? undefined,
      )
      if (saved) selectedClipId.value = store.focusedSceneVoiceoverId
      recorder.value.discardTake()
      recordElapsedSec.value = 0
      recordedTimelineStartSec.value = null
    } finally {
      savingAudio.value = false
    }
  } finally {
    savingRecording.value = false
  }
}

function onCancelRecording(): void {
  clearRecordCountdown()
  recorder.value.cancel()
  recordStream.value = null
  recordElapsedSec.value = 0
  micError.value = null
  syncCanvasPlayback('idle')
}

async function onImportFiles(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || savingAudio.value) return
  savingAudio.value = true
  try {
    const saved = await store.persistNarrationAudioBlob(file, file.name, 'imported', file.type)
    if (saved) selectedClipId.value = store.focusedSceneVoiceoverId
  } finally {
    savingAudio.value = false
  }
}

function patchSelectedClip(patch: Parameters<typeof store.updateNarrationClipSettings>[1]): void {
  const id = selectedClipId.value
  if (!id) return
  store.updateNarrationClipSettings(id, patch)
}

function onTrimStartInput(value: number): void {
  if (!savedBinding.value) return
  patchSelectedClip({
    trim: { ...savedBinding.value.trim, startSec: roundTimingSec(value) },
  })
}

function onTrimEndInput(value: number): void {
  if (!savedBinding.value) return
  patchSelectedClip({
    trim: { ...savedBinding.value.trim, endSec: roundTimingSec(value) },
  })
}

function onVolumeInput(value: number): void {
  if (!savedBinding.value) return
  patchSelectedClip({ volume: value })
}

function onOffsetInput(value: number): void {
  if (!savedBinding.value) return
  patchSelectedClip({ startOffsetSec: roundTimingSec(value) })
}

function onDeleteSaved(): void {
  const id = selectedClipId.value
  if (!id) return
  store.clearNarrationClip(id)
  selectedClipId.value = null
}

function confirmDeleteAllClips(): void {
  deleteAllOpen.value = false
  player.stop()
  store.clearAllNarrationClips()
  selectedClipId.value = null
}

function selectClip(clipId: string | null): void {
  selectedClipId.value = clipId
  store.focusedSceneVoiceoverId = clipId
  player.stop()
}

function clipAsset(vo: StoryflowNarrationClip) {
  return store.audioAssetForId(vo.assetId)
}

function clipTrimmedDuration(vo: StoryflowNarrationClip): number {
  return effectiveTrimDurationSec(vo.trim, clipAsset(vo)?.durationSec ?? 0)
}

function sceneClipFileName(vo: StoryflowNarrationClip, index: number): string {
  const name = clipAsset(vo)?.name?.trim()
  if (name) return name.length > 32 ? `${name.slice(0, 29)}…` : name
  return t('storyflow.voiceover.trackLabel', { index: index + 1 })
}

function sceneClipFileTooltip(vo: StoryflowNarrationClip, index: number): string {
  return clipAsset(vo)?.name?.trim() || t('storyflow.voiceover.trackLabel', { index: index + 1 })
}

function clipSourceBadgeLabel(vo: StoryflowNarrationClip): string {
  return vo.source === 'imported'
    ? t('storyflow.voiceover.imported')
    : t('storyflow.voiceover.recorded')
}

function clipMetaLine(vo: StoryflowNarrationClip): string {
  const asset = clipAsset(vo)
  if (!asset) return ''
  const technical = formatAudioTechnicalMetaLine({
    fileSize: asset.byteLength,
    durationSec: asset.durationSec,
  })
  const format = audioFormatLabel(asset.name, asset.mime)
  const at = t('storyflow.voiceover.clipStartsAtShort', {
    time: `${roundTimingSec(vo.startOffsetSec).toFixed(2)}s`,
  })
  const body = technical ? `${technical} · ${format}` : format
  return `${at} · ${body}`
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || target.isContentEditable
}

function onPanelKeydown(event: KeyboardEvent): void {
  if (event.code === 'Escape' && recordCountdown.value !== null) {
    clearRecordCountdown()
    return
  }
  if (event.code !== 'Space' || event.repeat || isInteractiveTarget(event.target)) return
  event.preventDefault()
  if (recordCountdown.value !== null) return
  if (recordingState.value === 'idle' || recordingState.value === 'error') {
    startRecordCountdown()
  } else if (recordingState.value === 'recording') {
    onPauseRecording()
  } else if (recordingState.value === 'paused') {
    onResumeRecording()
  }
}

function toggleClipPlay(vo: StoryflowNarrationClip): void {
  if (!store.audioUrls[vo.assetId]) return
  if (selectedClipId.value === vo.id) {
    if (player.state.value === 'playing') player.pause()
    else void player.play()
    return
  }
  player.stop()
  selectedClipId.value = vo.id
  store.focusedSceneVoiceoverId = vo.id
  void player.play()
}

watch(
  () => store.focusedSceneVoiceoverId,
  (id) => {
    if (id) selectedClipId.value = id
  },
)

onBeforeUnmount(() => {
  clearRecordCountdown()
  stopRecordTimer()
  recorder.value.dispose()
  store.playback.pause()
  store.setVoiceoverSessionActive(false)
})

const trimmedDuration = computed(() =>
  savedBinding.value ? effectiveTrimDurationSec(savedBinding.value.trim, savedAssetDuration.value) : 0,
)

function clipPlaybackProgress(clipId: string): number | null {
  if (selectedClipId.value !== clipId) return null
  const dur = trimmedDuration.value
  if (dur <= 0) return 0
  return (player.currentTimeSec.value / dur) * 100
}

const previewVolumePercent = computed(() => Math.round(player.volume.value * 100))

const showClipSettings = computed(() => Boolean(savedAsset.value && savedBinding.value))
const showRecordingControls = computed(
  () =>
    recordingState.value === 'recording' ||
    recordingState.value === 'paused' ||
    recordingState.value === 'processing' ||
    savingRecording.value,
)
const isFinishingRecording = computed(() => savingRecording.value)
const clipsSubtitle = computed(() =>
  t('storyflow.voiceover.projectClipsSubtitle', {
    count: narrationClips.value.length,
  }),
)

watch(
  narrationClips,
  (list) => {
    if (list.length === 0 || selectedClipId.value) return
    const newest = list[list.length - 1]
    if (newest) selectClip(newest.id)
  },
  { immediate: true },
)
</script>

<template>
  <div
    ref="panelRoot"
    class="flex min-h-0 flex-1 flex-col overflow-y-auto text-sm outline-none"
    tabindex="0"
    @keydown="onPanelKeydown"
  >
    <header class="shrink-0 px-4 pb-1 pt-4">
      <div class="flex items-center justify-between gap-3">
        <span class="section-label block">{{ t('storyflow.voiceover.panelTitle') }}</span>
        <p class="truncate text-xs text-zinc-500">{{ clipsSubtitle }}</p>
      </div>
    </header>

    <div class="flex flex-col gap-4 px-4 pb-4 pt-3">
      <section
        class="overflow-hidden"
        :class="recordingState === 'recording' ? 'border-rose-500/35' : 'border-line/90'"
      >
        <div class="mb-3 flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2 text-xs text-zinc-400">
            <span class="size-2 shrink-0 rounded-full" :class="statusDotClass()" />
            <span class="truncate">{{ recorderStatusLabel() }}</span>
          </div>
          <span class="font-mono text-3xl font-semibold tabular-nums tracking-tight text-zinc-50">
            {{ formatSec(recordElapsedSec) }}
          </span>
        </div>

        <StoryflowLiveWaveform
          :levels="levels"
          :active="recordingState === 'recording'"
          :paused="recordingState === 'paused'"
          :idle="recordingState === 'idle' || recordingState === 'error'"
          variant="record"
        />

        <p v-if="micError" class="mt-2 text-center text-xs text-rose-400">{{ micError }}</p>

        <div
          v-if="showRecordingControls"
          class="mt-4 grid grid-cols-[2.75rem_4.25rem_2.75rem] items-center justify-center gap-4"
        >
          <button
            v-if="recordingState === 'recording'"
            type="button"
            class="btn btn-ghost btn-icon size-11 cursor-pointer rounded-full border border-zinc-700/90 bg-zinc-900/80"
            :title="t('storyflow.voiceover.pause')"
            :disabled="isFinishingRecording"
            @click="onPauseRecording"
          >
            <Pause class="size-5" />
          </button>
          <button
            v-else-if="recordingState === 'paused'"
            type="button"
            class="btn btn-ghost btn-icon size-11 cursor-pointer rounded-full border border-zinc-700/90 bg-zinc-900/80"
            :title="t('storyflow.voiceover.resume')"
            :disabled="isFinishingRecording"
            @click="onResumeRecording"
          >
            <Play class="size-5" />
          </button>
          <span v-else class="size-11" aria-hidden="true" />

          <button
            type="button"
            class="sf-record-btn relative flex size-[4.25rem] items-center justify-center rounded-full bg-rose-600 text-white shadow-[0_0_32px_rgba(244,63,94,0.35)] disabled:cursor-not-allowed disabled:opacity-60"
            :class="isFinishingRecording ? 'cursor-not-allowed' : 'cursor-pointer'"
            :title="t('storyflow.voiceover.stop')"
            :disabled="isFinishingRecording"
            @click="onStopRecording"
          >
            <Loader v-if="isFinishingRecording" class="size-6 animate-spin" />
            <Square v-else class="size-6 fill-current" />
          </button>

          <button
            type="button"
            class="btn btn-ghost btn-icon size-11 cursor-pointer rounded-full border border-zinc-700/90 bg-zinc-900/80"
            :title="t('common.cancel')"
            :disabled="isFinishingRecording"
            @click="onCancelRecording"
          >
            <X class="size-5" />
          </button>
        </div>

        <div v-else class="mt-4 flex items-center justify-center">
          <button
            type="button"
            class="sf-record-btn relative flex size-[4.25rem] items-center justify-center rounded-full bg-rose-600 text-white shadow-[0_0_32px_rgba(244,63,94,0.35)] transition-transform disabled:cursor-not-allowed disabled:opacity-60"
            :class="
              recordCountdown !== null
                ? 'sf-countdown-active cursor-pointer'
                : 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]'
            "
            :title="
              recordCountdown !== null ? t('common.cancel') : t('storyflow.voiceover.start')
            "
            :disabled="savingAudio || savingRecording"
            @click="onRecordButtonClick"
          >
            <span
              v-if="recordCountdown !== null"
              :key="recordCountdown"
              class="sf-countdown-digit font-mono text-3xl font-bold tabular-nums"
            >
              {{ recordCountdown }}
            </span>
            <Mic v-else class="size-7" />
          </button>
        </div>

        <p class="mt-4 text-center text-[11px] leading-snug text-zinc-500">
          {{ t('storyflow.voiceover.microphoneSettingsHint') }}
        </p>
      </section>

      <FileDropZone
        :accept="importAccept"
        :label="t('storyflow.voiceover.importFileLabel')"
        :formats="t('storyflow.voiceover.importFormats')"
        :hint="null"
        :compact="true"
        :disabled="savingAudio"
        :busy-label="t('storyflow.voiceover.saving')"
        @files="onImportFiles"
      />

      <section class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="section-label">{{ t('storyflow.voiceover.projectTracksTitle') }}</span>
          <button
            type="button"
            class="btn btn-ghost cursor-pointer px-2 py-1 text-xs text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="narrationClips.length === 0 || savingAudio || savingRecording"
            @click="deleteAllOpen = true"
          >
            <Trash2 :size="14" />
            {{ t('common.deleteAll') }}
          </button>
        </div>
        <div v-if="narrationClips.length === 0" class="rounded-xl border border-dashed border-line px-3 py-4 text-center text-xs text-zinc-500">
          {{ t('storyflow.voiceover.noProjectTracks') }}
        </div>
        <div v-else class="space-y-2" role="listbox">
          <AudioTrackCard
            v-for="(vo, index) in narrationClips"
            :key="vo.id"
            role="option"
            class="cursor-pointer"
            :aria-selected="selectedClipId === vo.id"
            :title="sceneClipFileName(vo, index)"
            :title-tooltip="sceneClipFileTooltip(vo, index)"
            :selected="selectedClipId === vo.id"
            :playing="selectedClipId === vo.id && player.state.value === 'playing'"
            :playback-progress="clipPlaybackProgress(vo.id)"
            :format-label="clipSourceBadgeLabel(vo)"
            :show-format-badge="true"
            :show-play="Boolean(store.audioUrls[vo.assetId])"
            :play-disabled="!store.audioUrls[vo.assetId]"
            :play-label="t('storyflow.voiceover.play')"
            :pause-label="t('storyflow.voiceover.pausePlayback')"
            @click="selectClip(vo.id)"
            @toggle-play="toggleClipPlay(vo)"
          >
            <template #meta>
              {{ clipMetaLine(vo) }}
            </template>
          </AudioTrackCard>
        </div>
      </section>

      <AppPanel 
        v-if="showClipSettings" 
        :title="t('storyflow.voiceover.levelsSection')"
        class="border-none p-0 my-2"
      >
          <div class="flex items-center justify-end -mt-7 mb-2 text-zinc-500">
            <Volume2 class="size-4" aria-hidden="true" />
          </div>
          <div class="space-y-4">
            <label class="block">
              <span class="mb-2 flex items-center justify-between gap-2 text-xs text-zinc-400">
                <span>{{ t('storyflow.voiceover.playbackVolume') }}</span>
                <span class="font-mono tabular-nums text-zinc-200">{{ previewVolumePercent }}%</span>
              </span>
              <input
                class="w-full"
                type="range"
                min="0"
                max="1"
                step="0.01"
                :value="player.volume.value"
                @input="player.volume.value = Number(($event.target as HTMLInputElement).value)"
              />
            </label>
            <label class="block">
              <span class="mb-2 flex items-center justify-between gap-2 text-xs text-zinc-400">
                <span>{{ t('storyflow.voiceover.narrationVolume') }}</span>
                <span class="font-mono tabular-nums text-zinc-200">{{ volumeToDb(savedBinding!.volume) }}</span>
              </span>
              <input
                class="w-full"
                type="range"
                min="0"
                :max="STORYFLOW_MAX_AUDIO_VOLUME"
                step="0.01"
                :value="savedBinding!.volume"
                @input="onVolumeInput(Number(($event.target as HTMLInputElement).value))"
              />
            </label>
          </div>
      </AppPanel>

      <AppPanel v-if="showClipSettings && savedAsset" class="border-none p-0 my-2">
          <div class="flex items-center justify-between gap-2 -mt-3 mb-3">
            <span class="section-label">{{ t('storyflow.voiceover.timingSection') }}</span>
            <Scissors class="size-4 text-zinc-500" aria-hidden="true" />
          </div>
          <div class="space-y-3">
            <label class="block">
              <span class="section-label mb-1.5 block">{{ t('storyflow.voiceover.startsAt') }}</span>
              <div class="relative">
                <StudioNumberField
                  class="w-full"
                  input-class="w-full pr-8 font-mono text-sm tabular-nums"
                  :model-value="roundTimingSec(savedBinding!.startOffsetSec)"
                  :min="0"
                  :step="0.01"
                  :aria-label="t('storyflow.voiceover.startsAt')"
                  @update:model-value="onOffsetInput"
                />
                <span class="pointer-events-none absolute inset-y-0 right-10 flex items-center text-xs text-zinc-500">s</span>
              </div>
            </label>
            <div class="grid grid-cols-2 gap-2">
              <label class="block">
                <span class="section-label mb-1.5 block">{{ t('storyflow.voiceover.trimStart') }}</span>
                <div class="relative">
                  <StudioNumberField
                    class="w-full"
                    input-class="w-full pr-8 font-mono text-sm tabular-nums"
                    :model-value="roundTimingSec(savedBinding!.trim.startSec)"
                    :min="0"
                    :max="savedAsset.durationSec"
                    :step="0.01"
                    :aria-label="t('storyflow.voiceover.trimStart')"
                    @update:model-value="onTrimStartInput"
                  />
                  <span class="pointer-events-none absolute inset-y-0 right-10 flex items-center text-xs text-zinc-500">s</span>
                </div>
              </label>
              <label class="block">
                <span class="section-label mb-1.5 block">{{ t('storyflow.voiceover.trimEnd') }}</span>
                <div class="relative">
                  <StudioNumberField
                    class="w-full"
                    input-class="w-full pr-8 font-mono text-sm tabular-nums"
                    :model-value="roundTimingSec(savedBinding!.trim.endSec ?? savedAsset.durationSec)"
                    :min="0"
                    :max="savedAsset.durationSec"
                    :step="0.01"
                    :aria-label="t('storyflow.voiceover.trimEnd')"
                    @update:model-value="onTrimEndInput"
                  />
                  <span class="pointer-events-none absolute inset-y-0 right-10 flex items-center text-xs text-zinc-500">s</span>
                </div>
              </label>
            </div>
            <p class="text-center text-xs text-zinc-500">
              {{ t('storyflow.voiceover.playsFor', { duration: `${roundTimingSec(trimmedDuration).toFixed(2)}s` }) }}
            </p>
          </div>
      </AppPanel>

      <div
        v-if="savingAudio"
        class="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-2 text-xs text-zinc-400"
        role="status"
      >
        <Loader class="size-4 shrink-0 animate-spin text-brand" aria-hidden="true" />
        <span>{{ t('storyflow.voiceover.saving') }}</span>
      </div>

      <button
        v-if="showClipSettings"
        type="button"
        class="btn btn-ghost cursor-pointer p-2 text-sm text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
        @click="onDeleteSaved"
      >
        <Trash2 class="size-4" />
        {{ t('storyflow.voiceover.removeClip') }}
      </button>
    </div>

    <AppAlertDialog
      :open="deleteAllOpen"
      :title="t('storyflow.voiceover.deleteAllTitle')"
      :cancel-label="t('common.cancel')"
      :confirm-label="t('common.deleteAll')"
      destructive
      @cancel="deleteAllOpen = false"
      @confirm="confirmDeleteAllClips"
    >
      <p class="text-sm text-muted-foreground">{{ t('storyflow.voiceover.deleteAllBody') }}</p>
    </AppAlertDialog>
  </div>
</template>

<style scoped>
.sf-record-btn::before {
  content: '';
  position: absolute;
  inset: -5px;
  border-radius: 9999px;
  border: 1px solid rgba(244, 63, 94, 0.4);
  opacity: 0;
  animation: sf-record-pulse 2s ease-out infinite;
}

@keyframes sf-record-pulse {
  0% {
    transform: scale(1);
    opacity: 0.55;
  }
  70% {
    transform: scale(1.1);
    opacity: 0;
  }
  100% {
    transform: scale(1.1);
    opacity: 0;
  }
}

.sf-countdown-active::before {
  opacity: 1;
  animation: sf-countdown-ring 1s ease-out infinite;
}

.sf-countdown-digit {
  animation: sf-countdown-pop 0.85s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes sf-countdown-ring {
  0% {
    transform: scale(1);
    opacity: 0.85;
  }
  100% {
    transform: scale(1.2);
    opacity: 0;
  }
}

@keyframes sf-countdown-pop {
  0% {
    transform: scale(0.55);
    opacity: 0.35;
  }
  45% {
    transform: scale(1.12);
    opacity: 1;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sf-record-btn::before,
  .sf-countdown-active::before {
    animation: none;
  }

  .sf-countdown-digit {
    animation: none;
  }
}
</style>