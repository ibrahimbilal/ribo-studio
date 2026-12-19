<script setup lang="ts">
import type { SelectScrollUpButtonProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import { ArrowUp01Icon as ArrowUp01IconData } from '@hugeicons/core-free-icons'
import { createHugeicon } from '@/lib/hugeiconsShim'

const ArrowUp01Icon = createHugeicon(ArrowUp01IconData)
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { SelectScrollUpButton, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ SelectScrollUpButtonProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <SelectScrollUpButton
    data-slot="select-scroll-up-button"
    v-bind="forwardedProps"
    :class="cn('bg-popover z-10 flex cursor-default items-center justify-center py-1 [&_svg:not([class*=size-])]:size-3.5', props.class)"
  >
    <slot>
      <ArrowUp01Icon />
    </slot>
  </SelectScrollUpButton>
</template>
