<script setup lang="ts">
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/shadcn/field'

defineProps<{
  label: string
  hint?: string
  tooltip?: string
}>()
</script>

<template>
  <Field
    orientation="horizontal"
    class="max-sm:flex-col max-sm:items-stretch items-start gap-2 border-b border-line py-3 last:border-b-0 sm:gap-6"
  >
    <FieldContent class="min-w-0 flex-1">
      <div class="flex items-center gap-1.5">
        <FieldLabel class="text-sm font-medium text-ink">{{ label }}</FieldLabel>
        <span
          v-if="tooltip"
          class="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-line-strong text-[10px] font-bold text-faint"
          :title="tooltip"
          tabindex="0"
          :aria-label="tooltip"
        >
          ?
        </span>
      </div>
      <FieldDescription v-if="hint" class="text-xs text-faint">
        {{ hint }}
      </FieldDescription>
    </FieldContent>
    <div class="flex shrink-0 items-center gap-2 sm:justify-end">
      <slot />
    </div>
  </Field>
</template>