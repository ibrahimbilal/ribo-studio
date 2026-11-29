<script setup lang="ts">
import { computed } from 'vue'
import { useScreensaverStore } from '../stores/screensaver'
import ScreensaverPreviewSoundEffectBar from './ScreensaverPreviewSoundEffectBar.vue'

const store = useScreensaverStore()

/** One preview bar per project layer while sound effects are on — never omit the block from the preview stage. */
const previewItemIds = computed(() => {
  if (!store.soundEffectsEnabled) return []
  return store.soundEffectItems.map((item) => item.id)
})
</script>

<template>
  <div v-if="store.soundEffectsEnabled" class="mt-2 flex shrink-0 flex-col gap-2">
    <ScreensaverPreviewSoundEffectBar
      v-for="itemId in previewItemIds"
      :key="itemId"
      :item-id="itemId"
    />
  </div>
</template>