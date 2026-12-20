<script setup lang="ts">
import type { AlertDialogProps } from 'reka-ui'
import { AlertDialogRoot, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ AlertDialogProps>()

const forwardedProps = useForwardProps(props)
</script>

<template>
  <AlertDialogRoot v-slot="slotProps" data-slot="alert-dialog" v-bind="forwardedProps">
    <slot v-bind="slotProps" />
  </AlertDialogRoot>
</template>