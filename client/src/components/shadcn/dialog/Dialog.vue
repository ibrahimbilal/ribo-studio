<script setup lang="ts">
import type { DialogRootProps } from 'reka-ui'
import { DialogRoot, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ DialogRootProps>()

const forwardedProps = useForwardProps(props)
</script>

<template>
  <DialogRoot
    v-slot="slotProps"
    data-slot="dialog"
    v-bind="forwardedProps"
  >
    <slot v-bind="slotProps" />
  </DialogRoot>
</template>