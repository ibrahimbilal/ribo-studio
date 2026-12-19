<script setup lang="ts">
import type { SidebarProps } from '.'
import { cn } from 'cn'
import { Sheet, SheetContent } from '@/components/shadcn/sheet'
import SheetDescription from '@/components/shadcn/sheet/SheetDescription.vue'
import SheetHeader from '@/components/shadcn/sheet/SheetHeader.vue'
import SheetTitle from '@/components/shadcn/sheet/SheetTitle.vue'
import { computed } from 'vue'
import { SIDEBAR_WIDTH_MOBILE, useSidebar } from './utils'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<{
    side?: SidebarProps['side']
    variant?: SidebarProps['variant']
    collapsible?: SidebarProps['collapsible']
    class?: SidebarProps['class']
  }>(),
  {
    side: 'left',
    variant: 'sidebar',
    collapsible: 'icon',
  },
)

const { isMobile, open, openMobile, setOpenMobile } = useSidebar()

const collapsed = computed(() => !open.value)
const collapseMode = computed(() => props.collapsible ?? 'icon')

const sidebarDataState = computed(() => (collapsed.value ? 'collapsed' : 'expanded'))
const sidebarDataCollapsible = computed(() =>
  collapsed.value ? collapseMode.value : undefined,
)

/** Drive layout from `open` (source of truth) — inline width beats Tailwind class order. */
function railWidthStyle(): { width: string } {
  if (!collapsed.value) {
    return { width: 'var(--sidebar-width)' }
  }
  if (collapseMode.value === 'offcanvas') {
    return { width: '0px' }
  }
  if (props.variant === 'floating' || props.variant === 'inset') {
    return {
      width: 'calc(var(--sidebar-width-icon) + var(--spacing, 0.25rem) * 4)',
    }
  }
  return { width: 'var(--sidebar-width-icon)' }
}

const sidebarGapWidthStyle = computed(railWidthStyle)

const sidebarContainerWidthStyle = computed(() => {
  const base = railWidthStyle()
  if (
    collapsed.value &&
    collapseMode.value === 'icon' &&
    (props.variant === 'floating' || props.variant === 'inset')
  ) {
    return { width: 'calc(var(--sidebar-width-icon) + var(--spacing, 0.25rem) * 4 + 2px)' }
  }
  return base
})
</script>

<template>
  <div
    v-if="props.collapsible === 'none'"
    data-slot="sidebar"
    :class="cn('bg-sidebar text-sidebar-foreground flex w-(--sidebar-width) flex-col', props.class)"
    v-bind="$attrs"
  >
    <slot />
  </div>

  <Sheet v-else-if="isMobile" :open="openMobile" v-bind="$attrs" @update:open="setOpenMobile">
    <SheetContent
      data-sidebar="sidebar"
      data-slot="sidebar"
      data-mobile="true"
      :side="props.side"
      class="bg-sidebar text-sidebar-foreground w-(--sidebar-width) p-0 [&>button]:hidden"
      :style="{
        '--sidebar-width': SIDEBAR_WIDTH_MOBILE,
      }"
    >
      <SheetHeader class="sr-only">
        <SheetTitle>Sidebar</SheetTitle>
        <SheetDescription>Displays the mobile sidebar.</SheetDescription>
      </SheetHeader>
      <div class="flex h-full w-full flex-col">
        <slot />
      </div>
    </SheetContent>
  </Sheet>

  <div
    v-else
    class="group peer text-sidebar-foreground hidden md:block"
    data-slot="sidebar"
    :data-state="sidebarDataState"
    :data-collapsible="sidebarDataCollapsible"
    :data-variant="props.variant"
    :data-side="props.side"
  >
    <!-- This is what handles the sidebar gap on desktop  -->
    <div
      data-slot="sidebar-gap"
      :style="sidebarGapWidthStyle"
      :class="cn(
        'relative bg-transparent transition-[width] duration-200 ease-linear',
        'group-data-[side=right]:rotate-180',
      )"
    />
    <div
      data-slot="sidebar-container"
      :data-side="props.side"
      :style="sidebarContainerWidthStyle"
      :class="cn(
        'fixed inset-y-0 z-10 hidden h-svh transition-[left,right,width] duration-200 ease-linear md:flex',
        props.side === 'left'
          ? 'start-0 group-data-[collapsible=offcanvas]:start-[calc(var(--sidebar-width)*-1)]'
          : 'end-0 group-data-[collapsible=offcanvas]:end-[calc(var(--sidebar-width)*-1)]',
        props.variant === 'floating' || props.variant === 'inset'
          ? 'p-2'
          : 'group-data-[side=left]:border-e group-data-[side=right]:border-s',
        props.class,
      )"
      v-bind="$attrs"
    >
      <div
        data-sidebar="sidebar"
        data-slot="sidebar-inner"
        class="bg-sidebar group-data-[variant=floating]:ring-sidebar-border group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:shadow-sm group-data-[variant=floating]:ring-1 flex size-full flex-col"
      >
        <slot />
      </div>
    </div>
  </div>
</template>
