<script setup lang="ts">
import { CircleCheck, CircleX, LoaderCircle, Pause, Play, TriangleAlert, Zap } from '@/lib/riboIcons'
import { computed } from 'vue'
import type { AudioTrackCardStatus } from '../../lib/audioTrackCardStatus'
import AudioFormatBadge from './AudioFormatBadge.vue'
import { Button } from '@/components/shadcn/button'

const props = withDefaults(
  defineProps<{
    title: string
    /** Extra detail on hover over the filename (file size, upload date, etc.). */
    titleTooltip?: string | null
    metaLine?: string | null
    /** Visible compatibility / status line (e.g. Stream copy ready). */
    statusLabel?: string | null
    /** Icon hover title — human-readable (e.g. Stream copy ready). */
    statusTooltip?: string | null
    statusAriaLabel?: string | null
    status?: AudioTrackCardStatus
    formatFileName?: string | null
    formatLabel?: string | null
    errorMessage?: string | null
    showFormatBadge?: boolean
    showStatusRow?: boolean
    selected?: boolean
    playing?: boolean
    /** 0–100 playback progress stripe along the bottom edge. */
    playbackProgress?: number | null
    playDisabled?: boolean
    showPlay?: boolean
    playLabel?: string | null
    pauseLabel?: string | null
  }>(),
  {
    titleTooltip: null,
    metaLine: null,
    statusLabel: null,
    statusTooltip: null,
    statusAriaLabel: null,
    status: 'idle',
    formatFileName: null,
    formatLabel: null,
    errorMessage: null,
    showFormatBadge: true,
    showStatusRow: true,
    selected: false,
    playing: false,
    playbackProgress: null,
    playDisabled: false,
    showPlay: false,
    playLabel: null,
    pauseLabel: null,
  },
)

const emit = defineEmits<{
  'toggle-play': []
}>()

defineOptions({
  inheritAttrs: false,
})

const showBadge = computed(
  () => props.showFormatBadge && Boolean(props.formatFileName || props.formatLabel),
)

const showStatus = computed(
  () => props.showStatusRow && Boolean(props.statusLabel || props.status !== 'idle'),
)

const progressWidth = computed(() => {
  if (props.playbackProgress == null) return null
  return `${Math.min(100, Math.max(0, props.playbackProgress))}%`
})

const cardClass = computed(() => ({
  'border-brand ring-1 ring-brand/40': props.playing,
  'border-zinc-300': props.selected && !props.playing,
  'border-line': !props.selected && !props.playing,
}))
</script>

<template>
  <article
    class="relative overflow-hidden rounded-lg border bg-inset"
    :class="cardClass"
    v-bind="$attrs"
  >
    <div class="flex items-stretch gap-2 p-2">
      <slot name="leading" />

      <Button
        v-if="showPlay"
        variant="ghost"
        size="icon"
        type="button"
        class="audio-track-card__play shrink-0"
        :class="{ 'audio-track-card__play--active': playing }"
        :disabled="playDisabled"
        :aria-label="playing ? pauseLabel ?? 'Pause' : playLabel ?? 'Play'"
        :title="playing ? pauseLabel ?? undefined : playLabel ?? undefined"
        @click.stop="emit('toggle-play')"
      >
        <Pause v-if="playing" :size="18" class="shrink-0" aria-hidden="true" />
        <Play v-else :size="18" class="shrink-0" aria-hidden="true" />
      </Button>
      <slot v-else name="play" />

      <div class="min-w-0 flex-1">
        <div class="flex items-start gap-1.5">
          <p class="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-100" :title="titleTooltip ?? title">{{ title }}</p>
          <AudioFormatBadge
            v-if="showBadge"
            class="shrink-0 self-start"
            :file-name="formatFileName"
            :label="formatLabel"
          />
        </div>
        <p v-if="metaLine || $slots.meta" class="mt-0.5 text-xs text-zinc-500">
          <slot name="meta">{{ metaLine }}</slot>
        </p>
        <div
          v-if="showStatus || $slots.trailing"
          class="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs"
        >
          <template v-if="showStatus">
            <span class="inline-flex shrink-0 items-center" :title="statusTooltip ?? undefined">
              <LoaderCircle
                v-if="status === 'loading'"
                :size="14"
                class="animate-spin text-zinc-400"
                :aria-label="statusAriaLabel ?? statusLabel ?? undefined"
              />
              <CircleCheck
                v-else-if="status === 'ready'"
                :size="14"
                class="text-emerald-400"
                :aria-label="statusAriaLabel ?? statusLabel ?? undefined"
              />
              <CircleX
                v-else-if="status === 'error'"
                :size="14"
                class="text-red-300"
                :aria-label="statusAriaLabel ?? statusLabel ?? undefined"
              />
              <TriangleAlert
                v-else-if="status === 'warning'"
                :size="14"
                class="text-amber-300"
                :aria-label="statusAriaLabel ?? statusLabel ?? undefined"
              />
              <Zap
                v-else-if="status === 'compatibility'"
                :size="14"
                class="text-amber-300"
                :aria-label="statusAriaLabel ?? statusLabel ?? undefined"
              />
              <TriangleAlert
                v-else
                :size="14"
                class="text-amber-300"
                :aria-label="statusAriaLabel ?? statusLabel ?? undefined"
              />
            </span>
            <span
              v-if="statusLabel"
              class="min-w-0 truncate"
              :class="status === 'ready' ? 'text-emerald-400/90' : status === 'warning' || status === 'compatibility' ? 'text-amber-300/90' : 'text-zinc-400'"
            >
              {{ statusLabel }}
            </span>
            <slot name="status-extra" />
          </template>
          <div v-if="$slots.trailing" class="ms-auto flex shrink-0 items-center">
            <slot name="trailing" />
          </div>
        </div>
        <slot name="below-meta" />
        <p v-if="errorMessage" class="mt-0.5 text-xs text-amber-200">{{ errorMessage }}</p>
        <div v-if="$slots.body" class="mt-3 space-y-3 border-t border-line/80 pt-3">
          <slot name="body" />
        </div>
      </div>
    </div>

    <div
      v-if="progressWidth"
      class="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-zinc-800"
      aria-hidden="true"
    >
      <div class="h-full bg-brand transition-[width] duration-150 ease-out" :style="{ width: progressWidth }" />
    </div>
  </article>
</template>

<style scoped>
.audio-track-card__play {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: var(--radius-control);
  border: 1px solid var(--color-line);
  background: var(--color-ghost);
  color: var(--color-ink);
  cursor: pointer;
  transition:
    background var(--duration-fast) ease,
    border-color var(--duration-fast) ease,
    color var(--duration-fast) ease;
}

.audio-track-card__play:hover:not(:disabled) {
  background: var(--color-ghost-hover);
}

.audio-track-card__play:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.audio-track-card__play--active {
  border-color: transparent;
  background: var(--color-brand);
  color: var(--color-brand-on);
}

.audio-track-card__play--active:hover:not(:disabled) {
  background: var(--color-brand-hover);
}
</style>