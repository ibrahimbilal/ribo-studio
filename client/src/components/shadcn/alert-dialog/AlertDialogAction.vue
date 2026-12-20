<script setup lang="ts">
import type { AlertDialogActionProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import type { ButtonVariants } from '@/components/shadcn/button'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { AlertDialogAction, useForwardProps } from 'reka-ui'
import { buttonVariants } from '@/components/shadcn/button'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps</* @vue-ignore */ AlertDialogActionProps & {
    class?: HTMLAttributes['class']
    variant?: ButtonVariants['variant']
    size?: ButtonVariants['size']
  }>(),
  {
    variant: 'default',
    size: 'default',
  },
)

const delegatedProps = reactiveOmit(props, 'class', 'variant', 'size', 'asChild')

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <AlertDialogAction
    data-slot="alert-dialog-action"
    :as-child="props.asChild"
    v-bind="{ ...$attrs, ...forwardedProps }"
    :class="cn('', buttonVariants({ variant, size }), props.class)"
  >
    <slot />
  </AlertDialogAction>
</template>