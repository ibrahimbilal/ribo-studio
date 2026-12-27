<script setup lang="ts">
import type { NumberFieldIncrementProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import { PlusSignIcon as PlusSignIconData } from '@hugeicons/core-free-icons'
import { createHugeicon } from '@/lib/hugeiconsShim'

const PlusSignIcon = createHugeicon(PlusSignIconData)
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { NumberFieldIncrement, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ NumberFieldIncrementProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')

const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <NumberFieldIncrement data-slot="increment" v-bind="forwarded" :class="cn('absolute top-1/2 -translate-y-1/2 end-0 disabled:cursor-not-allowed disabled:opacity-20 p-3 cursor-pointer', props.class)">
    <slot>
      <PlusSignIcon class="h-4 w-4" />
    </slot>
  </NumberFieldIncrement>
</template>
