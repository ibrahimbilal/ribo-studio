<script setup lang="ts">
import { Download, X } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import {
  defaultStoryflowExportRequest,
  parseStoryflowExportOutputSize,
  storyflowExportFrameCount,
} from '@shared/storyflowExport'
import {
  storyflowAspectRatioFromExport,
  storyflowResolutionOptionsForAspect,
} from '@shared/storyflowProject'
import { storyflowTotalDurationSec } from '@shared/storyflowTimeline'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'
import { submitStoryflowExport, type StoryflowExportUpdate } from '../lib/storyflowExportJob'

const open = defineModel<boolean>('open', { default: false })
const store = useStoryflowStore()
const { t } = useI18n()

const settings = ref(defaultStoryflowExportRequest(store.doc))
const exporting = ref(false)
const progress = ref(0)
const message = ref('')
const error = ref<string | null>(null)
const downloadUrl = ref<string | null>(null)

const durationSec = computed(() => storyflowTotalDurationSec(store.doc.scenes))
const frameCount = computed(() => storyflowExportFrameCount(store.doc, settings.value.fps))
const exportAspectRatio = computed(() => storyflowAspectRatioFromExport(store.doc.export))
const resolutionOptions = computed(() => storyflowResolutionOptionsForAspect(exportAspectRatio.value))

watch(
  () => store.doc.export,
  (exportSettings) => {
    const parsed = parseStoryflowExportOutputSize(exportSettings.width, exportSettings.height)
    settings.value.width = parsed.width
    settings.value.height = parsed.height
  },
  { deep: true },
)

function onResolutionChange(event: Event): void {
  const raw = (event.target as HTMLSelectElement).value
  const [width, height] = raw.split('x').map(Number)
  if (!width || !height) return
  const option = resolutionOptions.value.find((item) => item.width === width && item.height === height)
  if (!option) return
  settings.value.width = option.width
  settings.value.height = option.height
  store.setExportResolution(option.width, option.height)
}

const selectedResolutionKey = computed(
  () => `${settings.value.width}x${settings.value.height}`,
)

watch(open, (isOpen) => {
  if (!isOpen || exporting.value) return
  settings.value = defaultStoryflowExportRequest(store.doc)
})

let abort: AbortController | null = null

function close(): void {
  if (exporting.value) return
  open.value = false
}

async function startExport(): Promise<void> {
  error.value = null
  downloadUrl.value = null
  exporting.value = true
  progress.value = 0
  message.value = t('storyflow.export.preparing')
  abort = new AbortController()
  try {
    const url = await submitStoryflowExport({
      doc: store.doc,
      assetUrls: store.assetUrls,
      projectAssets: store.projectAssets,
      settings: settings.value,
      downloadName: `${store.doc.name || 'story'}.mp4`,
      signal: abort.signal,
      onUpdate: (patch: StoryflowExportUpdate) => {
        progress.value = patch.progress ?? 0
        if (patch.message) message.value = patch.message
        if (patch.error) error.value = patch.error
        if (patch.downloadUrl) downloadUrl.value = patch.downloadUrl
      },
    })
    downloadUrl.value = url
    message.value = t('storyflow.export.done')
  } catch (err) {
    console.error('StoryFlow export failed:', err)
    if (err instanceof DOMException && err.name === 'AbortError') {
      message.value = t('storyflow.export.cancelled')
    } else {
      error.value = exportErrorMessage(err)
    }
  } finally {
    exporting.value = false
    abort = null
  }
}

function cancelExport(): void {
  abort?.abort()
}

function exportErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message.trim()) return err.message
  if (typeof err === 'string' && err.trim()) return err.trim()
  return t('storyflow.export.failed')
}
</script>

<template>
  <div
    v-if="open"
    class="scrim z-40 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    :aria-label="t('storyflow.export.title')"
  >
    <div class="studio-panel w-full max-w-md space-y-4 p-5 shadow-xl">
      <div class="flex items-start justify-between gap-3">
        <h2 class="text-lg font-semibold text-zinc-100">{{ t('storyflow.export.title') }}</h2>
        <button type="button" class="-mt-2 -mr-2 rounded-full p-2 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-400/10 cursor-pointer" :disabled="exporting" @click="close">
          <X :size="18" />
        </button>
      </div>
      <p class="text-sm text-zinc-400">
        {{ t('storyflow.export.summary', { duration: durationSec.toFixed(1), frames: String(frameCount) }) }}
      </p>
      <div class="grid grid-cols-2 gap-3 text-sm">
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.export.resolution') }}</span>
          <select
            :value="selectedResolutionKey"
            class="field w-full"
            :disabled="exporting"
            @change="onResolutionChange"
          >
            <option
              v-for="option in resolutionOptions"
              :key="`${option.width}x${option.height}`"
              :value="`${option.width}x${option.height}`"
            >
              {{ option.label }}
            </option>
          </select>
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.export.fps') }}</span>
          <select v-model="settings.fps" class="field w-full" :disabled="exporting">
            <option :value="30">30</option>
            <option :value="60">60</option>
          </select>
        </label>
        <label class="col-span-2 block">
          <span class="section-label mb-1 block">{{ t('storyflow.export.quality') }}</span>
          <select v-model="settings.quality" class="field w-full" :disabled="exporting">
            <option value="standard">{{ t('storyflow.export.qualityStandard') }}</option>
            <option value="high">{{ t('storyflow.export.qualityHigh') }}</option>
            <option value="maximum">{{ t('storyflow.export.qualityMaximum') }}</option>
          </select>
        </label>
      </div>
      <div v-if="exporting || progress > 0" class="space-y-1">
        <div class="h-2 overflow-hidden rounded-full bg-zinc-800">
          <div class="h-full bg-amber-400 transition-all" :style="{ width: `${Math.round(progress * 100)}%` }" />
        </div>
        <p class="text-xs text-zinc-500">{{ message }}</p>
      </div>
      <p v-if="error" class="text-sm text-red-400">{{ error }}</p>
      <a
        v-if="downloadUrl && !exporting"
        :href="downloadUrl"
        class="btn btn-primary flex w-full cursor-pointer items-center justify-center gap-2"
        download
      >
        <Download :size="16" /> {{ t('storyflow.export.download') }}
      </a>
      <div class="flex justify-end gap-2 pt-1">
        <button v-if="exporting" type="button" class="btn btn-ghost cursor-pointer" @click="cancelExport">
          {{ t('storyflow.export.cancel') }}
        </button>
        <button v-else type="button" class="btn btn-primary cursor-pointer" @click="startExport">
          {{ t('storyflow.export.start') }}
        </button>
      </div>
    </div>
  </div>
</template>