<script setup lang="ts">
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/shadcn/empty'

defineProps<{
  title: string
  text?: string
}>()
</script>

<template>
  <Empty class="empty-state border-none bg-transparent p-0">
    <EmptyHeader>
      <EmptyTitle class="text-sm font-semibold">{{ title }}</EmptyTitle>
      <EmptyDescription v-if="text">{{ text }}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent v-if="$slots.default">
      <slot />
    </EmptyContent>
  </Empty>
</template>