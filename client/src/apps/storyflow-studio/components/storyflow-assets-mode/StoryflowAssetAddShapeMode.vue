<script setup lang="ts">
import { STORYFLOW_SHAPE_KINDS, type StoryflowShapeKind } from '@shared/storyflowProject'
import { Button } from '@/components/shadcn/button'
import { useI18n } from '../../../../i18n'
import { STORYFLOW_SHAPE_KIND_ICONS } from '../../lib/storyflowShapeKindIcons'
import { useStoryflowStore } from '../../stores/storyflow'

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

function onPickShape(shapeKind: StoryflowShapeKind): void {
  store.addShape(shapeKind)
  emit('close')
}
</script>

<template>
  <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.assets.pickShapeHint') }}</p>
  <div class="grid grid-cols-3 gap-2">
    <Button
      v-for="kind in STORYFLOW_SHAPE_KINDS"
      :key="kind"
      variant="ghost"
      class="h-auto min-h-0 flex flex-col items-center gap-1.5 py-3 text-center"
      type="button"
      @click="onPickShape(kind)"
    >
      <component :is="STORYFLOW_SHAPE_KIND_ICONS[kind]" class="size-6 shrink-0" aria-hidden="true" />
      <span class="font-medium leading-tight">{{ t(`storyflow.assets.shape.${kind}`) }}</span>
    </Button>
  </div>
</template>