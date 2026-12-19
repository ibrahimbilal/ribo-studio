<script setup lang="ts">
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select'
import { computed } from 'vue'

export type StudioSelectOption = {
  value: string
  label: string
  disabled?: boolean
}

/** Reka UI forbids `SelectItem value=""` (empty clears the trigger). App code may still use `''`. */
const STUDIO_SELECT_EMPTY_SENTINEL = '__ribo_select_empty__'

function toSelectValue(value: string): string {
  return value === '' ? STUDIO_SELECT_EMPTY_SENTINEL : value
}

function fromSelectValue(value: string): string {
  return value === STUDIO_SELECT_EMPTY_SENTINEL ? '' : value
}

const props = withDefaults(
  defineProps<{
    modelValue: string
    options: StudioSelectOption[]
    ariaLabel?: string
    triggerClass?: string
    contentClass?: string
    disabled?: boolean
    placeholder?: string
  }>(),
  {
    triggerClass: 'min-w-[12rem]',
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const selectModelValue = computed(() => toSelectValue(props.modelValue))

const selectOptions = computed(() =>
  props.options.map((item) => ({
    ...item,
    selectValue: toSelectValue(item.value),
  })),
)

function onUpdate(value: unknown) {
  if (value == null) return
  emit('update:modelValue', fromSelectValue(String(value)))
}
</script>

<template>
  <Select :model-value="selectModelValue" :disabled="disabled" @update:model-value="onUpdate">
    <SelectTrigger :class="triggerClass" :disabled="disabled" :aria-label="ariaLabel ?? undefined">
      <SelectValue :placeholder="placeholder" />
    </SelectTrigger>
    <SelectContent :class="contentClass">
      <SelectItem
        v-for="item in selectOptions"
        :key="item.selectValue"
        :value="item.selectValue"
        :disabled="item.disabled"
      >
        {{ item.label }}
      </SelectItem>
    </SelectContent>
  </Select>
</template>