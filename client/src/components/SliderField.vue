<script setup lang="ts">
import { Slider } from '@/components/shadcn/slider'

const props = defineProps<{
  label: string
  modelValue: number
  min: number
  max: number
  step?: number
  suffix?: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: number]; change: [] }>()

function onUpdate(value: number[] | undefined): void {
  const next = value?.[0]
  if (next === undefined || Number.isNaN(next)) return
  emit('update:modelValue', next)
}

function onUpdateAndEmit(value: number[] | undefined): void {
  onUpdate(value)
  emit('change')
}
</script>

<template>
  <div class="block">
    <span class="mb-1 flex items-center justify-between gap-3 text-xs text-muted-foreground">
      <span>{{ label }}</span>
      <span class="tabular-nums text-foreground">{{ modelValue }}{{ suffix }}</span>
    </span>
    <Slider
      :model-value="[props.modelValue]"
      :min="min"
      :max="max"
      :step="step ?? 1"
      @update:model-value="onUpdateAndEmit"
    />
  </div>
</template>