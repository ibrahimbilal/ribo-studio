<script setup lang="ts">
import { AudioLines, Image } from '@/lib/riboIcons'
import { useI18n } from '../../i18n'

const { t } = useI18n()
</script>

<template>
  <div
    class="absolute end-[50px] top-0 h-full w-[410px] text-(--art-dark) max-[800px]:relative max-[800px]:end-auto max-[800px]:h-[200px] max-[800px]:w-full max-[800px]:origin-top max-[800px]:scale-[0.85]"
    aria-hidden="true"
  >
    <div
      class="absolute top-[-32px] left-[43px] size-[340px] rounded-full border border-[color-mix(in_srgb,var(--art-dark)_12%,transparent)]"
    />
    <div
      class="absolute top-[3px] left-[78px] size-[270px] rounded-full border border-[color-mix(in_srgb,var(--art-dark)_12%,transparent)]"
    />
    <div class="absolute end-[72px] top-[29px] text-[40px] leading-none text-[color-mix(in_srgb,var(--art-dark)_55%,transparent)]">
      ✦
    </div>
    <div class="absolute bottom-11 start-[82px] text-[21px] leading-none text-[color-mix(in_srgb,var(--art-dark)_55%,transparent)]">
      ✦
    </div>
    <div
      class="absolute top-[57px] left-[147px] h-[150px] w-[126px] -rotate-[12deg] rounded-[22px] bg-[linear-gradient(140deg,var(--art-dark),color-mix(in_srgb,var(--art-dark)_82%,var(--color-brand)))] shadow-[13px_18px_0_color-mix(in_srgb,var(--art-dark)_12%,transparent),inset_0_0_0_1px_color-mix(in_srgb,var(--art-light)_30%,transparent)]"
    >
      <span
        class="absolute inset-x-[17px] top-[15px] h-[7px] rounded-sm bg-[repeating-linear-gradient(90deg,var(--banner)_0_9px,transparent_9px_20px)]"
      />
      <span
        class="absolute top-[51px] left-12 border-y-[23px] border-y-transparent border-s-[34px] border-s-(--banner) drop-shadow-[0_3px_3px_color-mix(in_srgb,var(--art-dark)_40%,transparent)]"
      />
      <span
        class="absolute inset-x-[17px] bottom-[15px] h-[7px] rounded-sm bg-[repeating-linear-gradient(90deg,var(--banner)_0_9px,transparent_9px_20px)]"
      />
    </div>
    <div
      class="absolute top-[63px] left-[63px] grid h-16 w-[63px] rotate-[12deg] place-items-center rounded-[15px] bg-(--art-light) shadow-[0_8px_25px_color-mix(in_srgb,var(--art-dark)_12%,transparent)]"
    >
      <Image :size="28" :stroke-width="2" />
    </div>
    <div
      class="absolute bottom-[41px] end-[47px] grid h-[67px] w-[72px] rotate-[12deg] place-items-center rounded-[15px] bg-(--art-light) shadow-[0_8px_25px_color-mix(in_srgb,var(--art-dark)_12%,transparent)]"
    >
      <AudioLines :size="33" :stroke-width="2" />
    </div>
    <p
      class="absolute bottom-5 left-[143px] text-[6px] uppercase tracking-[2px] text-(--banner-muted)"
    >
      {{ t('dashboard.bannerCaption') }}
    </p>
  </div>
</template>