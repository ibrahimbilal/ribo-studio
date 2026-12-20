<script setup lang="ts">
import { ArrowRight } from '@/lib/riboIcons'
import type { Component } from 'vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import DashboardToolArt, { type DashboardToolId } from './DashboardToolArt.vue'

const props = defineProps<{
  to: string
  tool: DashboardToolId
  label: string
  description: string
  badge: string
  icon?: Component
  kicker?: string
  chip?: string
  variant: 'feature' | 'compact'
}>()

const compactMarkClass = computed(() => {
  const tones: Record<string, string> = {
    thumbnails:
      'border-[color-mix(in_oklab,oklch(0.77_0.1_242)_10%,transparent)] bg-[color-mix(in_oklab,oklch(0.77_0.1_242)_9%,transparent)] text-[oklch(0.77_0.1_242)]',
    upscale:
      'border-[color-mix(in_oklab,oklch(0.81_0.115_57)_10%,transparent)] bg-[color-mix(in_oklab,oklch(0.81_0.115_57)_9%,transparent)] text-[oklch(0.81_0.115_57)]',
    looper:
      'border-[color-mix(in_oklab,oklch(0.78_0.11_345)_10%,transparent)] bg-[color-mix(in_oklab,oklch(0.78_0.11_345)_9%,transparent)] text-[oklch(0.78_0.11_345)]',
    storyflow:
      'border-[color-mix(in_oklab,oklch(0.85_0.11_90)_10%,transparent)] bg-[color-mix(in_oklab,oklch(0.85_0.11_90)_9%,transparent)] text-[oklch(0.85_0.11_90)]',
  }
  return tones[props.tool] ?? tones.thumbnails
})
</script>

<template>
  <RouterLink
    :to="to"
    class="group relative block overflow-hidden rounded-[10px] border border-line bg-elevated text-start text-ink transition-[translate,border-color,background] duration-200 hover:-translate-y-[3px] hover:border-[color-mix(in_srgb,var(--color-brand)_50%,var(--color-line))] hover:bg-[color-mix(in_srgb,var(--color-brand)_3%,var(--color-elevated))]"
    :class="
      variant === 'feature'
        ? 'flex min-h-[204px] p-[25px] min-[1500px]:min-h-[223px]'
        : 'min-h-[193px] px-[17px] pb-[17px] pt-[19px] min-[1500px]:min-h-[214px]'
    "
  >
    <template v-if="variant === 'feature'">
      <div class="relative z-2 w-[61%]">
        <span v-if="kicker" class="text-[7px] font-medium uppercase tracking-[1.4px] text-brand">{{ kicker }}</span>
        <h3 class="mt-2.5 flex items-center gap-[15px] text-[23px] font-semibold tracking-[-0.6px]">
          {{ label }}
          <ArrowRight
            :size="21"
            class="text-subtle transition-[transform,color] duration-200 group-hover:text-brand rtl:rotate-180 rtl:group-hover:rotate-180"
          />
        </h3>
        <p
          class="mt-2.5 line-clamp-2 max-w-[225px] text-[10px] leading-[1.8] text-subtle min-[1500px]:text-xs"
        >
          {{ description }}
        </p>
        <span class="mt-[19px] inline-flex rounded border border-line px-[7px] py-1 text-[8px] text-subtle">
          {{ badge }}
        </span>
      </div>
      <DashboardToolArt :tool="tool" :chip="chip" />
    </template>

    <template v-else>
      <div class="flex items-center justify-between">
        <span class="grid size-[37px] place-items-center rounded-[9px] border" :class="compactMarkClass">
          <component :is="icon" :size="21" :stroke-width="2" />
        </span>
        <ArrowRight
          :size="17"
          class="text-subtle opacity-70 transition-[transform,color,opacity] duration-200 group-hover:text-brand group-hover:opacity-100 rtl:rotate-180 rtl:group-hover:rotate-180"
        />
      </div>
      <h3 class="mt-[17px] text-sm font-semibold tracking-[-0.2px]">{{ label }}</h3>
      <p
        class="mt-2 line-clamp-2 min-h-[33px] text-[9px] leading-[1.8] text-subtle min-[1500px]:text-[11px]"
      >
        {{ description }}
      </p>
      <span class="mt-4 block text-[7px] uppercase tracking-[0.3px] text-[color-mix(in_srgb,var(--color-muted)_80%,transparent)]">
        {{ badge }}
      </span>
    </template>
  </RouterLink>
</template>