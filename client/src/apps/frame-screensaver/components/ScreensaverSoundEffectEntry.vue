<script setup lang="ts">
import type { SoundEffectLibraryEntry } from '../../../lib/api'
import type { ScreensaverSoundEffectItem } from '@shared/screensaverSoundEffects'
import { Trash2 } from '@lucide/vue'
import { computed } from 'vue'
import AudioTrackCard from '../../../components/audio/AudioTrackCard.vue'
import { screensaverAudioToTrackCardStatus } from '../../../lib/audioTrackCardStatus'
import SliderField from '../../../components/SliderField.vue'
import { useI18n } from '../../../i18n'
import {
  joinDetailTooltip,
  soundEffectCardDetailLines,
  soundEffectCardMetaFromLayer,
  soundEffectCardMetaLine,
} from '../lib/soundEffectLibraryCardMeta'
import { S } from '../lib/screensaverI18n'
import { useScreensaverStore } from '../stores/screensaver'

const props = defineProps<{
  item: ScreensaverSoundEffectItem
  library: SoundEffectLibraryEntry[]
}>()

const store = useScreensaverStore()
const { t } = useI18n()

const runtime = computed(() => store.soundEffectRuntime[props.item.id] ?? null)

const libraryEntry = computed(
  () => props.library.find((row) => row.id === props.item.audioFileId) ?? null,
)

const cardMeta = computed(() =>
  soundEffectCardMetaFromLayer(props.item, runtime.value, libraryEntry.value),
)

const detailLabels = computed(() => ({
  file: t(S('settings.soundEffects.libraryDetailFile')),
  size: t(S('settings.soundEffects.libraryDetailSize')),
  duration: t(S('settings.soundEffects.libraryDetailDuration')),
  format: t(S('settings.soundEffects.libraryDetailFormat')),
  uploaded: t(S('settings.soundEffects.libraryDetailUploaded')),
}))

const title = computed(
  () =>
    libraryEntry.value?.originalFilename ||
    props.item.fileName ||
    t(S('settings.soundEffects.unnamed')),
)

const metaLine = computed(() => (cardMeta.value ? soundEffectCardMetaLine(cardMeta.value) : ''))

const trackStatus = computed(() =>
  screensaverAudioToTrackCardStatus(runtime.value?.availability ?? 'idle'),
)

const titleTooltip = computed(() =>
  cardMeta.value ? joinDetailTooltip(soundEffectCardDetailLines(cardMeta.value, detailLabels.value)) : null,
)

const statusLabel = computed(() => {
  const availability = runtime.value?.availability ?? 'idle'
  if (availability === 'uploading' || availability === 'validating') return t('common.loading')
  if (availability === 'available') return t(S('settings.soundEffects.streamCopyReady'))
  if (availability === 'missing') return t('common.audio.missing')
  if (availability === 'error') return t('common.fileStatus.uploadFailed')
  return null
})

const statusTooltip = computed(() => {
  const availability = runtime.value?.availability ?? 'idle'
  if (availability === 'available') return t(S('settings.soundEffects.streamCopyReady'))
  if (availability === 'uploading' || availability === 'validating') return t('common.loading')
  return titleTooltip.value
})

const formatFileName = computed(() => cardMeta.value?.originalFilename ?? props.item.fileName)
const formatLabel = computed(() => cardMeta.value?.format ?? null)

const statusAriaLabel = computed(() => {
  const availability = runtime.value?.availability ?? 'idle'
  if (availability === 'available') return t(S('settings.soundEffects.libraryReadyStatus'))
  if (availability === 'uploading' || availability === 'validating') return t('common.loading')
  if (availability === 'missing') return t('common.audio.missing')
  if (availability === 'error') return t('common.fileStatus.uploadFailed')
  return null
})

function onLibraryChange(event: Event) {
  const id = (event.target as HTMLSelectElement).value
  if (!id) return
  const asset = props.library.find((row) => row.id === id)
  if (!asset) return
  void store.selectSoundEffectAssetForEntry(props.item.id, {
    id: asset.id,
    name: asset.name,
    size: asset.fileSize,
    duration: asset.duration,
    bitrate: asset.bitrate,
    sampleRate: asset.sampleRate,
    channels: asset.channels,
  })
}
</script>

<template>
  <AudioTrackCard
    :title="title"
    :title-tooltip="titleTooltip"
    :meta-line="metaLine || null"
    :status="trackStatus"
    :status-label="statusLabel"
    :status-tooltip="statusTooltip"
    :status-aria-label="statusAriaLabel ?? statusTooltip"
    :format-file-name="formatFileName"
    :format-label="formatLabel"
    :show-format-badge="Boolean(formatFileName || formatLabel)"
    :show-status-row="Boolean(statusLabel)"
    :error-message="runtime?.error ?? null"
  >
    <template #body>
      <label class="block text-xs text-zinc-400">
        {{ t(S('settings.soundEffects.library')) }}
        <select
          class="field mt-1"
          :value="item.audioFileId ?? ''"
          :disabled="!store.soundEffectsEnabled"
          @change="onLibraryChange"
        >
          <option value="">{{ t(S('settings.soundEffects.chooseFile')) }}</option>
          <option v-for="row in library" :key="row.id" :value="row.id">{{ row.name }}</option>
          <option
            v-if="item.audioFileId && !library.some((row) => row.id === item.audioFileId)"
            :value="item.audioFileId"
          >
            {{ item.fileName || item.audioFileId }}
          </option>
        </select>
      </label>
      <SliderField
        :label="t(S('settings.soundEffects.volume'))"
        :min="0"
        :max="100"
        :step="1"
        suffix="%"
        :model-value="item.volume"
        @update:model-value="store.setSoundEffectEntryVolume(item.id, $event)"
      />
    </template>
    <template #trailing>
      <button
        type="button"
        class="icon-action icon-action--danger"
        :aria-label="t(S('settings.soundEffects.remove'))"
        :title="t(S('settings.soundEffects.remove'))"
        @click="store.removeSoundEffectEntry(item.id)"
      >
        <Trash2 :size="16" />
      </button>
    </template>
  </AudioTrackCard>
</template>