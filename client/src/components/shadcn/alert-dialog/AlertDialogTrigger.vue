<script setup lang="ts">
import type { AlertDialogTriggerProps } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'
import { AlertDialogTrigger, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ AlertDialogTriggerProps>()

const delegatedProps = reactiveOmit(props, 'asChild')
const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <AlertDialogTrigger
    data-slot="alert-dialog-trigger"
    :as-child="props.asChild"
    v-bind="forwardedProps"
  >
    <slot />
  </AlertDialogTrigger>
</template>