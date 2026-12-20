<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { ListVideo } from '@/lib/riboIcons'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { useI18n } from '../../../i18n'
import { formatClock } from '../../../lib/format'
import { useImageMotionStore } from '../stores/imageMotion'

const store = useImageMotionStore()
const { t } = useI18n()
</script>

<template>
  <div class="studio-panel hidden xl:flex min-h-0 shrink-0 flex-col gap-2 p-3 border-t border-white/5">
    <div class="flex items-center justify-between text-xs text-zinc-500">
      <span class="section-label">{{ t('imageMotion.timeline.title') }}</span>
      <span class="tabular-nums text-zinc-300">{{ formatClock(store.duration) }}</span>
    </div>
    <div class="flex gap-2 overflow-x-auto">
      <Button
        v-for="(segment, index) in store.segments"
        :key="segment.id"
        variant="ghost"
        type="button"
        class="flex h-auto min-h-0 flex-col shrink-0 rounded-lg border bg-inset p-1 text-start"
        :class="store.selectedSegmentId === segment.id ? 'border-brand' : 'border-line'"
        @click="store.selectSegment(segment.id)"
      >
        <div class="relative h-12 w-8 overflow-hidden rounded bg-zinc-900">
          <img v-if="store.objectUrlFor(segment.id)" :src="store.objectUrlFor(segment.id)!" alt="" class="h-full w-full object-cover" />
        </div>
        <p class="mt-1 flex items-center gap-1 text-[10px] text-zinc-400">
          <span class="font-semibold text-brand">{{ index + 1 }}</span>
          <span class="tabular-nums">{{ formatClock(segment.motion.duration) }}</span>
        </p>
        <p v-if="segment.transitionAfter.type === 'fade'" class="text-[10px] font-semibold text-brand">{{ t('imageMotion.timeline.fade') }}</p>
      </Button>
      <AppEmptyState
        v-if="store.segments.length === 0"
        class="w-full py-2 m-auto"
        :title="t('imageMotion.timeline.emptyTitle')"
        :text="t('imageMotion.timeline.emptyDescription')"
      >
        <template #icon><ListVideo :size="16" /></template>
      </AppEmptyState>
    </div>
    <p v-if="store.musicName" class="truncate text-xs text-zinc-500">{{ t('imageMotion.timeline.audioPrefix', { name: store.musicName }) }}</p>
  </div>
</template>
