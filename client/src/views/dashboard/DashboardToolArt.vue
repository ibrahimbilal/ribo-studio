<script setup lang="ts">
import { Sparkles } from '@/lib/riboIcons'
import { computed } from 'vue'

export type DashboardToolId = 'shorts' | 'screensaver' | 'thumbnails' | 'upscale' | 'looper' | 'storyflow'

const props = defineProps<{
  tool: DashboardToolId
  chip?: string
}>()

const toolVar = computed(() =>
  props.tool === 'screensaver' ? '[--tool:var(--color-brand-hover)]' : '[--tool:var(--color-brand)]',
)
</script>

<template>
  <div
    v-if="tool === 'shorts'"
    :class="toolVar"
    class="absolute inset-y-0 end-0 w-[40%] bg-[radial-gradient(ellipse_at_80%_80%,color-mix(in_srgb,var(--tool)_15%,transparent),transparent_70%)] rtl:bg-[radial-gradient(ellipse_at_20%_80%,color-mix(in_srgb,var(--tool)_15%,transparent),transparent_70%)]"
    aria-hidden="true"
  >
    <div
      class="absolute top-[35px] end-[30px] h-28 w-[66px] rotate-[13deg] rounded-[9px] border border-[color-mix(in_srgb,var(--tool)_70%,white)] bg-[color-mix(in_srgb,var(--tool)_72%,#10141c)]"
    />
    <div
      class="absolute top-[43px] end-[43px] h-28 w-[66px] -rotate-[9deg] overflow-hidden rounded-[9px] border border-[color-mix(in_srgb,var(--tool)_70%,white)] bg-elevated shadow-[0_8px_20px_color-mix(in_srgb,var(--color-ink)_18%,transparent)]"
    >
      <span
        class="absolute -top-[22px] -left-[25px] size-[95px] bg-[radial-gradient(ellipse,var(--tool),color-mix(in_srgb,var(--tool)_40%,transparent)_60%,transparent)] opacity-60"
      />
      <span
        class="absolute top-9 left-[25px] border-y-8 border-y-transparent border-s-[12px] border-s-(--tool)"
      />
      <span class="absolute inset-x-3 bottom-[21px] h-[3px] rounded-[3px] bg-(--tool)" />
      <span class="absolute start-3 end-[27px] bottom-[13px] h-[3px] rounded-[3px] bg-(--tool) opacity-70" />
    </div>
    <span
      v-if="chip"
      class="absolute bottom-[25px] end-[17px] flex -rotate-[6deg] items-center gap-[5px] whitespace-nowrap rounded-[5px] border border-[color-mix(in_srgb,var(--tool)_55%,transparent)] bg-[color-mix(in_srgb,var(--color-elevated)_88%,var(--tool))] px-[7px] py-[5px] text-[6px] text-(--tool)"
    >
      <Sparkles :size="11" />
      {{ chip }}
    </span>
  </div>

  <div
    v-else-if="tool === 'screensaver'"
    :class="toolVar"
    class="absolute inset-y-0 end-0 w-[40%] bg-[radial-gradient(ellipse_at_80%_80%,color-mix(in_srgb,var(--tool)_15%,transparent),transparent_70%)] rtl:bg-[radial-gradient(ellipse_at_20%_80%,color-mix(in_srgb,var(--tool)_15%,transparent),transparent_70%)]"
    aria-hidden="true"
  >
    <div
      class="absolute top-[54px] end-3.5 h-[84px] w-[120px] -rotate-[8deg] overflow-hidden rounded-[7px] border-[5px] border-(--tool) bg-[linear-gradient(150deg,color-mix(in_srgb,var(--tool)_78%,white),var(--tool))] shadow-[0_8px_20px_color-mix(in_srgb,var(--color-ink)_18%,transparent)]"
    >
      <span
        class="absolute top-[9px] end-4 size-[23px] rounded-full bg-[color-mix(in_srgb,white_70%,var(--tool))]"
      />
      <span
        class="absolute -bottom-14 -start-[21px] h-[90px] w-[100px] rotate-[40deg] rounded-lg bg-[color-mix(in_srgb,var(--tool)_55%,#102033)]"
      />
      <span
        class="absolute -bottom-[50px] start-[41px] h-[90px] w-[100px] rotate-[40deg] rounded-lg bg-[color-mix(in_srgb,var(--tool)_35%,#102033)]"
      />
    </div>
    <span class="absolute top-36 end-[54px] h-1 w-[35px] -rotate-[8deg] rounded-sm bg-(--tool)" />
    <span
      v-if="chip"
      class="absolute bottom-[25px] end-[17px] flex -rotate-[6deg] items-center gap-[5px] whitespace-nowrap rounded-[5px] border border-[color-mix(in_srgb,var(--tool)_55%,transparent)] bg-[color-mix(in_srgb,var(--color-elevated)_88%,var(--tool))] px-[7px] py-[5px] text-[6px] text-(--tool)"
    >
      <Sparkles :size="11" />
      {{ chip }}
    </span>
  </div>
</template>