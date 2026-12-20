<script setup lang="ts">
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/shadcn/empty'
import { cn } from 'cn'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    text: string
    /** Fill the parent (preview wells, canvases). Default is a compact inline block for sidebars/lists. */
    fill?: boolean
    /** `dark` = black preview (white copy, white icon tile). `panel` = gray chrome (white icon tile). `light` = white canvas (muted icon tile). */
    surface?: 'panel' | 'dark' | 'light'
  }>(),
  { surface: 'panel' },
)

const iconClass = computed(() => {
    switch (props.surface) {
      case 'light':
        return 'border-0 bg-elevated text-foreground'
      case 'dark':
        return 'border border-black/5 bg-white text-black'
      default:
        return 'border-0 bg-muted text-foreground'
    }
})
</script>

<template>
  <Empty
    :class="cn(
      'border-none bg-transparent p-0 shadow-none',
      props.fill
        ? 'h-full w-full max-w-none min-h-0 flex-1'
        : 'empty-state flex-none',
    )"
  >
    <EmptyHeader>
      <EmptyMedia
        variant="icon"
        :class="iconClass"
      >
        <slot name="icon" />
      </EmptyMedia>
      <EmptyTitle
        :class="cn(
          'text-sm font-semibold',
          props.surface === 'dark' ? 'text-white' : 'text-foreground',
        )"
      >
        {{ title }}
      </EmptyTitle>
      <EmptyDescription
        :class="props.surface === 'dark' ? 'text-white/75' : undefined"
      >
        {{ text }}
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent v-if="$slots.default">
      <slot />
    </EmptyContent>
  </Empty>
</template>