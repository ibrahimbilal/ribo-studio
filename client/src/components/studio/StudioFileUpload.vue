<script setup lang="ts">
import { Upload01Icon as Upload01IconData } from '@hugeicons/core-free-icons'
import { computed, ref } from 'vue'
import { createHugeicon } from '@/lib/hugeiconsShim'
import { useI18n } from '../../i18n'
import { Button } from '@/components/shadcn/button'

const Upload01Icon = createHugeicon(Upload01IconData)

const props = withDefaults(
  defineProps<{
    accept: string
    multiple?: boolean
    disabled?: boolean
    compact?: boolean
    prominent?: boolean
    label: string
    dropLabel?: string
    busyLabel?: string
    hint?: string | null
    formats?: string
    ignoreTypes?: string[]
    highlighted?: boolean
  }>(),
  {
    multiple: false,
    disabled: false,
    compact: false,
    prominent: false,
    dropLabel: undefined,
    hint: undefined,
  },
)

const emit = defineEmits<{
  files: [files: File[]]
}>()

const { t } = useI18n()

const fileInput = ref<HTMLInputElement | null>(null)
const fileDrag = ref(false)
let dragDepth = 0

const active = computed(() => props.highlighted === true || fileDrag.value)
const resolvedDropLabel = computed(() => props.dropLabel ?? t('common.dropZone.dropToUpload'))
const resolvedHint = computed(() => {
  if (props.hint === null) return ''
  if (props.hint != null && props.hint !== '') return props.hint
  return t('common.dropZone.clickToBrowse')
})
const title = computed(() => {
  if (props.disabled && props.busyLabel) return props.busyLabel
  if (active.value) return resolvedDropLabel.value
  return props.label
})
const iconSize = computed(() => (props.prominent ? 28 : props.compact ? 16 : 18))

function isFileDrag(event: DragEvent): boolean {
  const types = event.dataTransfer?.types
  if (!types) return false
  const list = Array.from(types)
  if (!list.includes('Files')) return false
  return !(props.ignoreTypes ?? []).some((type) => list.includes(type))
}

function onFileDragEnter(event: DragEvent) {
  if (props.disabled || !isFileDrag(event)) return
  dragDepth += 1
  fileDrag.value = true
}

function onFileDragLeave() {
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) fileDrag.value = false
}

function takeFiles(list: FileList | undefined | null) {
  if (!list || list.length === 0) return
  emit('files', Array.from(list))
}

function onDrop(event: DragEvent) {
  event.stopPropagation()
  dragDepth = 0
  fileDrag.value = false
  if (props.disabled || !isFileDrag(event)) return
  takeFiles(event.dataTransfer?.files)
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  takeFiles(input.files)
  input.value = ''
}

function openPicker() {
  if (props.disabled) return
  fileInput.value?.click()
}
</script>

<template>
  <div>
    <Button
      variant="outline"
      class="focus-ring h-auto w-full flex-col gap-1 rounded-lg border-dashed px-3 text-sm font-semibold whitespace-normal transition-shadow disabled:cursor-wait"
      :class="[
        active ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/30 text-foreground',
        compact || prominent ? (prominent ? 'py-16 text-base' : 'py-4') : 'py-8',
      ]"
      type="button"
      :disabled="disabled"
      @click="openPicker"
      @dragenter.prevent="onFileDragEnter"
      @dragover.prevent
      @dragleave.prevent="onFileDragLeave"
      @drop.prevent="onDrop"
    >
      <Upload01Icon :size="iconSize" class="text-muted-foreground" aria-hidden="true" />
      <span>{{ title }}</span>
      <span v-if="resolvedHint" class="text-xs font-normal text-muted-foreground">{{ resolvedHint }}</span>
      <span v-if="formats" class="mt-1 text-xs font-normal text-muted-foreground">{{ formats }}</span>
    </Button>
    <input
      ref="fileInput"
      class="hidden"
      type="file"
      :accept="accept"
      :multiple="multiple"
      @change="onFileChange"
    />
  </div>
</template>