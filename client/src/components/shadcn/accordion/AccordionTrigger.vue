<script setup lang="ts">
import type { AccordionTriggerProps } from 'reka-ui'
import { ArrowDown01Icon as ArrowDown01IconData, ArrowUp01Icon as ArrowUp01IconData } from '@hugeicons/core-free-icons'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import {
  AccordionHeader,
  AccordionTrigger,
} from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { createHugeicon } from '@/lib/hugeiconsShim'

const ArrowDown01Icon = createHugeicon(ArrowDown01IconData)
const ArrowUp01Icon = createHugeicon(ArrowUp01IconData)

const props = defineProps</* @vue-ignore */ AccordionTriggerProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')
</script>

<template>
  <AccordionHeader class="flex">
    <AccordionTrigger
      data-slot="accordion-trigger"
      v-bind="delegatedProps"
      :class="
        cn(
          '**:data-[slot=accordion-trigger-icon]:text-muted-foreground gap-6 p-2 text-start text-xs/relaxed font-medium hover:underline **:data-[slot=accordion-trigger-icon]:ms-auto **:data-[slot=accordion-trigger-icon]:size-4 group/accordion-trigger relative flex flex-1 items-start justify-between transition-all outline-none disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
          props.class,
        )
      "
    >
      <slot />
      <slot name="icon">
        <ArrowDown01Icon data-slot="accordion-trigger-icon" class="pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden" />
        <ArrowUp01Icon data-slot="accordion-trigger-icon" class="pointer-events-none hidden shrink-0 group-aria-expanded/accordion-trigger:inline" />
      </slot>
    </AccordionTrigger>
  </AccordionHeader>
</template>
