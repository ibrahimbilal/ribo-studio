<script setup lang="ts">
import type { Component } from 'vue'
import StudioFileUpload from './studio/StudioFileUpload.vue'

defineProps<{
  accept: string
  multiple?: boolean
  disabled?: boolean
  compact?: boolean
  prominent?: boolean
  label: string
  dropLabel?: string
  busyLabel?: string
  hint?: string | null
  formats?: string
  ignoreTypes?: string[]
  highlighted?: boolean
  icon?: Component
  iconStrokeWidth?: number
}>()

defineEmits<{
  files: [files: File[]]
}>()
</script>

<template>
  <StudioFileUpload v-bind="$props" @files="$emit('files', $event)" />
</template>