<script setup lang="ts">
import { computed, useSlots } from 'vue'

type LayoutMode = 'panels' | 'storyflow' | 'grid'
type DesktopFrom = 'lg' | 'xl'

const props = withDefaults(
  defineProps<{
    mode?: LayoutMode
    desktopFrom?: DesktopFrom
    bandClass?: string
    leftClass?: string
    centerClass?: string
    rightClass?: string
    leftPanelClass?: string
    rightPanelClass?: string
    centerAsSection?: boolean
    wrapLeft?: boolean
    wrapRight?: boolean
    wrapCenter?: boolean
    columnsClass?: string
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

const isXl = computed(() => props.desktopFrom === 'xl')

/** Panel shells for `panels` and `storyflow` modes (320px side columns). */
const leftShellClass = computed(() => {
  const visibility = props.leftClass
  const extra = props.leftPanelClass
  if (!props.wrapLeft) return [visibility, extra].filter(Boolean).join(' ')
  if (isXl.value) {
    return [
      'studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden xl:h-full xl:w-[320px] xl:max-w-[320px] xl:flex-none border-white/5 xl:border-e',
      extra,
      visibility,
    ]
      .filter(Boolean)
      .join(' ')
  }
  return [
    'studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden lg:h-full lg:w-[320px] lg:max-w-[320px] lg:flex-none border-white/5 lg:border-e',
    extra,
    visibility,
  ]
    .filter(Boolean)
    .join(' ')
})

const rightShellClass = computed(() => {
  const visibility = props.rightClass
  const extra = props.rightPanelClass
  if (!props.wrapRight) return [visibility, extra].filter(Boolean).join(' ')
  if (isXl.value) {
    return [
      'studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden xl:h-full xl:w-[320px] xl:max-w-[320px] xl:flex-none border-white/5 xl:border-s',
      extra,
      visibility,
    ]
      .filter(Boolean)
      .join(' ')
  }
  return [
    'studio-panel flex min-h-0 w-full shrink-0 flex-col overflow-hidden lg:h-full lg:w-[320px] lg:max-w-[320px] lg:flex-none border-white/5 lg:border-s',
    extra,
    visibility,
  ]
    .filter(Boolean)
    .join(' ')
})

const centerShellClass = computed(() =>
  ['flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden', props.centerClass].filter(Boolean).join(' '),
)

const panelsRowClass = computed(() => {
  const extra = props.columnsClass
  if (props.mode === 'grid') {
    if (isXl.value) {
      return ['grid min-h-0 min-w-0 flex-1 xl:grid-cols-[320px_minmax(0,1fr)_320px]', extra].filter(Boolean).join(' ')
    }
    return ['grid min-h-0 min-w-0 flex-1 lg:grid-cols-[320px_minmax(0,1fr)_320px]', extra].filter(Boolean).join(' ')
  }
  if (isXl.value) {
    return ['flex min-h-0 min-w-0 w-full flex-col overflow-hidden xl:flex-row', extra].filter(Boolean).join(' ')
  }
  return ['flex min-h-0 min-w-0 w-full flex-col overflow-hidden lg:flex-row', extra].filter(Boolean).join(' ')
})

const gridLeftShellClass = computed(() => {
  if (isXl.value) {
    return ['studio-panel min-h-0 overflow-hidden xl:flex', props.leftClass].filter(Boolean).join(' ')
  }
  return ['studio-panel min-h-0 overflow-hidden lg:flex', props.leftClass].filter(Boolean).join(' ')
})

const gridCenterShellClass = computed(() => {
  if (isXl.value) {
    return [
      'flex min-h-0 min-w-0 flex-col overflow-hidden border-white/5 xl:border-e',
      props.centerClass,
    ]
      .filter(Boolean)
      .join(' ')
  }
  return ['flex min-h-0 min-w-0 flex-col overflow-hidden border-white/5 lg:border-e', props.centerClass]
    .filter(Boolean)
    .join(' ')
})

const gridRightShellClass = computed(() => {
  if (isXl.value) {
    return ['studio-panel flex min-h-0 flex-col overflow-hidden xl:flex', props.rightClass].filter(Boolean).join(' ')
  }
  return ['studio-panel flex min-h-0 flex-col overflow-hidden lg:flex', props.rightClass].filter(Boolean).join(' ')
})

const panelsBandRowClass = computed(() => {
  if (props.mode === 'grid') return props.bandClass
  if (isXl.value) return ['xl:flex-row', props.bandClass].filter(Boolean).join(' ')
  return ['lg:flex-row', props.bandClass].filter(Boolean).join(' ')
})
</script>

<template>
  <template v-if="mode === 'panels' || mode === 'grid'">
    <div class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" :class="panelsBandRowClass">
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