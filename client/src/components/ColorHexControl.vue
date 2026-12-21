<script setup lang="ts">
import { Input } from '@/components/shadcn/input'
import { normalizeHexColor } from '@shared/color'
import { nextTick, ref, watch } from 'vue'
import ColorInput from './ColorInput.vue'

const props = defineProps<{
  modelValue: string
  pickerAriaLabel: string
  hexAriaLabel?: string
  size?: 'md' | 'sm'
  embedded?: boolean
  concealed?: boolean
  additive?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  input: [value: string]
  change: [value: string]
}>()

const draft = ref(props.modelValue)
const invalid = ref(false)
const editingHex = ref(false)

watch(
  () => props.modelValue,
  (value) => {
    if (editingHex.value) return
    draft.value = value
    invalid.value = false
  },
)

function commit(value: string) {
  emit('update:modelValue', value)
  emit('input', value)
}

function onPickerInput(value: string) {
  draft.value = value
  invalid.value = false
  commit(value)
}

function onPickerChange(value: string) {
  emit('change', value)
}

function commitDraft() {
  const next = normalizeHexColor(draft.value)
  if (next) {
    draft.value = next
    invalid.value = false
    if (next !== props.modelValue) commit(next)
    return
  }
  invalid.value = true
  void nextTick(() => {
    draft.value = props.modelValue
    invalid.value = false
  })
}

function onHexFocus() {
  editingHex.value = true
}

function onHexBlur() {
  editingHex.value = false
  commitDraft()
}

function onHexKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    event.preventDefault()
    ;(event.target as HTMLInputElement | null)?.blur()
  }
}
</script>

<template>
  <span
    class="inline-flex items-center gap-2"
    :class="!concealed && 'overflow-hidden rounded-[var(--radius-control)] border border-line-strong bg-inset'"
  >
    <Input
      v-if="!concealed"
      v-model="draft"
      type="text"
      inputmode="text"
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      maxlength="9"
      :aria-invalid="invalid || undefined"
      :aria-label="hexAriaLabel ?? `${pickerAriaLabel} hex`"
      class="h-8 w-16 border-0 bg-transparent px-2 py-1 font-mono text-xs uppercase tabular-nums focus-visible:outline-none focus-visible:ring-0 !bg-transparent"
      @focus="onHexFocus"
      @blur="onHexBlur"
      @keydown="onHexKeydown"
    />
    <ColorInput
      :model-value="modelValue"
      :size="size"
      :embedded="embedded"
      :concealed="concealed"
      :additive="additive"
      :bare="!concealed"
      :aria-label="pickerAriaLabel"
      @update:model-value="onPickerInput"
      @change="onPickerChange"
    />
  </span>
</template>