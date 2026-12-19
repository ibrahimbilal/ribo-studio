import type { StoryflowShapeKind } from '@shared/storyflowProject'
import type { Component } from 'vue'
import { ArrowRight, Circle, Minus, Square, Triangle } from '@/lib/riboIcons'

export const STORYFLOW_SHAPE_KIND_ICONS: Record<StoryflowShapeKind, Component> = {
  rect: Square,
  ellipse: Circle,
  triangle: Triangle,
  arrow: ArrowRight,
  line: Minus,
}