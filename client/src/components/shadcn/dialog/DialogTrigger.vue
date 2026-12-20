<script setup lang="ts">
import type { DialogTriggerProps } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'
import { DialogTrigger, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ DialogTriggerProps>()

const delegatedProps = reactiveOmit(props, 'asChild')
const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <DialogTrigger
    data-slot="dialog-trigger"
    :as-child="props.asChild"
    v-bind="forwardedProps"
  >
    <slot />
  </DialogTrigger>
</template>