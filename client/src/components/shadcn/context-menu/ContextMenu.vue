<script setup lang="ts">
import type { ContextMenuRootProps } from 'reka-ui'
import { ContextMenuRoot, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ ContextMenuRootProps>()

const forwardedProps = useForwardProps(props)
</script>

<template>
  <ContextMenuRoot
    data-slot="context-menu"
    v-bind="forwardedProps"
  >
    <slot />
  </ContextMenuRoot>
</template>