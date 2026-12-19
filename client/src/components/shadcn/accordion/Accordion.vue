<script setup lang="ts">
import type { AccordionRootEmits, AccordionRootProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import {
  AccordionRoot,
  useForwardPropsEmits,
} from 'reka-ui'

const props = defineProps</* @vue-ignore */ AccordionRootProps & { class?: HTMLAttributes['class'] }>()
const emits = defineEmits</* @vue-ignore */ AccordionRootEmits>()

const delegatedProps = reactiveOmit(props, 'class')
const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <AccordionRoot
    v-slot="slotProps"
    data-slot="accordion"
    v-bind="forwarded"
    :class="cn('overflow-hidden flex w-full flex-col not-last:border-b', props.class)"
  >
    <slot v-bind="slotProps" />
  </AccordionRoot>
</template>
