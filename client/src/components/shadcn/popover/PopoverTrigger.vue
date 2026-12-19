<script setup lang="ts">
import type { PopoverTriggerProps } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'
import { PopoverTrigger, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ PopoverTriggerProps>()

const delegatedProps = reactiveOmit(props, 'asChild')
const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <PopoverTrigger
    data-slot="popover-trigger"
    :as-child="props.asChild"
    v-bind="forwardedProps"
  >
    <slot />
  </PopoverTrigger>
</template>