<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { FileOutput } from '@/lib/riboIcons'

defineProps<{
  label: string
  disabled?: boolean
  blocker?: string | null
  hint?: string | null
}>()

const emit = defineEmits<{
  export: []
}>()
</script>

<template>
  <div>
    <Button class="w-full" type="button" :disabled="disabled" @click="emit('export')">
      <FileOutput data-icon="inline-start" :size="16" aria-hidden="true" />
      {{ label }}
    </Button>
    <slot />
  </div>
</template>