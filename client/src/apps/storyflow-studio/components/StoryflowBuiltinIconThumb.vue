<script setup lang="ts">
import { tintStoryflowIconSvg } from '@shared/storyflowIconSvg'
import { computed } from 'vue'
import { storyflowBuiltinIconSvg } from '../lib/storyflowBuiltinIcons'

const props = withDefaults(
  defineProps<{
    iconId: string
    color?: string
    strokeWidth?: number
    class?: string
  }>(),
  {
    color: 'currentColor',
    strokeWidth: 2,
    class: 'size-8',
  },
)

const markup = computed(() => {
  const raw = storyflowBuiltinIconSvg(props.iconId)
  if (!raw) return ''
  return tintStoryflowIconSvg(raw, {
    color: props.color,
    strokeWidth: props.strokeWidth,
  })
})
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center justify-center [&>svg]:h-full [&>svg]:w-full"
    :class="props.class"
    aria-hidden="true"
    v-html="markup"
  />
</template>