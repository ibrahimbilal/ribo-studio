<script setup lang="ts">
import { computed } from 'vue'
import AppAlertDialog from './AppAlertDialog.vue'
import { finishStudioAlert, studioAlertState } from '@/lib/studioAlert'

const open = computed(() => studioAlertState.open)
const req = computed(() => studioAlertState.request)

function onCancel(): void {
  finishStudioAlert(false)
}

function onConfirm(): void {
  finishStudioAlert(true)
}
</script>

<template>
  <AppAlertDialog
    v-if="req"
    :open="open"
    :title="req.title"
    :description="req.description"
    :confirm-label="req.confirmLabel"
    :cancel-label="req.cancelLabel"
    :destructive="req.destructive"
    @cancel="onCancel"
    @confirm="onConfirm"
  >
    <p v-if="req.message && !req.description">{{ req.message }}</p>
  </AppAlertDialog>
</template>