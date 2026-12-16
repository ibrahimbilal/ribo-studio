<script setup lang="ts">
defineProps<{
  title: string
  text?: string
}>()
</script>

<template>
  <div class="empty-state">
    <p class="text-sm font-semibold text-ink">{{ title }}</p>
    <p v-if="text" class="mt-1 text-sm leading-relaxed text-muted">{{ text }}</p>
    <slot />
  </div>
</template>
