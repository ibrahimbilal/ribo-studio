<script setup lang="ts">
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/shadcn/alert-dialog'
import { Button } from '@/components/shadcn/button'

defineProps<{
  open: boolean
  title: string
  description?: string
  confirmLabel: string
  cancelLabel: string
  destructive?: boolean
}>()

const emit = defineEmits<{
  cancel: []
  confirm: []
}>()

function onOpenChange(open: boolean): void {
  if (!open) emit('cancel')
}
</script>

<template>
  <AlertDialog :open="open" @update:open="onOpenChange">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ title }}</AlertDialogTitle>
        <AlertDialogDescription v-if="description">{{ description }}</AlertDialogDescription>
      </AlertDialogHeader>
      <div v-if="$slots.default">
        <slot />
      </div>
      <AlertDialogFooter class="gap-2 sm:justify-start">
        <slot name="actions">
          <AlertDialogCancel as-child>
            <Button variant="ghost" type="button">{{ cancelLabel }}</Button>
          </AlertDialogCancel>
          <AlertDialogAction as-child>
            <Button
              :variant="destructive ? 'destructive' : 'default'"
              type="button"
              @click="emit('confirm')"
            >
              {{ confirmLabel }}
            </Button>
          </AlertDialogAction>
        </slot>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>