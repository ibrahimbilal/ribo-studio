<script setup lang="ts">
import { computed, useSlots } from 'vue'

type LayoutMode = 'panels' | 'storyflow' | 'grid'
type DesktopFrom = 'lg' | 'xl'

const props = withDefaults(
  defineProps<{
    /** Structural layout: flex row panels, StoryFlow timeline band, or Shorts xl grid. */
    mode?: LayoutMode
    /** Responsive breakpoint prefix for desktop panel layout. */
    desktopFrom?: DesktopFrom
    /** Extra classes on the outer layout band (not the page root). */
    bandClass?: string
    /** Visibility / responsive classes merged onto the left panel shell. */
    leftClass?: string
    /** Visibility / responsive classes merged onto the center workspace shell. */
    centerClass?: string
    /** Visibility / responsive classes merged onto the right panel shell. */
    rightClass?: string
    /** Extra classes on the left panel element (studio-panel shell). */
    leftPanelClass?: string
    /** Extra classes on the right panel element (studio-panel shell). */
    rightPanelClass?: string
    /** Center region uses `<section>` (Image Upscaler) instead of `<div>`. */
    centerAsSection?: boolean
    /** When false, the left slot is rendered as-is (e.g. ThumbnailControls includes its own aside). */
    wrapLeft?: boolean
    /** When false, the right slot is rendered as-is. */
    wrapRight?: boolean
    /** When false, the default slot is rendered without a center shell wrapper. */
    wrapCenter?: boolean
    /** Grid / flex row wrapper around the three columns (inside mobile tab row). */
    columnsClass?: string
    /** Wrapper between mobile tabs and the xl grid (Ranking uses gap-3; Image Motion does not). */
    gridRowWrapperClass?: string
  }>(),
  {
    mode: 'panels',
    desktopFrom: 'lg',
    bandClass: '',
    leftClass: '',
    centerClass: '',
    rightClass: '',
    leftPanelClass: '',
    rightPanelClass: '',
    centerAsSection: false,
    wrapLeft: true,
    wrapRight: true,
    wrapCenter: true,
    columnsClass: '',
    gridRowWrapperClass: 'flex min-h-0 min-w-0 flex-1 gap-3 overflow-hidden',
  },
)

const slots = useSlots()
const hasTimeline = computed(() => Boolean(slots.timeline))

const panelBorderEnd = computed(() => (props.desktopFrom === 'xl' ? 'xl:border-e' : 'lg:border-e'))
const panelBorderStart = computed(() => (props.desktopFrom === 'xl' ? 'xl:border-s' : 'lg:border-s'))

const leftShellClass = computed(() =>
  [
    props.wrapLeft ? 'studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden' : '',
    props.wrapLeft
      ? `${props.desktopFrom}:h-full ${props.desktopFrom}:w-[320px] ${props.desktopFrom}:max-w-[320px] ${props.desktopFrom}:flex-none border-white/5 ${panelBorderEnd.value}`
      : '',
    props.leftPanelClass,
    props.leftClass,
  ]
    .filter(Boolean)
    .join(' '),
)

const rightShellClass = computed(() =>
  [
    props.wrapRight ? 'studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden' : '',
    props.wrapRight
      ? `${props.desktopFrom}:h-full ${props.desktopFrom}:w-[320px] ${props.desktopFrom}:max-w-[320px] ${props.desktopFrom}:flex-none border-white/5 ${panelBorderStart.value}`
      : '',
    props.rightPanelClass,
    props.rightClass,
  ]
    .filter(Boolean)
    .join(' '),
)

const centerShellClass = computed(() =>
  ['flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden', props.centerClass].filter(Boolean).join(' '),
)

const panelsRowClass = computed(() => {
  if (props.mode === 'grid') {
    return [
      'grid min-h-0 min-w-0 flex-1',
      `${props.desktopFrom}:grid-cols-[320px_minmax(0,1fr)_320px]`,
      props.columnsClass,
    ]
      .filter(Boolean)
      .join(' ')
  }
  return [
    'flex min-h-0 min-w-0 w-full flex-col overflow-hidden',
    `${props.desktopFrom}:flex-row`,
    props.columnsClass,
  ]
    .filter(Boolean)
    .join(' ')
})

const gridLeftShellClass = computed(() =>
  ['studio-panel min-h-0 overflow-hidden', `${props.desktopFrom}:flex`, props.leftClass].filter(Boolean).join(' '),
)

const gridCenterShellClass = computed(() =>
  [
    'flex min-h-0 min-w-0 flex-col overflow-hidden border-white/5',
    panelBorderEnd.value,
    props.centerClass,
  ]
    .filter(Boolean)
    .join(' '),
)

const gridRightShellClass = computed(() =>
  ['studio-panel flex min-h-0 flex-col overflow-hidden', `${props.desktopFrom}:flex`, props.rightClass]
    .filter(Boolean)
    .join(' '),
)
</script>

<template>
  <!-- Standard + grid: mobile tabs live inside the panel row wrapper. -->
  <template v-if="mode === 'panels' || mode === 'grid'">
    <div
      class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      :class="[mode === 'grid' ? '' : `${desktopFrom}:flex-row`, bandClass]"
    >
      <slot name="mobile-tabs" />

      <div v-if="mode === 'grid'" :class="gridRowWrapperClass">
        <div
          class="grid min-h-0 min-w-0 flex-1 overflow-hidden"
          :class="hasTimeline ? 'grid-rows-[1fr_auto]' : 'grid-rows-1'"
        >
          <div :class="panelsRowClass">
            <div :class="gridLeftShellClass">
              <slot name="left" />
            </div>
            <div :class="gridCenterShellClass">
              <slot />
            </div>
            <div :class="gridRightShellClass">
              <slot name="right" />
            </div>
          </div>
          <slot v-if="hasTimeline" name="timeline" />
        </div>
      </div>

      <template v-else>
        <aside v-if="wrapLeft" :class="leftShellClass">
          <slot name="left" />
        </aside>
        <slot v-else name="left" />

        <component :is="centerAsSection ? 'section' : 'div'" v-if="wrapCenter" :class="centerShellClass">
          <slot />
        </component>
        <slot v-else />

        <aside v-if="wrapRight" :class="rightShellClass">
          <slot name="right" />
        </aside>
        <slot v-else name="right" />
      </template>
    </div>

    <slot name="settings" />
  </template>

  <!-- StoryFlow: timeline band under panel row; settings rail beside the grid. -->
  <template v-else>
    <div class="flex min-h-0 min-w-0 flex-1 overflow-hidden lg:min-h-0" :class="bandClass">
      <div
        class="grid min-h-0 min-w-0 flex-1 overflow-hidden"
        :class="hasTimeline ? 'grid-rows-[1fr_auto]' : 'grid-rows-1'"
      >
        <div :class="panelsRowClass">
          <aside v-if="wrapLeft" :class="leftShellClass">
            <slot name="left" />
          </aside>
          <slot v-else name="left" />

          <div class="studio-stage flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" :class="centerClass">
            <slot />
          </div>

          <aside v-if="wrapRight" :class="rightShellClass">
            <slot name="right" />
          </aside>
          <slot v-else name="right" />
        </div>

        <slot v-if="hasTimeline" name="timeline" />
      </div>

      <slot name="settings" />
    </div>
  </template>
</template>