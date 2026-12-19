<script setup lang="ts">
import { FileOutput } from '@/lib/riboIcons'
import { computed } from 'vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'

const emit = defineEmits<{
  export: []
}>()

const store = useStoryflowStore()
const { t } = useI18n()

const disabled = computed(() => store.totalDurationSec <= 0)
</script>

<template>
  <button
    class="btn btn-primary w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
    type="button"
    :disabled="disabled"
    :title="disabled ? t('storyflow.export.noDuration') : t('storyflow.export.exportMp4')"
    @click="emit('export')"
  >
    <FileOutput :size="16" aria-hidden="true" />
    {{ t('storyflow.export.exportMp4') }}
  </button>
</template>