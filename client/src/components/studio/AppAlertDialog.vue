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
import { Trash2 } from '@/lib/riboIcons'
import { computed, ref } from 'vue'

const props = defineProps<{
  open: boolean
  title: string
  description?: string
  confirmLabel: string
  cancelLabel: string
  destructive?: boolean
}>()

const confirmVariant = computed(() => (props.destructive ? 'destructive' : 'default'))

const emit = defineEmits<{
  cancel: []
  confirm: []
}>()

/** Confirm closes the dialog; skip the follow-up `update:open(false)` cancel race. */
const confirmClose = ref(false)

function onConfirmPointerDown(): void {
  confirmClose.value = true
}

function onConfirm(): void {
  confirmClose.value = true
  emit('confirm')
}

function onOpenChange(open: boolean): void {
  if (open) {
    confirmClose.value = false
    return
  }
  if (!confirmClose.value) emit('cancel')
  confirmClose.value = false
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
          <AlertDialogAction as-child :variant="confirmVariant">
            <Button
              :variant="confirmVariant"
              type="button"
              @pointerdown="onConfirmPointerDown"
              @click="onConfirm"
            >
              <Trash2 v-if="destructive" :size="14" aria-hidden="true" />
              {{ confirmLabel }}
            </Button>
          </AlertDialogAction>
        </slot>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>