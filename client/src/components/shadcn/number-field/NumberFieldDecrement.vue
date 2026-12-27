<script setup lang="ts">
import type { NumberFieldDecrementProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import { MinusSignIcon as MinusSignIconData } from '@hugeicons/core-free-icons'
import { createHugeicon } from '@/lib/hugeiconsShim'

const MinusSignIcon = createHugeicon(MinusSignIconData)
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { NumberFieldDecrement, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ NumberFieldDecrementProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')

const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <NumberFieldDecrement data-slot="decrement" v-bind="forwarded" :class="cn('absolute top-1/2 -translate-y-1/2 start-0 p-3 disabled:cursor-not-allowed disabled:opacity-20 cursor-pointer', props.class)">
    <slot>
      <MinusSignIcon class="h-4 w-4" />
    </slot>
  </NumberFieldDecrement>
</template>
