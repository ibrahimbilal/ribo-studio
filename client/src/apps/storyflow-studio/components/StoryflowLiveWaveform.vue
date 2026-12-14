<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  levels: number[]
  active?: boolean
  paused?: boolean
  idle?: boolean
  variant?: 'default' | 'record'
}>()

const bars = computed(() => props.levels)
const isRecord = computed(() => props.variant === 'record')
const showBars = computed(() => !props.idle && (props.active || props.paused))
</script>

<template>
  <div
    class="sf-live-wave flex h-[4.5rem] items-center justify-center overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-950/70 px-3"
    :class="
      active && isRecord
        ? 'border-rose-500/30 shadow-[inset_0_0_20px_rgba(244,63,94,0.06)]'
        : ''
    "
    aria-hidden="true"
  >
    <div
      v-if="idle"
      class="h-px w-full border-t border-dashed border-zinc-600/80"
    />
    <div v-else-if="showBars" class="flex h-full w-full items-center gap-px py-2">
      <span
        v-for="(level, index) in bars"
        :key="index"
        class="min-w-[2px] flex-1 rounded-sm transition-[height] duration-75"
        :class="
          active && isRecord
            ? 'bg-gradient-to-t from-rose-600 to-rose-400/80'
            : 'bg-zinc-500/70'
        "
        :style="{ height: `${Math.max(12, Math.round(level * 100))}%` }"
      />
    </div>
  </div>
</template>