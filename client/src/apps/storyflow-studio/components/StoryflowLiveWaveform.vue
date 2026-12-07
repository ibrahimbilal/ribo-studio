<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  levels: number[]
  active?: boolean
}>()

const bars = computed(() => props.levels)
</script>

<template>
  <div
    class="flex h-12 items-end gap-0.5 rounded-md border border-zinc-800 bg-zinc-950/60 px-2 py-1"
    aria-hidden="true"
  >
    <span
      v-for="(level, index) in bars"
      :key="index"
      class="flex-1 rounded-sm bg-sky-500/80 transition-[height] duration-75"
      :class="active ? '' : 'bg-zinc-700/80'"
      :style="{ height: `${Math.max(8, Math.round(level * 100))}%` }"
    />
  </div>
</template>