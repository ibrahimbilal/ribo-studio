<script setup lang="ts">
import { computed, ref } from 'vue'
import { FolderOpen, Zap } from '@/lib/riboIcons'
import { navItems } from '../app/navigation'
import { useI18n } from '../i18n'
import { NAV_DESC_KEYS, NAV_LABEL_KEYS } from '../lib/navLabels'
import DashboardHero from './dashboard/DashboardHero.vue'
import DashboardToolCard from './dashboard/DashboardToolCard.vue'
import type { DashboardToolId } from './dashboard/DashboardToolArt.vue'
import { Button } from '@/components/shadcn/button'

const { t } = useI18n()
const toolkitRef = ref<HTMLElement | null>(null)

const apps = computed(() =>
  navItems
    .filter((item) => item.description)
    .map((item) => ({
      ...item,
      label: NAV_LABEL_KEYS[item.path] ? t(NAV_LABEL_KEYS[item.path]!) : item.label,
      description: NAV_DESC_KEYS[item.path] ? t(NAV_DESC_KEYS[item.path]!) : item.description,
    })),
)
const featured = computed(() => apps.value.filter((item) => item.path === '/shorts' || item.path === '/screensaver'))
const rest = computed(() => apps.value.filter((item) => item.path !== '/shorts' && item.path !== '/screensaver'))

function badgeKey(path: string): 'dashboard.shortsBadge' | 'dashboard.screensaverBadge' | 'dashboard.thumbnailsBadge' | 'dashboard.upscaleBadge' | 'dashboard.looperBadge' | 'dashboard.storyflowBadge' {
  if (path === '/shorts') return 'dashboard.shortsBadge'
  if (path === '/screensaver') return 'dashboard.screensaverBadge'
  if (path === '/thumbnails') return 'dashboard.thumbnailsBadge'
  if (path === '/upscale') return 'dashboard.upscaleBadge'
  if (path === '/looper') return 'dashboard.looperBadge'
  return 'dashboard.storyflowBadge'
}

function kickerKey(path: string): 'dashboard.shortsKicker' | 'dashboard.screensaverKicker' | null {
  if (path === '/shorts') return 'dashboard.shortsKicker'
  if (path === '/screensaver') return 'dashboard.screensaverKicker'
  return null
}

function chipKey(path: string): 'dashboard.shortsChip' | 'dashboard.screensaverChip' | null {
  if (path === '/shorts') return 'dashboard.shortsChip'
  if (path === '/screensaver') return 'dashboard.screensaverChip'
  return null
}

function toolId(path: string): DashboardToolId {
  if (path === '/shorts') return 'shorts'
  if (path === '/screensaver') return 'screensaver'
  if (path === '/thumbnails') return 'thumbnails'
  if (path === '/upscale') return 'upscale'
  if (path === '/looper') return 'looper'
  return 'storyflow'
}

function scrollToToolkit(): void {
  toolkitRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="studio-shell h-full overflow-y-auto">
    <div class="mx-auto max-w-[1310px] px-[14px] pb-8 pt-6 font-sans min-[451px]:px-[27px] min-[451px]:pt-[30px] min-[1101px]:px-[42px] min-[1101px]:pb-12 min-[1101px]:pt-[39px]">
      <DashboardHero class="dash-enter" @scroll-to-toolkit="scrollToToolkit" />

      <section ref="toolkitRef" class="mt-8 scroll-mt-6">
        <div class="mb-[18px] flex items-center justify-between gap-[15px]">
          <div>
            <h3 class="flex items-center gap-2.5 text-[17px] font-medium tracking-[-0.3px] text-ink">
              {{ t('dashboard.toolkitTitle') }}
              <span class="rounded border border-line px-[5px] py-0.5 text-[9px] font-medium tracking-normal text-subtle">
                {{ String(apps.length).padStart(2, '0') }}
              </span>
            </h3>
            <p class="mt-1.5 text-[10px] text-subtle">{{ t('dashboard.toolkitSubtitle') }}</p>
          </div>
          <p class="flex items-center gap-1.5 text-[9px] text-subtle [&_svg]:text-brand">
            <Zap :size="14" />
            {{ t('dashboard.toolkitNote') }}
          </p>
        </div>

        <div class="grid grid-cols-1 gap-4 min-[761px]:grid-cols-2">
          <DashboardToolCard
            v-for="(app, index) in featured"
            :key="app.path"
            class="dash-enter"
            :class="`dash-enter-delay-${index + 1}`"
            :to="app.path"
            :tool="toolId(app.path)"
            :label="app.label"
            :description="app.description ?? ''"
            :badge="t(badgeKey(app.path))"
            :kicker="kickerKey(app.path) ? t(kickerKey(app.path)!) : undefined"
            :chip="chipKey(app.path) ? t(chipKey(app.path)!) : undefined"
            variant="feature"
          />
        </div>

        <div class="mt-4 grid grid-cols-1 gap-4 min-[451px]:grid-cols-2 min-[1101px]:grid-cols-4">
          <DashboardToolCard
            v-for="(app, index) in rest"
            :key="app.path"
            class="dash-enter"
            :class="`dash-enter-delay-${Math.min(index + 3, 5)}`"
            :to="app.path"
            :tool="toolId(app.path)"
            :label="app.label"
            :description="app.description ?? ''"
            :badge="t(badgeKey(app.path))"
            :icon="app.icon"
            variant="compact"
          />
        </div>
      </section>

      <section class="mt-8">
        <div class="mb-[18px] flex items-center justify-between gap-[15px]">
          <div>
            <h3 class="flex items-center gap-2.5 text-[17px] font-medium tracking-[-0.3px] text-ink">
              {{ t('dashboard.startTitle') }}
            </h3>
            <p class="mt-1.5 text-[10px] text-subtle">{{ t('dashboard.startSubtitle') }}</p>
          </div>
        </div>
        <div
          class="flex min-h-[121px] flex-wrap items-center gap-[21px] rounded-[10px] border border-dashed border-line bg-elevated px-[27px] py-[22px] max-[760px]:items-start"
        >
          <span class="grid size-[49px] shrink-0 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--color-ink)_6%,transparent)] text-subtle">
            <FolderOpen :size="25" />
          </span>
          <div>
            <h3 class="text-[11px] font-medium text-ink">{{ t('dashboard.startEmptyTitle') }}</h3>
            <p class="mt-[7px] text-[9px] text-subtle">{{ t('dashboard.startEmptyBody') }}</p>
          </div>
          <Button
            type="button"
            class="ms-auto shrink-0 rounded-[7px] bg-brand px-4 py-[11px] text-[11px] font-semibold text-brand-on hover:bg-brand hover:brightness-110 max-[760px]:ms-0"
            @click="scrollToToolkit"
          >
            {{ t('dashboard.startCta') }}
          </Button>
        </div>
      </section>
    </div>
  </div>
</template>