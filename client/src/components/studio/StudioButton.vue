<script setup lang="ts">
import type { ButtonVariants } from '@/components/shadcn/button'
import { Button } from '@/components/shadcn/button'
import type { PrimitiveProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'

const props = withDefaults(
  defineProps<
    PrimitiveProps & {
      variant?: ButtonVariants['variant']
      size?: ButtonVariants['size']
      class?: HTMLAttributes['class']
      disabled?: boolean
    }
  >(),
  {
    as: 'button',
  },
)
</script>

<template>
  <Button
    :variant="props.variant"
    :size="props.size"
    :class="props.class"
    :as="props.as"
    :as-child="props.asChild"
    :disabled="props.disabled"
  >
    <slot />
  </Button>
</template>