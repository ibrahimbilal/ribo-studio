<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    width: number
    height: number
    box?: number
  }>(),
  { box: 18 },
)

const frameStyle = computed(() => {
  const max = props.box
  const scale = max / Math.max(props.width, props.height, 1)
  return {
    width: `${Math.max(3, Math.round(props.width * scale))}px`,
    height: `${Math.max(3, Math.round(props.height * scale))}px`,
  }
})
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center justify-center"
    :style="{ width: `${box}px`, height: `${box}px` }"
    aria-hidden="true"
  >
    <span class="rounded-[2px] border-2 border-current opacity-90" :style="frameStyle" />
  </span>
</template>