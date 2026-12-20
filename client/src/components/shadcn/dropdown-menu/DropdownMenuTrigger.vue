<script setup lang="ts">
import type { DropdownMenuTriggerProps } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'
import { DropdownMenuTrigger, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ DropdownMenuTriggerProps>()

const delegatedProps = reactiveOmit(props, 'asChild')
const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <DropdownMenuTrigger
    data-slot="dropdown-menu-trigger"
    :as-child="props.asChild"
    v-bind="forwardedProps"
  >
    <slot />
  </DropdownMenuTrigger>
</template>