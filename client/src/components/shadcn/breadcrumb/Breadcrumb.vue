<script lang="ts" setup>
import type { HTMLAttributes } from 'vue'
import { cn } from 'cn'

const props = defineProps<{
  class?: HTMLAttributes['class']
  ariaLabel?: string
}>()
</script>

<template>
  <nav
    :aria-label="props.ariaLabel ?? 'Breadcrumb'"
    data-slot="breadcrumb"
    :class="cn('min-w-0', props.class)"
  >
    <slot />
  </nav>
</template>
