<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog'
import { Progress } from '@/components/shadcn/progress'
import StudioSelect from '@/components/studio/StudioSelect.vue'
import { Download } from '@/lib/riboIcons'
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

function onResolutionChange(raw: string): void {
  const [width, height] = raw.split('x').map(Number)
  if (!width || !height) return
  const option = resolutionOptions.value.find((item) => item.width === width && item.height === height)
  if (!option) return
  settings.value.width = option.width
  settings.value.height = option.height
  store.setExportResolution(option.width, option.height)
}

const resolutionSelectOptions = computed(() =>
  resolutionOptions.value.map((option) => ({
    value: `${option.width}x${option.height}`,
    label: option.label,
  })),
)

const fpsSelectOptions = computed(() => [
  { value: '30', label: '30' },
  { value: '60', label: '60' },
])

const qualitySelectOptions = computed(() => [
  { value: 'standard', label: t('storyflow.export.qualityStandard') },
  { value: 'high', label: t('storyflow.export.qualityHigh') },
  { value: 'maximum', label: t('storyflow.export.qualityMaximum') },
])

const selectedResolutionKey = computed(
  () => `${settings.value.width}x${settings.value.height}`,
)

watch(open, (isOpen) => {
  if (!isOpen || exporting.value) return
  settings.value = defaultStoryflowExportRequest(store.doc)
})

let abort: AbortController | null = null

function onOpenChange(next: boolean): void {
  if (next) {
    open.value = true
    return
  }
  if (!exporting.value) open.value = false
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
  <Dialog :open="open" @update:open="onOpenChange">
    <DialogContent class="sm:max-w-md" :show-close-button="!exporting">
      <DialogHeader>
        <DialogTitle>{{ t('storyflow.export.title') }}</DialogTitle>
      </DialogHeader>
      <p class="text-sm text-muted-foreground">
        {{ t('storyflow.export.summary', { duration: durationSec.toFixed(1), frames: String(frameCount) }) }}
      </p>
      <div class="grid grid-cols-2 gap-3 text-sm">
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.export.resolution') }}</span>
          <StudioSelect
            :model-value="selectedResolutionKey"
            :options="resolutionSelectOptions"
            trigger-class="field w-full"
            :disabled="exporting"
            :aria-label="t('storyflow.export.resolution')"
            @update:model-value="onResolutionChange"
          />
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.export.fps') }}</span>
          <StudioSelect
            :model-value="String(settings.fps)"
            :options="fpsSelectOptions"
            trigger-class="field w-full"
            :disabled="exporting"
            :aria-label="t('storyflow.export.fps')"
            @update:model-value="settings.fps = Number($event) as 30 | 60"
          />
        </label>
        <label class="col-span-2 block">
          <span class="section-label mb-1 block">{{ t('storyflow.export.quality') }}</span>
          <StudioSelect
            v-model="settings.quality"
            :options="qualitySelectOptions"
            trigger-class="field w-full"
            :disabled="exporting"
            :aria-label="t('storyflow.export.quality')"
          />
        </label>
      </div>
      <div v-if="exporting || progress > 0" class="flex flex-col gap-1">
        <Progress :model-value="Math.round(progress * 100)" class="h-2" />
        <p class="text-xs text-muted-foreground">{{ message }}</p>
      </div>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <Button v-if="downloadUrl && !exporting" as-child class="w-full">
        <a :href="downloadUrl" download>
          <Download data-icon="inline-start" :size="16" />
          {{ t('storyflow.export.download') }}
        </a>
      </Button>
      <DialogFooter class="gap-2 sm:justify-end">
        <Button v-if="exporting" variant="secondary" type="button" @click="cancelExport">
          {{ t('storyflow.export.cancel') }}
        </Button>
        <Button v-else type="button" @click="startExport">
          {{ t('storyflow.export.start') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>