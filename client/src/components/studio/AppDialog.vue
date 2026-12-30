<script setup lang="ts">
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog'

defineProps<{
  open: boolean
  title: string
  wide?: boolean
}>()

const emit = defineEmits<{
  cancel: []
}>()

function onOpenChange(open: boolean): void {
  if (!open) emit('cancel')
}
</script>

<template>
  <Dialog :open="open" @update:open="onOpenChange">
    <DialogContent :class="wide ? 'sm:max-w-2xl' : undefined">
      <DialogHeader>
        <DialogTitle class="text-lg font-bold">{{ title }}</DialogTitle>
      </DialogHeader>
      <div class="min-w-0 max-w-full">
        <slot />
      </div>
      <DialogFooter v-if="$slots.actions" class="gap-2 sm:justify-start">
        <slot name="actions" />
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>