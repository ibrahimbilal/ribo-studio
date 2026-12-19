<script setup lang="ts" generic="T extends string">
import { Button } from '@/components/shadcn/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/shadcn/tooltip'
import type { Component } from 'vue'

export interface SettingsTabItem<Id extends string = string> {
  id: Id
  label: string
  icon: Component
}

const { variant = 'responsive', railFrom = 'lg', embedded = false } = defineProps<{
  items: SettingsTabItem<T>[]
  variant?: 'rail' | 'bar' | 'responsive'
  /** Minimum viewport width before the outside rail is shown (mobile uses the bar). */
  railFrom?: 'lg' | 'xl'
  /** Nest rail inside a parent chrome column (no outer border / full-height shell). */
  embedded?: boolean
}>()

const railVisibilityClass = railFrom === 'xl' ? 'hidden xl:flex' : 'hidden lg:flex'
const barHideClass = railFrom === 'xl' ? 'xl:hidden' : 'lg:hidden'

const model = defineModel<T>({ required: true })

defineOptions({ inheritAttrs: false })

const showRail = variant === 'rail' || variant === 'responsive'
const showBar = variant === 'bar' || variant === 'responsive'
</script>

<template>
  <div class="contents" v-bind="$attrs">
  <nav
    v-if="showRail"
    class="settings-tabs-rail relative z-30 flex-col overflow-visible"
    :class="
      embedded
        ? 'flex min-h-0 flex-1'
        : [railVisibilityClass, 'h-full shrink-0 border-s border-white/5 studio-shell']
    "
    role="tablist"
    aria-orientation="vertical"
  >
    <div class="flex flex-1 flex-col gap-1 overflow-y-clip overflow-x-visible px-2 py-2">
      <Tooltip v-for="item in items" :key="`rail-${item.id}`">
        <TooltipTrigger as-child>
          <Button
            type="button"
            :variant="model === item.id ? 'default' : 'ghost'"
            class="relative p-2"
            :class="
              model === item.id
                ? 'settings-tab--active bg-brand text-white hover:bg-brand/90'
                : 'text-zinc-500 !bg-transparent hover:!bg-transparent active:!bg-transparent hover:text-zinc-100'
            "
            role="tab"
            :aria-selected="model === item.id"
            :aria-label="item.label"
            @click="model = item.id"
          >
            <component :is="item.icon" class="shrink-0" :size="20" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="left" align="center" :side-offset="8">
          {{ item.label }}
        </TooltipContent>
      </Tooltip>
    </div>
  </nav>

  <nav
    v-if="showBar"
    class="settings-tabs grid gap-1 border-b border-line px-3 py-3"
    :class="[items.length >= 4 ? 'grid-cols-4' : 'grid-cols-3', variant === 'bar' ? barHideClass : variant === 'responsive' ? barHideClass : '']"
    role="tablist"
  >
    <button
      v-for="item in items"
      :key="`bar-${item.id}`"
      class="settings-tab btn cursor-pointer px-2 text-xs"
      :class="model === item.id ? 'btn-primary settings-tab--active' : 'btn-ghost'"
      type="button"
      role="tab"
      :aria-selected="model === item.id"
      @click="model = item.id"
    >
      {{ item.label }}
    </button>
  </nav>
  </div>
</template>