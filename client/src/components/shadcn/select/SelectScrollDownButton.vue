<script setup lang="ts">
import type { SelectScrollDownButtonProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import { ArrowDown01Icon as ArrowDown01IconData } from '@hugeicons/core-free-icons'
import { createHugeicon } from '@/lib/hugeiconsShim'

const ArrowDown01Icon = createHugeicon(ArrowDown01IconData)
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { SelectScrollDownButton, useForwardProps } from 'reka-ui'

const props = defineProps</* @vue-ignore */ SelectScrollDownButtonProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <SelectScrollDownButton
    data-slot="select-scroll-down-button"
    v-bind="forwardedProps"
    :class="cn('bg-popover z-10 flex cursor-default items-center justify-center py-1 [&_svg:not([class*=size-])]:size-3.5', props.class)"
  >
    <slot>
      <ArrowDown01Icon />
    </slot>
  </SelectScrollDownButton>
</template>
