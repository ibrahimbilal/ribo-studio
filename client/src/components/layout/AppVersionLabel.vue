<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '../../i18n'
import { formatAppVersion } from '../../lib/appVersion'

withDefaults(
  defineProps<{
    /** Show product name above the version (mobile drawer). */
    showBrand?: boolean
    compact?: boolean
  }>(),
  { showBrand: false, compact: false },
)

const { t } = useI18n()
const versionLabel = formatAppVersion()
const tooltip = computed(() => t('shell.productNameVersion', { version: versionLabel }))
</script>

<template>
  <div
    class="select-none text-zinc-500"
    :class="[compact ? 'px-1 py-1 text-center' : 'px-3 py-2', showBrand ? 'text-center' : '']"
    :title="tooltip"
  >
    <p v-if="showBrand" class="text-[10px] font-bold tracking-wide text-zinc-400">
      {{ t('shell.productName') }}
    </p>
    <p class="font-mono tabular-nums leading-none" :class="compact ? 'text-[9px]' : 'mt-0.5 text-[11px]'">
      {{ versionLabel }}
    </p>
  </div>
</template>
