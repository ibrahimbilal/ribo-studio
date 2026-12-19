<script setup lang="ts">
import type { AlertDialogCancelProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import type { ButtonVariants } from '@/components/shadcn/button'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { AlertDialogCancel, useForwardProps } from 'reka-ui'
import { buttonVariants } from '@/components/shadcn/button'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps</* @vue-ignore */ AlertDialogCancelProps & {
    class?: HTMLAttributes['class']
    variant?: ButtonVariants['variant']
    size?: ButtonVariants['size']
  }>(),
  {
    variant: 'outline',
    size: 'default',
  },
)

const delegatedProps = reactiveOmit(props, 'class', 'variant', 'size', 'asChild')

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <AlertDialogCancel
    data-slot="alert-dialog-cancel"
    :as-child="props.asChild"
    v-bind="{ ...$attrs, ...forwardedProps }"
    :class="cn(
      '',
      buttonVariants({ variant, size }),
      props.class,
    )"
  >
    <slot />
  </AlertDialogCancel>
</template>