<script setup lang="ts" generic="T extends string">
import type { Component } from 'vue'
import { Button } from '@/components/shadcn/button'

export interface MobileTabItem<Id extends string = string> {
  id: Id
  label: string
  icon: Component
}

withDefaults(
  defineProps<{
    items: MobileTabItem<T>[]
    hideFrom?: 'lg' | 'xl'
  }>(),
  { hideFrom: 'lg' },
)

const model = defineModel<T>({ required: true })
</script>

<template>
  <div
    class="flex shrink-0 gap-2 border-b border-line p-2"
    :class="hideFrom === 'xl' ? 'xl:hidden' : 'lg:hidden'"
    role="tablist"
  >
    <Button
      v-for="item in items"
      :key="item.id"
      class="settings-tab flex-1"
      :class="model === item.id ? 'settings-tab--active' : undefined"
      :variant="model === item.id ? 'default' : 'ghost'"
      type="button"
      role="tab"
      :aria-selected="model === item.id"
      @click="model = item.id"
    >
      <component :is="item.icon" :size="16" />
      {{ item.label }}
    </Button>
  </div>
</template>
