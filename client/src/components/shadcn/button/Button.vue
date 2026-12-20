<script setup lang="ts">
import type { Component, HTMLAttributes } from 'vue'
import type { ButtonVariants } from '.'
import { cn } from 'cn'
import { Primitive } from 'reka-ui'
import { computed } from 'vue'
import { buttonVariants } from '.'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    as?: string | Component
    asChild?: boolean
    variant?: ButtonVariants['variant']
    size?: ButtonVariants['size']
    class?: HTMLAttributes['class']
  }>(),
  {
    variant: 'default',
    size: 'default',
  },
)

const classes = computed(() =>
  cn(buttonVariants({ variant: props.variant, size: props.size }), props.class),
)

const usesPrimitive = computed(() => {
  if (props.asChild) return true
  if (props.as === undefined || props.as === 'button') return false
  return true
})
</script>

<template>
  <Primitive
    v-if="usesPrimitive"
    data-slot="button"
    :data-variant="props.variant"
    :data-size="props.size"
    :as="props.as"
    :as-child="props.asChild"
    :class="classes"
    v-bind="$attrs"
  >
    <slot />
  </Primitive>
  <button
    v-else
    type="button"
    data-slot="button"
    :data-variant="props.variant"
    :data-size="props.size"
    :class="classes"
    v-bind="$attrs"
  >
    <slot />
  </button>
</template>