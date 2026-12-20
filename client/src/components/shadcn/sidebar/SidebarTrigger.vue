<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { LayoutLeftIcon as LayoutLeftIconData } from '@hugeicons/core-free-icons'
import { createHugeicon } from '@/lib/hugeiconsShim'

const LayoutLeftIcon = createHugeicon(LayoutLeftIconData)
import { cn } from 'cn'
import { Button } from '@/components/shadcn/button'
import { useSidebar } from './utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
  ariaLabel?: string
}>()

const { toggleSidebar } = useSidebar()
</script>

<template>
  <Button
    data-sidebar="trigger"
    data-slot="sidebar-trigger"
    :variant="'ghost'"
    size="icon-lg"
    type="button"
    :aria-label="props.ariaLabel"
    :class="cn('bg-transparent', props.class)"
    @click="toggleSidebar"
  >
    <LayoutLeftIcon class="rtl:rotate-180" />
    <span class="sr-only">{{ props.ariaLabel ?? 'Toggle sidebar' }}</span>
  </Button>
</template>
