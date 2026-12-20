<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { Trash2 } from '@/lib/riboIcons'
import { computed, onBeforeUnmount, ref } from 'vue'
import AudioTrackCard from '../../../components/audio/AudioTrackCard.vue'
import { exclusiveAudioPreview } from '../../../composables/useExclusiveAudioPreview'
import { useCardReorder } from '../../../composables/useCardReorder'
import {
  looperTrackToCardStatus,
  trackCompatStateLabel,
  trackCompatStateTooltip,
  type TrackCompatLabelSet,
} from '../../../lib/audioTrackCardStatus'
import { useI18n } from '../../../i18n'
import { useAudioLooperStore, type LooperTrack } from '../stores/audioLooper'

const store = useAudioLooperStore()
const { t } = useI18n()
const listEl = ref<HTMLElement | null>(null)
const { instant, itemStyle, isPlaceholder, onReorderPointerDown } = useCardReorder({
  list: listEl,
  onReorder: (from, to) => store.reorder(from, to),
})

const report = computed(() => store.compatibilityReport)
const expandedId = ref<string | null>(null)
const reorderEnabled = computed(() => !store.filterIncompatibleOnly && store.trackCount > 1)
const previewId = ref<string | null>(null)
const previewProgress = ref(0)
const audioEl = ref<HTMLAudioElement | null>(null)

const compatLabels = computed<TrackCompatLabelSet>(() => ({
  streamCopyReady: t('looper.tracks.streamCopyReady'),
  analyzing: t('looper.tracks.analyzingAudio'),
  processingRequired: t('looper.tracks.processingRequiredShort'),
  invalid: t('looper.tracks.invalidAudio'),
  unknown: t('looper.tracks.compatibilityUnknown'),
  compatibility: t('looper.tracks.compatibility'),
}))

function trackState(id: string) {
  return report.value.trackStates[id] ?? 'unknown'
}

function mismatchLine(id: string): string | null {
  const items = report.value.trackMismatches[id] ?? []
  if (!items.length) return null
  if (items.some((m) => m.field === 'sampleRate')) return t('looper.tracks.sampleRateMismatch')
  if (items.some((m) => m.field === 'codec')) return t('looper.tracks.codecMismatch')
  if (items.some((m) => m.field === 'channels' || m.field === 'channelLayout')) return t('looper.tracks.channelMismatch')
  if (items.some((m) => m.field === 'invalid')) return items[0]?.message ?? t('looper.tracks.invalidAudio')
  if (items.some((m) => m.field === 'metadata')) return t('looper.tracks.compatibilityUnknown')
  return items[0]?.message ?? t('looper.tracks.processingRequiredShort')
}

function statusLabel(track: LooperTrack): string {
  return trackCompatStateLabel(trackState(track.id), compatLabels.value, {
    analyzingAudio: track.status === 'reading',
    error: track.status === 'error' ? track.error : null,
    mismatch: mismatchLine(track.id),
  })
}

function statusTooltip(trackId: string): string {
  return trackCompatStateTooltip(trackState(trackId), compatLabels.value)
}

function toggleDetails(id: string): void {
  expandedId.value = expandedId.value === id ? null : id
}

function stopPreview() {
  const audio = audioEl.value
  audio?.pause()
  previewId.value = null
  previewProgress.value = 0
  exclusiveAudioPreview.release(stopPreview)
  store.setSequenceTrack(null)
}

function syncPreviewProgress() {
  const audio = audioEl.value
  const track = store.tracks.find((row) => row.id === previewId.value)
  if (!audio || !track?.duration) return
  const start = track.trimStart
  const trimEnd = track.trimEnd ?? track.duration
  const end = trimEnd > track.trimStart ? trimEnd : track.duration
  const span = Math.max(0.01, end - start)
  const pos = Math.max(0, audio.currentTime - start)
  previewProgress.value = Math.min(100, (pos / span) * 100)
  if (audio.currentTime >= end - 0.05) stopPreview()
}

async function togglePreview(track: LooperTrack) {
  if (track.status !== 'ready' || !track.objectUrl) return
  if (previewId.value === track.id) {
    stopPreview()
    return
  }
  stopPreview()
  previewId.value = track.id
  store.setSequenceTrack(track.id)
  exclusiveAudioPreview.register(stopPreview)
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  const audio = audioEl.value
  if (!audio) return
  audio.src = track.objectUrl
  audio.currentTime = track.trimStart
  try {
    await audio.play()
    syncPreviewProgress()
  } catch {
    stopPreview()
  }
}

onBeforeUnmount(() => {
  stopPreview()
})
</script>

<template>
  <div ref="listEl" class="space-y-2" :class="{ 'card-reorder-instant': instant }">
    <AudioTrackCard
      v-for="(track, index) in store.visiblePlaybackTracks"
      :key="track.id"
      data-reorder-item
      class="card-reorder-item touch-none select-none"
      :class="[
        reorderEnabled ? 'cursor-grab' : 'cursor-pointer',
        isPlaceholder(index) ? 'card-reorder-placeholder' : '',
      ]"
      :style="itemStyle(index)"
      @pointerdown="reorderEnabled ? onReorderPointerDown($event, index) : undefined"
      :title="store.displayName(track)"
      :format-file-name="track.fileName"
      :status="looperTrackToCardStatus(trackState(track.id), track.status === 'reading', track.status === 'error')"
      :status-label="statusLabel(track)"
      :status-tooltip="statusTooltip(track.id)"
      :status-aria-label="statusTooltip(track.id)"
      :selected="store.selectedTrackId === track.id"
      :playing="previewId === track.id"
      :playback-progress="previewId === track.id ? previewProgress : null"
      :show-play="track.status === 'ready'"
      :play-disabled="track.status !== 'ready'"
      :play-label="t('common.play')"
      :pause-label="t('common.pause')"
      @click="store.selectTrack(track.id)"
      @toggle-play="togglePreview(track)"
    >
      <template #meta>
        <template v-if="track.status === 'reading'">{{ t('looper.tracks.analyzingAudio') }}</template>
        <template v-else-if="track.status === 'error'">{{ track.error }}</template>
        <template v-else>{{ store.metaLabel(track) }}</template>
      </template>
      <template v-if="mismatchLine(track.id)" #status-extra>
        <Button
          variant="ghost"
          class="h-auto min-h-0 px-0 py-0 text-zinc-400 underline-offset-2 hover:text-zinc-200 hover:underline"
          type="button"
          @click.stop="toggleDetails(track.id)"
        >
          {{ expandedId === track.id ? t('looper.tracks.hide') : t('looper.tracks.why') }}
        </Button>
      </template>
      <template v-if="expandedId === track.id && (report.trackMismatches[track.id]?.length ?? 0) > 0" #below-meta>
        <ul
          class="mt-1 space-y-0.5 rounded-md border border-line bg-app/40 px-2 py-1.5 text-[0.7rem] text-zinc-400"
          @click.stop
        >
          <li v-for="(item, mi) in report.trackMismatches[track.id]" :key="mi">
            <span class="text-zinc-300">{{ item.field }}:</span>
            {{ item.actual }}
            <span v-if="item.expected">{{ t('looper.tracks.mismatchExpected', { expected: item.expected }) }}</span>
          </li>
        </ul>
      </template>
      <template #trailing>
        <Button
          variant="ghost"
          size="icon"
          class="icon-action icon-action--danger"
          type="button"
          :aria-label="store.trackCount > 1 ? t('looper.tracks.ariaRemoveTrack') : t('looper.tracks.ariaRemoveAudio')"
          :title="t('common.remove')"
          @click.stop="store.removeTrack(track.id)"
        >
          <Trash2 :size="16" />
        </Button>
      </template>
    </AudioTrackCard>
    <audio
      ref="audioEl"
      class="sr-only"
      preload="metadata"
      @timeupdate="syncPreviewProgress"
      @pause="previewId = null"
      @ended="stopPreview"
    />
  </div>
</template>