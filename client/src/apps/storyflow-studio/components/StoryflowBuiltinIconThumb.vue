<script setup lang="ts">
import { HugeiconsIcon } from '@hugeicons/vue'
import { computed } from 'vue'
import { storyflowBuiltinHugeicon } from '@shared/storyflowBuiltinIconHugeicons'

const props = withDefaults(
  defineProps<{
    iconId: string
    color?: string
    strokeWidth?: number
    class?: string
  }>(),
  {
    color: 'currentColor',
    strokeWidth: 1.75,
    class: 'size-8',
  },
)

const icon = computed(() => storyflowBuiltinHugeicon(props.iconId))

const sizeClass = computed(() => {
  const value = props.class ?? 'size-8'
  return value.includes('size-') ? value : `${value} size-8`
})
</script>

<template>
  <span
    v-if="icon"
    class="inline-flex shrink-0 items-center justify-center [&>svg]:h-full [&>svg]:w-full"
    :class="sizeClass"
    aria-hidden="true"
  >
    <HugeiconsIcon
      :icon="icon"
      class="h-full w-full"
      :color="props.color"
      :stroke-width="props.strokeWidth"
    />
  </span>
</template>