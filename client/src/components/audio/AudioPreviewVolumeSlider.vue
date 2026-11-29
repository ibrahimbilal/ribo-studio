<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: number
    ariaLabel: string
    min?: number
    max?: number
    step?: number
    disabled?: boolean
  }>(),
  {
    min: 0,
    max: 100,
    step: 1,
    disabled: false,
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const progress = () => {
  const span = props.max - props.min
  if (span <= 0) return 0
  return Math.min(100, Math.max(0, ((props.modelValue - props.min) / span) * 100))
}

function onInput(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  emit('update:modelValue', Number(target.value))
}
</script>

<template>
  <input
    class="preview-volume"
    type="range"
    :min="min"
    :max="max"
    :step="step"
    :value="modelValue"
    :disabled="disabled"
    :style="{ '--progress': `${progress()}%` }"
    :aria-label="ariaLabel"
    @input="onInput"
  />
</template>

<style scoped>
.preview-volume {
  -webkit-appearance: none;
  appearance: none;
  display: block;
  width: 100%;
  max-width: 80px;
  height: 3px;
  border-radius: 999px;
  background: linear-gradient(to right, #f4f4f5 var(--progress, 0%), #3f3f46 var(--progress, 0%));
  cursor: pointer;
}

.preview-volume:disabled {
  cursor: default;
  opacity: 0.45;
}

.preview-volume::-webkit-slider-runnable-track {
  height: 3px;
  background: transparent;
}

.preview-volume::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 10px;
  margin-top: -3.5px;
  border: 0;
  border-radius: 999px;
  background: #f4f4f5;
}

.preview-volume::-moz-range-track {
  height: 3px;
  background: transparent;
  border: 0;
}

.preview-volume::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border: 0;
  border-radius: 999px;
  background: #f4f4f5;
}
</style>