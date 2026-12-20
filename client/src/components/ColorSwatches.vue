<script setup lang="ts">
import { useProjectStore } from '../stores/project'
import { Button } from '@/components/shadcn/button'

defineProps<{ modelValue?: string | null }>()
const emit = defineEmits<{ pick: [color: string] }>()
const store = useProjectStore()
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <Button
      v-for="color in store.activeColors"
      :key="color"
      variant="ghost"
      size="icon"
      class="h-7 w-7 min-h-0 min-w-0 rounded-full border p-0 hover:bg-transparent"
      :class="modelValue?.toLowerCase() === color.toLowerCase() ? 'border-white ring-2 ring-white/70' : 'border-white/20'"
      :style="{ background: color }"
      type="button"
      :aria-label="`Use color ${color}`"
      @click="emit('pick', color)"
    />
  </div>
</template>
