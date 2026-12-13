<script setup lang="ts">
import {
  Circle,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  Volume2,
} from '@lucide/vue'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import { useI18n } from '../../../i18n'
import { effectiveTrimDurationSec, defaultVoiceoverBinding } from '@shared/storyflowVoiceover'
import { AudioRecorder, type RecordingState } from '../lib/audioRecorder'
import {
  attachDeviceChangeListener,
  isUsableMicrophoneDeviceId,
  listMicrophoneDevices,
  queryMicrophonePermission,
  type MicrophoneDevice,
} from '../lib/microphoneManager'
import { useAudioPreviewPlayer } from '../lib/useAudioPreviewPlayer'
import { useLiveWaveform } from '../lib/useLiveWaveform'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowLiveWaveform from './StoryflowLiveWaveform.vue'

const store = useStoryflowStore()
const { t } = useI18n()

const mode = ref<'scene' | 'continuous'>('scene')
const recorder = shallowRef(new AudioRecorder())
const recordingState = ref<RecordingState>('idle')
const recordElapsedSec = ref(0)
const micDevices = ref<MicrophoneDevice[]>([])
const selectedMicId = ref('')
const micError = ref<string | null>(null)
const micPermission = ref<'unknown' | 'granted' | 'denied' | 'unsupported'>('unknown')
const draftPreviewUrl = ref<string | null>(null)
const savingAudio = ref(false)

const activeSceneId = computed(() => store.doc.activeSceneId)
const sceneVoiceovers = computed(() => store.scene.voiceovers)
const continuousBinding = computed(() => store.doc.continuousVoiceover ?? null)
const selectedSceneVoiceoverId = ref<string | null>(null)
const selectedSceneVoiceover = computed(() =>
  selectedSceneVoiceoverId.value
    ? (sceneVoiceovers.value.find((item) => item.id === selectedSceneVoiceoverId.value) ?? null)
    : null,
)
const savedBinding = computed(() =>
  mode.value === 'scene' ? selectedSceneVoiceover.value : continuousBinding.value,
)

const savedAsset = computed(() => store.audioAssetForId(savedBinding.value?.assetId))
const savedAssetDuration = computed(() => savedAsset.value?.durationSec ?? 0)

const previewSrc = computed(() => {
  if (draftPreviewUrl.value) return draftPreviewUrl.value
  const id = savedBinding.value?.assetId
  return id ? (store.audioUrls[id] ?? null) : null
})

const previewDurationSec = computed(() => {
  if (draftPreviewUrl.value) return recorder.value.getTake()?.durationSec ?? 0
  return savedAssetDuration.value
})

const previewBinding = computed(() => {
  if (draftPreviewUrl.value) {
    return defaultVoiceoverBinding('draft', 'recorded')
  }
  return savedBinding.value
})

const player = useAudioPreviewPlayer(previewSrc, previewBinding, previewDurationSec)

const visualizing = computed(() => recordingState.value === 'recording')
const recordStream = shallowRef<MediaStream | null>(null)
const { levels } = useLiveWaveform(visualizing, recordStream)

let detachDevices: () => void = () => {}
let recordTimer = 0

function formatSec(value: number): string {
  const total = Math.max(0, Math.floor(value))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function statusLabel(state: RecordingState): string {
  return t(`storyflow.voiceover.status.${state}`)
}

async function refreshMicrophones(): Promise<void> {
  micPermission.value = await queryMicrophonePermission()
  micDevices.value = await listMicrophoneDevices()
  if (selectedMicId.value && !isUsableMicrophoneDeviceId(selectedMicId.value)) {
    selectedMicId.value = ''
  }
}

function setDraftPreview(blob: Blob | null): void {
  if (draftPreviewUrl.value) URL.revokeObjectURL(draftPreviewUrl.value)
  draftPreviewUrl.value = blob ? URL.createObjectURL(blob) : null
}

function syncSessionActive(): void {
  const active =
    recordingState.value === 'recording' ||
    recordingState.value === 'paused' ||
    recordingState.value === 'processing'
  store.setVoiceoverSessionActive(active)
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
  if (state === 'recording' || state === 'paused') startRecordTimer()
  else stopRecordTimer()
  if (state === 'error') {
    micError.value = recorder.value.getError()
    recordStream.value = null
  }
  if (state === 'ready') {
    const take = recorder.value.getTake()
    setDraftPreview(take?.blob ?? null)
    recordStream.value = null
  }
})

async function onStartRecording(): Promise<void> {
  micError.value = null
  player.stop()
  setDraftPreview(null)
  recordElapsedSec.value = 0
  await refreshMicrophones()
  await recorder.value.start(selectedMicId.value || undefined)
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
  await recorder.value.stop()
}

function onDiscardDraft(): void {
  if (!window.confirm(t('storyflow.voiceover.discardDraftConfirm'))) return
  recorder.value.discardTake()
  setDraftPreview(null)
  recordElapsedSec.value = 0
}

async function onSaveDraft(): Promise<void> {
  const take = recorder.value.getTake()
  if (!take || savingAudio.value) return
  savingAudio.value = true
  try {
    let saved = false
    if (mode.value === 'scene') {
      saved = await store.persistAudioBlobForScene(
        activeSceneId.value,
        take.blob,
        take.fileName,
        'recorded',
        take.mime,
        false,
        take.durationSec,
      )
      if (saved) selectedSceneVoiceoverId.value = store.focusedSceneVoiceoverId
    } else {
      const replace = Boolean(continuousBinding.value?.assetId)
      await store.persistAudioBlobForContinuous(
        take.blob,
        take.fileName,
        'recorded',
        take.mime,
        replace,
        take.durationSec,
      )
      saved = true
    }
    if (saved) {
      recorder.value.discardTake()
      setDraftPreview(null)
    }
  } finally {
    savingAudio.value = false
  }
}

async function onImportFiles(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || savingAudio.value) return
  savingAudio.value = true
  try {
    let saved = false
    if (mode.value === 'scene') {
      saved = await store.persistAudioBlobForScene(activeSceneId.value, file, file.name, 'imported', file.type)
      if (saved) selectedSceneVoiceoverId.value = store.focusedSceneVoiceoverId
    } else {
      const replace = Boolean(continuousBinding.value?.assetId)
      await store.persistAudioBlobForContinuous(file, file.name, 'imported', file.type, replace)
      saved = true
    }
  } finally {
    savingAudio.value = false
  }
}

function patchSelectedSceneVoiceover(patch: Parameters<typeof store.updateSceneVoiceoverSettings>[2]): void {
  const id = selectedSceneVoiceoverId.value
  if (!id) return
  store.updateSceneVoiceoverSettings(activeSceneId.value, id, patch)
}

function onTrimStartInput(value: number): void {
  if (!savedBinding.value) return
  if (mode.value === 'scene') {
    patchSelectedSceneVoiceover({
      trim: { ...savedBinding.value.trim, startSec: value },
    })
  } else {
    store.updateContinuousVoiceoverSettings({
      trim: { ...savedBinding.value.trim, startSec: value },
    })
  }
}

function onTrimEndInput(value: number): void {
  if (!savedBinding.value) return
  if (mode.value === 'scene') {
    patchSelectedSceneVoiceover({
      trim: { ...savedBinding.value.trim, endSec: value },
    })
  } else {
    store.updateContinuousVoiceoverSettings({
      trim: { ...savedBinding.value.trim, endSec: value },
    })
  }
}

function onVolumeInput(value: number): void {
  if (!savedBinding.value) return
  if (mode.value === 'scene') {
    patchSelectedSceneVoiceover({ volume: value })
  } else {
    store.updateContinuousVoiceoverSettings({ volume: value })
  }
}

function onOffsetInput(value: number): void {
  if (!savedBinding.value) return
  if (mode.value === 'scene') {
    patchSelectedSceneVoiceover({ startOffsetSec: value })
  } else {
    store.updateContinuousVoiceoverSettings({ startOffsetSec: value })
  }
}

function onContinuousEnabled(enabled: boolean): void {
  if (!store.doc.continuousVoiceover) return
  store.updateContinuousVoiceoverSettings({ enabled })
}

function onDeleteSaved(): void {
  if (mode.value === 'scene') {
    const id = selectedSceneVoiceoverId.value
    if (!id) return
    store.clearSceneVoiceover(activeSceneId.value, id)
    selectedSceneVoiceoverId.value = null
  } else store.clearContinuousVoiceover()
}

function selectSceneVoiceover(voiceoverId: string | null): void {
  selectedSceneVoiceoverId.value = voiceoverId
  store.focusedSceneVoiceoverId = voiceoverId
  player.stop()
}

function sceneVoiceoverTrackLabel(voiceoverId: string, index: number): string {
  const asset = store.audioAssetForId(
    sceneVoiceovers.value.find((item) => item.id === voiceoverId)?.assetId,
  )
  const name = asset?.name?.trim()
  if (name) return name.length > 28 ? `${name.slice(0, 25)}…` : name
  return t('storyflow.voiceover.trackLabel', { index: index + 1 })
}

watch(
  () => store.focusedSceneVoiceoverId,
  (id) => {
    if (id && store.doc.activeSceneId === activeSceneId.value) {
      selectedSceneVoiceoverId.value = id
    }
  },
)

watch(
  activeSceneId,
  () => {
    selectedSceneVoiceoverId.value = null
    store.focusedSceneVoiceoverId = null
    if (recordingState.value === 'recording' || recordingState.value === 'paused') return
    recorder.value.discardTake()
    setDraftPreview(null)
    player.stop()
  },
  { flush: 'sync' },
)

onBeforeUnmount(() => {
  stopRecordTimer()
  recorder.value.dispose()
  setDraftPreview(null)
  store.setVoiceoverSessionActive(false)
  detachDevices()
})

void refreshMicrophones()
detachDevices = attachDeviceChangeListener(() => {
  void refreshMicrophones()
})

const trimmedDuration = computed(() =>
  savedBinding.value ? effectiveTrimDurationSec(savedBinding.value.trim, savedAssetDuration.value) : 0,
)
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 text-sm">
    <div class="flex gap-2">
      <button
        type="button"
        class="btn flex-1 cursor-pointer"
        :class="mode === 'scene' ? 'btn-primary' : 'btn-ghost'"
        @click="mode = 'scene'"
      >
        {{ t('storyflow.voiceover.mode.scene') }}
      </button>
      <button
        type="button"
        class="btn flex-1 cursor-pointer"
        :class="mode === 'continuous' ? 'btn-primary' : 'btn-ghost'"
        @click="mode = 'continuous'"
      >
        {{ t('storyflow.voiceover.mode.continuous') }}
      </button>
    </div>

    <p class="text-xs text-zinc-500">
      {{
        mode === 'scene'
          ? t('storyflow.voiceover.sceneHint', { name: store.scene.name })
          : t('storyflow.voiceover.continuousHint')
      }}
    </p>

    <div v-if="mode === 'scene'" class="space-y-2">
      <span class="section-label block">{{ t('storyflow.voiceover.sceneTracksTitle') }}</span>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="btn cursor-pointer text-xs"
          :class="selectedSceneVoiceoverId === null ? 'btn-primary' : 'btn-ghost'"
          @click="selectSceneVoiceover(null)"
        >
          {{ t('storyflow.voiceover.newTrack') }}
        </button>
        <button
          v-for="(vo, index) in sceneVoiceovers"
          :key="vo.id"
          type="button"
          class="btn max-w-[12rem] cursor-pointer truncate text-xs"
          :class="selectedSceneVoiceoverId === vo.id ? 'btn-primary' : 'btn-ghost'"
          :title="sceneVoiceoverTrackLabel(vo.id, index)"
          @click="selectSceneVoiceover(vo.id)"
        >
          {{ sceneVoiceoverTrackLabel(vo.id, index) }}
        </button>
      </div>
      <p v-if="sceneVoiceovers.length === 0" class="text-xs text-zinc-500">{{ t('storyflow.voiceover.noSceneTracks') }}</p>
    </div>

    <div v-if="mode === 'continuous' && store.doc.continuousVoiceover" class="flex items-center justify-between gap-2">
      <span class="section-label">{{ t('storyflow.voiceover.enableContinuous') }}</span>
      <input
        type="checkbox"
        :checked="store.doc.continuousVoiceover.enabled"
        @change="onContinuousEnabled(($event.target as HTMLInputElement).checked)"
      />
    </div>

    <div class="space-y-2 rounded-lg border border-zinc-800 bg-zinc-900/30 p-3">
      <span class="section-label">{{ t('storyflow.voiceover.microphone') }}</span>
      <select v-model="selectedMicId" class="field w-full" :disabled="recordingState === 'recording'">
        <option value="">{{ t('storyflow.voiceover.systemDefault') }}</option>
        <option v-for="device in micDevices" :key="device.deviceId" :value="device.deviceId">
          {{ device.label }}
        </option>
      </select>
      <p v-if="micDevices.length === 0" class="text-xs text-zinc-500">{{ t('storyflow.voiceover.noMicrophone') }}</p>
      <p v-if="micPermission === 'denied'" class="text-xs text-rose-400">{{ t('storyflow.voiceover.permissionDenied') }}</p>
      <p v-if="micPermission === 'unsupported'" class="text-xs text-rose-400">{{ t('storyflow.voiceover.unsupported') }}</p>
      <p v-if="micError" class="text-xs text-rose-400">{{ micError }}</p>
    </div>

    <div class="space-y-3 rounded-lg border border-zinc-800 p-3">
      <div class="flex items-center justify-between gap-2">
        <span class="section-label">{{ t('storyflow.voiceover.recording') }}</span>
        <span class="font-mono text-xs text-zinc-400">{{ formatSec(recordElapsedSec) }}</span>
      </div>
      <div class="flex items-center gap-2 text-xs text-zinc-500">
        <Circle
          class="size-3"
          :class="{
            'fill-rose-500 text-rose-500': recordingState === 'recording',
            'fill-amber-400 text-amber-400': recordingState === 'paused',
            'fill-zinc-600 text-zinc-600': recordingState !== 'recording' && recordingState !== 'paused',
          }"
        />
        <span>{{ statusLabel(recordingState) }}</span>
      </div>
      <StoryflowLiveWaveform :levels="levels" :active="recordingState === 'recording'" />
      <div class="flex flex-wrap gap-2">
        <button
          v-if="recordingState === 'idle' || recordingState === 'ready' || recordingState === 'error'"
          type="button"
          class="btn btn-primary cursor-pointer"
          @click="onStartRecording"
        >
          <Mic class="size-4" />
          {{ t('storyflow.voiceover.start') }}
        </button>
        <button
          v-if="recordingState === 'recording'"
          type="button"
          class="btn btn-ghost cursor-pointer"
          @click="onPauseRecording"
        >
          <Pause class="size-4" />
          {{ t('storyflow.voiceover.pause') }}
        </button>
        <button
          v-if="recordingState === 'paused'"
          type="button"
          class="btn btn-ghost cursor-pointer"
          @click="onResumeRecording"
        >
          <Play class="size-4" />
          {{ t('storyflow.voiceover.resume') }}
        </button>
        <button
          v-if="recordingState === 'recording' || recordingState === 'paused'"
          type="button"
          class="btn btn-ghost cursor-pointer"
          @click="onStopRecording"
        >
          <Square class="size-4" />
          {{ t('storyflow.voiceover.stop') }}
        </button>
        <button
          v-if="recordingState === 'ready'"
          type="button"
          class="btn btn-primary cursor-pointer disabled:cursor-wait"
          :disabled="savingAudio"
          @click="onSaveDraft"
        >
          <Loader2 v-if="savingAudio" class="size-4 animate-spin" aria-hidden="true" />
          {{
            savingAudio
              ? t('storyflow.voiceover.saving')
              : mode === 'scene'
                ? t('storyflow.voiceover.addToScene')
                : t('storyflow.voiceover.save')
          }}
        </button>
        <button
          v-if="recordingState === 'ready'"
          type="button"
          class="btn btn-ghost cursor-pointer"
          :disabled="savingAudio"
          @click="onDiscardDraft"
        >
          <Trash2 class="size-4" />
          {{ t('storyflow.voiceover.discardDraft') }}
        </button>
      </div>
    </div>

    <div
      v-if="savingAudio"
      class="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-2 text-xs text-zinc-400"
      role="status"
    >
      <Loader2 class="size-4 shrink-0 animate-spin text-sky-400" aria-hidden="true" />
      <span>{{ t('storyflow.voiceover.saving') }}</span>
    </div>

    <div
      v-if="recordingState === 'ready' && draftPreviewUrl"
      class="space-y-2 rounded-lg border border-sky-500/30 bg-sky-500/5 p-3"
    >
      <span class="section-label">{{ t('storyflow.voiceover.unsavedTake') }}</span>
      <p class="text-xs text-zinc-500">{{ formatSec(recorder.getTake()?.durationSec ?? 0) }}</p>
      <div class="flex gap-2">
        <button type="button" class="btn btn-ghost btn-icon cursor-pointer" @click="player.play()">
          <Play class="size-4" />
        </button>
        <button type="button" class="btn btn-ghost btn-icon cursor-pointer" @click="player.pause()">
          <Pause class="size-4" />
        </button>
      </div>
    </div>

    <FileDropZone
      accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm"
      :label="t('storyflow.voiceover.import')"
      :disabled="savingAudio"
      :busy-label="t('storyflow.voiceover.saving')"
      class="rounded-lg border border-dashed border-zinc-700 p-3"
      @files="onImportFiles"
    >
      <div class="flex flex-col items-center gap-1 py-4 text-center text-xs text-zinc-500">
        <Upload class="size-5" />
        <span>{{ t('storyflow.voiceover.import') }}</span>
        <span>{{ t('storyflow.voiceover.importFormats') }}</span>
      </div>
    </FileDropZone>

    <div v-if="savedAsset && savedBinding" class="space-y-3 rounded-lg border border-zinc-800 p-3">
      <span class="section-label">{{ t('storyflow.voiceover.savedRecording') }}</span>
      <dl class="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-zinc-500">
        <dt>{{ t('storyflow.voiceover.fileName') }}</dt>
        <dd class="truncate text-zinc-300">{{ savedAsset.name }}</dd>
        <dt>{{ t('storyflow.voiceover.duration') }}</dt>
        <dd class="text-zinc-300">{{ formatSec(savedAsset.durationSec) }}</dd>
        <dt>{{ t('storyflow.voiceover.size') }}</dt>
        <dd class="text-zinc-300">{{ formatBytes(savedAsset.byteLength) }}</dd>
        <dt>{{ t('storyflow.voiceover.format') }}</dt>
        <dd class="text-zinc-300">{{ savedAsset.mime }}</dd>
        <dt>{{ t('storyflow.voiceover.source') }}</dt>
        <dd class="text-zinc-300">
          {{ savedBinding.source === 'imported' ? t('storyflow.voiceover.imported') : t('storyflow.voiceover.recorded') }}
        </dd>
      </dl>

      <h4 class="section-label">{{ t('storyflow.voiceover.preview') }}</h4>
      <input
        class="w-full"
        type="range"
        min="0"
        :max="trimmedDuration || 0"
        step="0.05"
        :value="player.currentTimeSec.value"
        @input="player.seekRelative(Number(($event.target as HTMLInputElement).value))"
      />
      <div class="flex items-center justify-between text-xs text-zinc-500">
        <span>{{ formatSec(player.currentTimeSec.value) }}</span>
        <span>{{ formatSec(trimmedDuration) }}</span>
      </div>
      <div class="flex gap-2">
        <button type="button" class="btn btn-ghost btn-icon cursor-pointer" :title="t('storyflow.voiceover.play')" @click="player.play()">
          <Play class="size-4" />
        </button>
        <button type="button" class="btn btn-ghost btn-icon cursor-pointer" :title="t('storyflow.voiceover.pausePlayback')" @click="player.pause()">
          <Pause class="size-4" />
        </button>
        <button type="button" class="btn btn-ghost btn-icon cursor-pointer" :title="t('storyflow.voiceover.restart')" @click="player.restart()">
          <RotateCcw class="size-4" />
        </button>
      </div>

      <label class="block">
        <span class="section-label mb-1 flex items-center gap-1">
          <Volume2 class="size-3.5" />
          {{ t('storyflow.voiceover.playbackVolume') }}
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
        <span class="section-label mb-1 block">{{ t('storyflow.voiceover.narrationVolume') }}</span>
        <input
          class="w-full"
          type="range"
          min="0"
          max="2"
          step="0.05"
          :value="savedBinding.volume"
          @input="onVolumeInput(Number(($event.target as HTMLInputElement).value))"
        />
      </label>
      <label class="block">
        <span class="section-label mb-1 block">{{ t('storyflow.voiceover.startOffset') }}</span>
        <input
          class="field w-full"
          type="number"
          min="0"
          step="0.1"
          :value="savedBinding.startOffsetSec"
          @input="onOffsetInput(Number(($event.target as HTMLInputElement).value))"
        />
      </label>
      <div class="grid grid-cols-2 gap-2">
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.voiceover.trimStart') }}</span>
          <input
            class="field w-full"
            type="number"
            min="0"
            :max="savedAsset.durationSec"
            step="0.1"
            :value="savedBinding.trim.startSec"
            @input="onTrimStartInput(Number(($event.target as HTMLInputElement).value))"
          />
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.voiceover.trimEnd') }}</span>
          <input
            class="field w-full"
            type="number"
            min="0"
            :max="savedAsset.durationSec"
            step="0.1"
            :value="savedBinding.trim.endSec ?? savedAsset.durationSec"
            @input="onTrimEndInput(Number(($event.target as HTMLInputElement).value))"
          />
        </label>
      </div>
      <p class="text-xs text-zinc-500">{{ t('storyflow.voiceover.trimPreview') }}: {{ formatSec(trimmedDuration) }}</p>
      <button type="button" class="btn btn-ghost cursor-pointer text-rose-400" @click="onDeleteSaved">
        <Trash2 class="size-4" />
        {{ t('storyflow.voiceover.delete') }}
      </button>
    </div>

    <ul class="space-y-1 border-t border-zinc-800 pt-3">
      <span class="section-label mb-2 block">{{ t('storyflow.voiceover.sceneStatusTitle') }}</span>
      <li v-for="row in store.doc.scenes" :key="row.id" class="flex items-center justify-between gap-2 text-xs">
        <span class="truncate" :class="row.id === activeSceneId ? 'text-sky-300' : 'text-zinc-400'">{{ row.name }}</span>
        <span class="shrink-0 text-zinc-500">
          {{
            row.voiceovers.length === 0
              ? t('storyflow.voiceover.statusBadge.none')
              : row.voiceovers.length === 1
                ? row.voiceovers[0]!.source === 'imported'
                  ? t('storyflow.voiceover.statusBadge.imported')
                  : t('storyflow.voiceover.statusBadge.ready')
                : t('storyflow.voiceover.statusBadge.count', { count: row.voiceovers.length })
          }}
        </span>
      </li>
    </ul>
  </div>
</template>