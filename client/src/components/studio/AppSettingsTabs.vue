<script setup lang="ts" generic="T extends string">
import { Button } from '@/components/shadcn/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/shadcn/tooltip'
import type { Component } from 'vue'

export interface SettingsTabItem<Id extends string = string> {
  id: Id
  label: string
  icon: Component
  disabled?: boolean
  /** Tooltip, title, and aria-label override (e.g. unavailable reason). */
  hint?: string
}

const { variant = 'responsive', railFrom = 'lg', embedded = false, embeddedGrow = true, ariaLabel } = defineProps<{
  items: SettingsTabItem<T>[]
  variant?: 'rail' | 'bar' | 'responsive'
  /** Minimum viewport width before the outside rail is shown (mobile uses the bar). */
  railFrom?: 'lg' | 'xl'
  /** Nest rail inside a parent chrome column (no outer border / full-height shell). */
  embedded?: boolean
  /** When embedded, fill remaining column height (inspector lists). Set false for a fixed header rail block. */
  embeddedGrow?: boolean
  ariaLabel?: string
}>()

function itemA11yLabel(item: SettingsTabItem<T>): string {
  return item.hint ?? item.label
}

function selectItem(item: SettingsTabItem<T>): void {
  if (item.disabled) return
  model.value = item.id
}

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
          ? ['flex min-h-0 flex-col', embeddedGrow ? 'flex-1' : 'shrink-0']
          : [railVisibilityClass, 'h-full shrink-0 border-s border-white/5 studio-shell']
      "
      role="tablist"
      :aria-label="ariaLabel"
      aria-orientation="vertical"
    >
      <div class="flex flex-1 flex-col gap-1 overflow-y-clip overflow-x-visible px-2 py-2">
        <Tooltip v-for="item in items" :key="`rail-${item.id}`">
          <TooltipTrigger as-child>
            <Button
              type="button"
              class="relative"
              role="tab"
              size="icon-lg"
              :variant="model === item.id ? 'default' : 'ghost'"
              :aria-selected="model === item.id"
              :aria-disabled="item.disabled || undefined"
              :aria-label="itemA11yLabel(item)"
              :disabled="item.disabled"
              @click="selectItem(item)"
            >
              <component :is="item.icon" class="shrink-0" :size="20" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left" align="center" :side-offset="8">
            {{ itemA11yLabel(item) }}
          </TooltipContent>
        </Tooltip>
      </div>
    </nav>

    <nav
      v-if="showBar"
      class="settings-tabs grid gap-1 border-b border-line px-3 py-3"
      :class="[
        items.length >= 4 ? 'grid-cols-4' : items.length === 2 ? 'grid-cols-2' : 'grid-cols-3',
        variant === 'bar' ? barHideClass : variant === 'responsive' ? barHideClass : '',
      ]"
      role="tablist"
      :aria-label="ariaLabel"
    >
      <Button
        v-for="item in items"
        :key="`bar-${item.id}`"
        :variant="model === item.id ? 'default' : 'ghost'"
        size="sm"
        class="settings-tab"
        role="tab"
        :aria-selected="model === item.id"
        :aria-label="itemA11yLabel(item)"
        :disabled="item.disabled"
        :title="itemA11yLabel(item)"
        @click="selectItem(item)"
      >
        {{ item.label }}
      </Button>
    </nav>
  </div>
</template>