<script setup lang="ts">
import { Checkbox } from '@/components/shadcn/checkbox'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    checked?: boolean
    indeterminate?: boolean
    disabled?: boolean
    ariaLabel?: string
  }>(),
  {
    checked: false,
    indeterminate: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  change: [checked: boolean]
}>()

const checkedState = computed(() => {
  if (props.indeterminate) return 'indeterminate' as const
  return props.checked
})

function onUpdate(value: boolean | 'indeterminate'): void {
  if (value === 'indeterminate') return
  emit('change', value)
}
</script>

<template>
  <Checkbox
    :checked="checkedState"
    :disabled="disabled"
    :aria-label="ariaLabel"
    @update:checked="onUpdate"
  />
</template>