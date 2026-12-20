<script lang="ts" setup>
import type { HTMLAttributes } from 'vue'

import { ArrowRight01Icon as ArrowRight01IconData } from '@hugeicons/core-free-icons'
import { createHugeicon } from '@/lib/hugeiconsShim'

const ArrowRight01Icon = createHugeicon(ArrowRight01IconData)
import { cn } from 'cn'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <li
    data-slot="breadcrumb-separator"
    role="presentation"
    aria-hidden="true"
    :class="cn('[&>svg]:size-3.5', props.class)"
  >
    <slot>
      <ArrowRight01Icon class="rtl:rotate-180" />
    </slot>
  </li>
</template>
