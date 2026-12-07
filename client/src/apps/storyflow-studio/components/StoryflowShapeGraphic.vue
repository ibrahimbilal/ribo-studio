<script setup lang="ts">
import type { StoryflowShapeElement } from '@shared/storyflowProject'
import { computed } from 'vue'

const props = defineProps<{
  el: StoryflowShapeElement
}>()

const viewBox = computed(() => `0 0 ${props.el.width} ${props.el.height}`)

const trianglePoints = computed(() => {
  const { width: w, height: h } = props.el
  return `${w / 2},0 ${w},${h} 0,${h}`
})

const arrowPath = computed(() => {
  const w = props.el.width
  const h = props.el.height
  const shaft = h * 0.22
  const head = w * 0.38
  const body = w - head
  const cy = h / 2
  const top = cy - shaft
  const bottom = cy + shaft
  const headTop = cy - h * 0.38
  const headBottom = cy + h * 0.38
  return [
    `M 0 ${top}`,
    `L ${body} ${top}`,
    `L ${body} ${headTop}`,
    `L ${w} ${cy}`,
    `L ${body} ${headBottom}`,
    `L ${body} ${bottom}`,
    `L 0 ${bottom}`,
    'Z',
  ].join(' ')
})
</script>

<template>
  <svg class="block h-full w-full" :viewBox="viewBox" preserveAspectRatio="none" aria-hidden="true">
    <rect
      v-if="el.shapeKind === 'rect'"
      x="0"
      y="0"
      :width="el.width"
      :height="el.height"
      :fill="el.fill"
      :stroke="el.stroke"
      :stroke-width="el.strokeWidth"
    />
    <ellipse
      v-else-if="el.shapeKind === 'ellipse'"
      :cx="el.width / 2"
      :cy="el.height / 2"
      :rx="el.width / 2"
      :ry="el.height / 2"
      :fill="el.fill"
      :stroke="el.stroke"
      :stroke-width="el.strokeWidth"
    />
    <polygon
      v-else-if="el.shapeKind === 'triangle'"
      :points="trianglePoints"
      :fill="el.fill"
      :stroke="el.stroke"
      :stroke-width="el.strokeWidth"
      stroke-linejoin="round"
    />
    <path
      v-else-if="el.shapeKind === 'arrow'"
      :d="arrowPath"
      :fill="el.fill"
      :stroke="el.stroke"
      :stroke-width="el.strokeWidth"
      stroke-linejoin="round"
    />
    <line
      v-else-if="el.shapeKind === 'line'"
      x1="0"
      :y1="el.height / 2"
      :x2="el.width"
      :y2="el.height / 2"
      :stroke="el.stroke"
      :stroke-width="Math.max(el.strokeWidth, 1)"
      stroke-linecap="round"
    />
  </svg>
</template>