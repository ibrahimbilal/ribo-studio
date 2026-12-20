<script lang="ts" setup>
import type { ToasterProps } from 'vue-sonner'

import { CheckmarkCircle01Icon as CheckmarkCircle01IconData, InformationCircleIcon as InformationCircleIconData, Loading03Icon as Loading03IconData, CancelCircleIcon as CancelCircleIconData, Alert02Icon as Alert02IconData, Cancel01Icon as Cancel01IconData } from '@hugeicons/core-free-icons'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { Toaster as Sonner } from 'vue-sonner'
import { createHugeicon } from '@/lib/hugeiconsShim'

const CheckmarkCircle01Icon = createHugeicon(CheckmarkCircle01IconData)
const InformationCircleIcon = createHugeicon(InformationCircleIconData)
const Loading03Icon = createHugeicon(Loading03IconData)
const CancelCircleIcon = createHugeicon(CancelCircleIconData)
const Alert02Icon = createHugeicon(Alert02IconData)
const Cancel01Icon = createHugeicon(Cancel01IconData)

const props = defineProps</* @vue-ignore */ ToasterProps>()
const delegatedProps = reactiveOmit(props, 'class', 'toastOptions')
</script>

<template>
  <Sonner
    :class="cn('toaster group', props.class)"
    :style="{
      '--normal-bg': 'var(--popover)',
      '--normal-text': 'var(--popover-foreground)',
      '--normal-border': 'var(--border)',
      '--border-radius': 'var(--radius)',
    }"
    :toast-options="props.toastOptions ?? {
      classes: {
        toast: 'rounded-md',
      },
    }"
    v-bind="delegatedProps"
  >
    <template #success-icon>
      <CheckmarkCircle01Icon class="size-4" />
    </template>
    <template #info-icon>
      <InformationCircleIcon class="size-4" />
    </template>
    <template #warning-icon>
      <Alert02Icon class="size-4" />
    </template>
    <template #error-icon>
      <CancelCircleIcon class="size-4" />
    </template>
    <template #loading-icon>
      <div>
        <Loading03Icon class="size-4 animate-spin" />
      </div>
    </template>
    <template #close-icon>
      <Cancel01Icon class="size-4" />
    </template>
  </Sonner>
</template>