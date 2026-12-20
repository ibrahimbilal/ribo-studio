<script setup lang="ts">
import type { ContextMenuSubProps } from 'reka-ui'
import {
  ContextMenuSub,
  useForwardProps,
} from 'reka-ui'

const props = defineProps</* @vue-ignore */ ContextMenuSubProps>()

const forwardedProps = useForwardProps(props)
</script>

<template>
  <ContextMenuSub
    data-slot="context-menu-sub"
    v-bind="forwardedProps"
  >
    <slot />
  </ContextMenuSub>
</template>