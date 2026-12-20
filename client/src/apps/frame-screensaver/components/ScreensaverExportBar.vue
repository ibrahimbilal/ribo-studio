<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { computed } from 'vue'
import AppExportAction from '../../../components/studio/AppExportAction.vue'
import { useScreensaverStore } from '../stores/screensaver'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'

const store = useScreensaverStore()
const { t } = useI18n()

const label = computed(() =>
  store.activeExportCount > 0 ? t(S('exportBar.queue')) : t(S('exportBar.exportMp4')),
)
</script>

<template>
  <AppExportAction
    :label="label"
    :disabled="Boolean(store.exportBlocker)"
    :blocker="store.exportBlocker"
    @export="void store.startExport()"
  >
    <p v-if="store.exportState.error" class="mt-2 text-xs text-red-300">{{ store.exportState.error }}</p>
    <Button
      v-if="store.exportState.error && store.encoder !== 'cpu' && store.encoder !== 'auto'"
      variant="ghost"
      class="mt-2"
      type="button"
      @click="store.exportWithCpu()"
    >
      {{ t(S('exportBar.cpuFallback')) }}
    </Button>
  </AppExportAction>
</template>