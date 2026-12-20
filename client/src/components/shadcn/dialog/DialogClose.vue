<script setup lang="ts">
import type { DialogCloseProps } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'
import { DialogClose, useForwardProps } from 'reka-ui'

defineOptions({
  inheritAttrs: false,
})

const props = defineProps</* @vue-ignore */ DialogCloseProps>()

const delegatedProps = reactiveOmit(props, 'asChild')

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <DialogClose
    data-slot="dialog-close"
    :as-child="props.asChild"
    v-bind="{ ...$attrs, ...forwardedProps }"
  >
    <slot />
  </DialogClose>
</template>