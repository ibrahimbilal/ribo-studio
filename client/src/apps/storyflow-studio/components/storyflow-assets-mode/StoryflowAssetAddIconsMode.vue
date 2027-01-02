<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@/components/shadcn/button'
import { Input } from '@/components/shadcn/input'
import { useI18n } from '../../../../i18n'
import {
  STORYFLOW_ICON_CATEGORY_IDS,
  STORYFLOW_BUILTIN_ICONS,
  type StoryflowIconCategoryId,
} from '../../lib/storyflowBuiltinIcons'
import { useStoryflowStore } from '../../stores/storyflow'
import StoryflowBuiltinIconThumb from '../StoryflowBuiltinIconThumb.vue'

const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

const iconSearch = ref('')
const iconCategory = ref<StoryflowIconCategoryId | 'all'>('tech')

const filteredIcons = computed(() => {
  const q = iconSearch.value.trim().toLowerCase()
  const categoryScope = q ? 'all' : iconCategory.value
  return STORYFLOW_BUILTIN_ICONS.filter((item) => {
    if (categoryScope !== 'all' && item.category !== categoryScope) return false
    if (!q) return true
    return item.id.includes(q) || t(item.labelKey).toLowerCase().includes(q)
  })
})

function onPickIcon(iconId: string): void {
  store.addIcon(iconId)
  emit('close')
}
</script>

<template>
  <Input v-model="iconSearch" class="mb-3" :placeholder="t('storyflow.icons.search')" />
  <div class="mb-3 flex flex-wrap gap-1 border-b border-line pb-2">
    <Button
      type="button"
      size="sm"
      :variant="iconCategory === 'all' ? 'default' : 'ghost'"
      @click="iconCategory = 'all'"
    >
      {{ t('storyflow.icons.categoryAll') }}
    </Button>
    <Button
      v-for="cat in STORYFLOW_ICON_CATEGORY_IDS"
      :key="cat"
      type="button"
      size="sm"
      :variant="iconCategory === cat ? 'default' : 'ghost'"
      @click="iconCategory = cat"
    >
      {{ t(`storyflow.icons.category.${cat}`) }}
    </Button>
  </div>
  <div class="max-h-72 overflow-y-auto" role="list">
    <div class="grid grid-cols-4 gap-2">
      <Button
        v-for="icon in filteredIcons"
        :key="icon.id"
        type="button"
        variant="ghost"
        size="lg"
        class="h-auto min-h-0 flex flex-col items-center gap-1 py-2 text-center text-xs"
        @click="onPickIcon(icon.id)"
      >
        <StoryflowBuiltinIconThumb :icon-id="icon.id" />
        <span class="truncate leading-tight">{{ t(icon.labelKey) }}</span>
      </Button>
    </div>
    <p v-if="!filteredIcons.length" class="py-6 text-center text-sm text-zinc-500">{{ t('storyflow.icons.empty') }}</p>
  </div>
</template>