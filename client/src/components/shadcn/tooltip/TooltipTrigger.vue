<script setup lang="ts">
import type { TooltipTriggerProps } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'
import { TooltipTrigger, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ TooltipTriggerProps>()

const delegatedProps = reactiveOmit(props, 'asChild')
const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <TooltipTrigger
    data-slot="tooltip-trigger"
    :as-child="props.asChild"
    v-bind="forwardedProps"
  >
    <slot />
  </TooltipTrigger>
</template>