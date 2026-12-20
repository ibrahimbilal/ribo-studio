<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { ArrowRight, Plus, Sparkles } from '@/lib/riboIcons'
import { useI18n } from '../../i18n'
import DashboardHeroArt from './DashboardHeroArt.vue'

const emit = defineEmits<{
  scrollToToolkit: []
}>()

const { t } = useI18n()

const bannerVars =
  '[--banner:color-mix(in_srgb,var(--color-brand)_22%,white)] [--banner-ink:color-mix(in_srgb,var(--color-brand-deep)_62%,#10141c)] [--banner-muted:color-mix(in_srgb,var(--color-brand-deep)_38%,#3a4658)] [--art-dark:color-mix(in_srgb,var(--color-brand-deep)_78%,#1a2433)] [--art-light:color-mix(in_srgb,var(--color-brand)_8%,white)]'
</script>

<template>
  <div :class="bannerVars">
    <section class="mb-[31px] flex items-center justify-between gap-5 max-[800px]:items-start">
      <div>
        <p
          class="mb-[11px] flex items-center gap-[7px] text-[8px] font-medium uppercase tracking-[1.7px] text-subtle max-[450px]:text-[6px] max-[450px]:tracking-[1.1px]"
        >
          <span class="size-[5px] rounded-full bg-brand" />
          {{ t('dashboard.eyebrow') }}
        </p>
        <h2
          class="text-[25px] font-semibold leading-8 tracking-[-0.8px] text-ink min-[451px]:text-[27px] min-[451px]:leading-[34px] min-[1101px]:text-4xl min-[1101px]:leading-[45px] min-[1101px]:tracking-[-1.3px]"
        >
          {{ t('dashboard.heroTitle') }}
        </h2>
        <p class="mt-2.5 text-[10px] text-subtle min-[451px]:text-[11px]">{{ t('dashboard.heroSubtitle') }}</p>
      </div>
      <Button class="shrink-0 text-[11px]" type="button" @click="emit('scrollToToolkit')">
        <Plus data-icon="inline-start" :size="14" />
        {{ t('common.newProject') }}
      </Button>
    </section>

    <section
      class="relative flex min-h-0 overflow-hidden rounded-xl bg-(--banner) text-(--banner-ink) min-[801px]:min-h-[300px] max-[800px]:flex-col"
      :aria-label="t('dashboard.bannerTitle')"
    >
      <div class="relative z-[1] px-[34px] py-[30px] min-[1101px]:px-10 min-[1101px]:py-9">
        <p
          class="inline-flex items-center gap-1.5 rounded border border-[color-mix(in_srgb,var(--banner-ink)_9%,transparent)] bg-[color-mix(in_srgb,var(--banner-ink)_7%,transparent)] px-2 py-[5px] !text-[7px] font-semibold uppercase tracking-[1.4px]"
        >
          <Sparkles :size="13" />
          {{ t('dashboard.bannerBadge') }}
        </p>
        <h3
          class="my-[15px] text-[30px] font-semibold leading-[1.2] tracking-[-0.9px] min-[1101px]:text-4xl"
          v-html="t('dashboard.bannerTitle')"
        />
        <p
          class="max-w-[338px] text-[11px] leading-[1.7] text-(--banner-muted)"
          v-html="t('dashboard.bannerBody')"
        />
        <Button
          variant="ghost"
          type="button"
          class="mt-5 h-auto gap-[18px] p-0 text-[10px] font-semibold text-inherit transition-[gap] duration-200 hover:bg-transparent hover:gap-6"
          @click="emit('scrollToToolkit')"
        >
          {{ t('dashboard.bannerCta') }}
          <ArrowRight :size="16" class="rtl:rotate-180" />
        </Button>
      </div>
      <DashboardHeroArt />
    </section>
  </div>
</template>