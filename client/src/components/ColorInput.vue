<script setup lang="ts">
import { cn } from 'cn'
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: string
    size?: 'md' | 'sm'
    embedded?: boolean
    concealed?: boolean
    /** Drop outer chrome when nested in `ColorHexControl`. */
    bare?: boolean
    /** Spectrum tile for “pick a new color” triggers (palette add, etc.). */
    additive?: boolean
  }>(),
  {
    modelValue: '#ffffff',
    size: 'md',
    embedded: false,
    concealed: false,
    bare: false,
    additive: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  input: [value: string]
  change: [value: string]
}>()

const swatchRound =
  '[&::-webkit-color-swatch-wrapper]:p-0.5 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border [&::-webkit-color-swatch]:border-white/15 [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border [&::-moz-color-swatch]:border-white/15'
const swatchSquare =
  '[&::-webkit-color-swatch-wrapper]:p-0.75 [&::-webkit-color-swatch]:rounded-[calc(var(--radius-control)-5px)] [&::-webkit-color-swatch]:border [&::-webkit-color-swatch]:border-white/15 [&::-moz-color-swatch]:rounded-[calc(var(--radius-control)-5px)] [&::-moz-color-swatch]:border [&::-moz-color-swatch]:border-white/15'

const hostClass = computed(() =>
  cn('relative inline-flex shrink-0 align-middle', props.concealed && 'size-4.5'),
)

const inputClass = computed(() => {
  if (props.concealed) {
    return 'absolute inset-0 size-full cursor-pointer border-0 bg-transparent p-0 opacity-0 focus:outline-none focus-visible:outline-none'
  }
  const chrome =
    'cursor-pointer border border-line-strong bg-inset p-0 color-scheme-dark transition-[border-color] duration-150 hover:border-brand-hover focus:outline-none focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2'
  if (props.embedded) {
    return cn(
      chrome,
      'size-4.5 rounded-full border-transparent bg-transparent hover:border-white/30',
      swatchRound,
    )
  }
  if (props.bare) {
    return cn(
      'size-8 shrink-0 cursor-pointer rounded-e-[var(--radius-control)] border-0 border-s border-line-strong bg-transparent p-0 color-scheme-dark focus:outline-none focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2',
      swatchSquare,
    )
  }
  if (props.size === 'sm') {
    return cn(chrome, 'size-5 rounded-full', swatchRound)
  }
  return cn(chrome, 'size-8 rounded-[var(--radius-control)]', swatchSquare)
})

const previewClass = computed(() =>
  cn(
    'pointer-events-none size-4.5 rounded-md border border-white/20 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.25)]',
    props.additive &&
      'bg-[linear-gradient(135deg,#ef4444_0%,#eab308_25%,#22c55e_50%,#3b82f6_75%,#a855f7_100%)]',
  ),
)

function readValue(event: Event): string | null {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return null
  return target.value
}

function onInput(event: Event) {
  const value = readValue(event)
  if (value === null) return
  emit('update:modelValue', value)
  emit('input', value)
}

function onChange(event: Event) {
  const value = readValue(event)
  if (value === null) return
  emit('change', value)
}
</script>

<template>
  <span :class="hostClass">
    <span
      v-if="concealed"
      :class="previewClass"
      :style="additive ? undefined : { background: modelValue }"
      aria-hidden="true"
    />
    <input
      type="color"
      :class="inputClass"
      :value="modelValue"
      v-bind="$attrs"
      @input="onInput"
      @change="onChange"
    />
  </span>
</template>