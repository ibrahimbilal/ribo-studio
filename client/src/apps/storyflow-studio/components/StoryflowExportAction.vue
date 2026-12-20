<script setup lang="ts">
import { FileOutput } from '@/lib/riboIcons'
import { computed } from 'vue'
import { useI18n } from '../../../i18n'
import { Button } from '@/components/shadcn/button'
import { useStoryflowStore } from '../stores/storyflow'

const emit = defineEmits<{
  export: []
}>()

const store = useStoryflowStore()
const { t } = useI18n()

const disabled = computed(() => store.totalDurationSec <= 0)
</script>

<template>
  <Button
    class="w-full"
    type="button"
    :disabled="disabled"
    :title="disabled ? t('storyflow.export.noDuration') : t('storyflow.export.exportMp4')"
    @click="emit('export')"
  >
    <FileOutput :size="16" aria-hidden="true" />
    {{ t('storyflow.export.exportMp4') }}
  </Button>
</template>