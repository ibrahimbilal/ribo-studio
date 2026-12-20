<script lang="ts" setup>
import type { HTMLAttributes } from 'vue'

import { MoreHorizontalCircle01Icon as MoreHorizontalCircle01IconData } from '@hugeicons/core-free-icons'
import { createHugeicon } from '@/lib/hugeiconsShim'

const MoreHorizontalCircle01Icon = createHugeicon(MoreHorizontalCircle01IconData)
import { cn } from 'cn'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <span
    data-slot="breadcrumb-ellipsis"
    role="presentation"
    aria-hidden="true"
    :class="cn('size-4 [&>svg]:size-3.5 flex items-center justify-center', props.class)"
  >
    <slot>
      <MoreHorizontalCircle01Icon />
    </slot>
    <span class="sr-only">More</span>
  </span>
</template>
