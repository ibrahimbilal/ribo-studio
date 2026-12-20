<script setup lang="ts">
import { Maximize, Minimize, ImagePlus } from '@/lib/riboIcons'
import { Button } from '@/components/shadcn/button'
import { useI18n } from '@/i18n'
import { ref, useAttrs } from 'vue'
import AppEmptyState from './AppEmptyState.vue'

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()

defineProps<{
  fullscreen: boolean
  immersiveFullscreen: boolean
  showEmpty?: boolean
  emptyTitle?: string
  emptyDescription?: string
}>()

defineEmits<{
  toggleFullscreen: []
}>()

const shell = ref<HTMLElement | null>(null)
defineExpose({ shell })

const { t } = useI18n()

const wellGridClass =
  'preview-well-container absolute inset-0 opacity-40 pointer-events-none bg-size-[32px_32px] bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,transparent_25%,var(--background)_100%)]'

const wellShellClass =
  'preview-well relative aspect-video flex w-full max-w-full min-w-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-700 shadow-2xl shadow-[0_18px_55px_color-mix(in_oklch,var(--background)_75%,transparent),0_0_0_1px_color-mix(in_oklch,var(--foreground)_8%,transparent)] max-lg:max-h-[min(52vh,56vw)] max-lg:shrink-0 max-lg:min-h-[160px] lg:min-h-[180px] lg:min-h-0'
</script>

<template>
  <Teleport to="body" :disabled="!immersiveFullscreen">
    <div
      ref="shell"
      v-bind="attrs"
      :class="[
        wellShellClass,
        immersiveFullscreen
          ? 'fixed inset-0 z-[300] h-[100dvh] w-[100vw] max-h-none max-w-none border-0'
          : fullscreen
            ? 'max-lg:aspect-auto max-lg:max-h-none max-lg:min-h-0 lg:min-h-0 rounded-none border-0'
            : '',
      ]"
      style="touch-action: none"
      tabindex="0"
    >
      <div :class="wellGridClass" />
      <slot />
      <AppEmptyState
        v-if="showEmpty && emptyTitle && emptyDescription"
        fill
        surface="dark"
        class="pointer-events-none absolute inset-0 z-[1] px-4"
        :title="emptyTitle"
        :text="emptyDescription"
      >
        <template #icon>
          <slot name="emptyIcon">
            <ImagePlus :size="16" />
          </slot>
        </template>
      </AppEmptyState>
      <Button
        type="button"
        variant="ghost"
        class="absolute right-3 bottom-3 z-10 h-auto min-h-0 border border-line bg-elevated/80 px-2 py-1 backdrop-blur-sm"
        :aria-label="fullscreen ? t('common.exitFullscreen') : t('common.fullscreen')"
        :title="fullscreen ? t('common.exitFullscreen') : t('common.fullscreen')"
        @pointerdown.stop
        @click.stop="$emit('toggleFullscreen')"
      >
        <Minimize v-if="fullscreen" :size="16" />
        <Maximize v-else :size="16" />
      </Button>
    </div>
  </Teleport>
</template>