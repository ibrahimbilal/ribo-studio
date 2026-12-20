<script setup lang="ts">
import { ImagePlus } from '@/lib/riboIcons'
import { Button } from '@/components/shadcn/button'

defineProps<{
  disabled?: boolean
}>()

const emit = defineEmits<{
  create: []
}>()
</script>

<template>
  <Button
    variant="ghost"
    size="icon"
    type="button"
    aria-label="Create Thumbnail"
    title="Create Thumbnail"
    :disabled="disabled"
    @click="emit('create')"
  >
    <ImagePlus :size="18" />
  </Button>
</template>
