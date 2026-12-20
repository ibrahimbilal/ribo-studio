<script setup lang="ts">
import { Badge } from '@/components/shadcn/badge'
import { Button } from '@/components/shadcn/button'
import { Dialog, DialogContent } from '@/components/shadcn/dialog'
import { ScrollArea } from '@/components/shadcn/scroll-area'
import { Skeleton } from '@/components/shadcn/skeleton'
import { Cpu, Database, FileJson, FileOutput, Info, Palette, Plug, Settings2, X } from '@/lib/riboIcons'
import type { GlobalSettingsCategory } from '@shared/globalSettings'
import { computed, useId } from 'vue'
import { useI18n, type MessageKey } from '../../i18n'
import { useGlobalSettingsStore } from '../../stores/globalSettings'
import SettingsAboutPanel from './SettingsAboutPanel.vue'
import SettingsAppearancePanel from './SettingsAppearancePanel.vue'
import SettingsBackupPanel from './SettingsBackupPanel.vue'
import SettingsExportPanel from './SettingsExportPanel.vue'
import SettingsGeneralPanel from './SettingsGeneralPanel.vue'
import SettingsIntegrationsPanel from './SettingsIntegrationsPanel.vue'
import SettingsPerformancePanel from './SettingsPerformancePanel.vue'
import SettingsStoragePanel from './SettingsStoragePanel.vue'

const store = useGlobalSettingsStore()
const { t } = useI18n()
const titleId = useId()

const categoryDefs: Array<{ id: GlobalSettingsCategory; labelKey: MessageKey; icon: typeof Settings2 }> = [
  { id: 'general', labelKey: 'settings.categories.general', icon: Settings2 },
  { id: 'appearance', labelKey: 'settings.categories.appearance', icon: Palette },
  { id: 'performance', labelKey: 'settings.categories.performance', icon: Cpu },
  { id: 'storage', labelKey: 'settings.categories.storage', icon: Database },
  { id: 'export', labelKey: 'settings.categories.export', icon: FileOutput },
  { id: 'integrations', labelKey: 'settings.categories.integrations', icon: Plug },
  { id: 'backup', labelKey: 'settings.categories.backup', icon: FileJson },
  { id: 'about', labelKey: 'settings.categories.about', icon: Info },
]

const categories = computed(() =>
  categoryDefs.map((item) => ({ ...item, label: t(item.labelKey) })),
)

const saveLabel = computed(() => {
  if (store.saveState === 'saving') return t('settings.saving')
  if (store.saveState === 'saved') return t('settings.saved')
  if (store.saveState === 'error') return store.saveError || t('settings.saveFailed')
  return ''
})

function onOpenChange(open: boolean): void {
  if (!open) store.closeModal()
}
</script>

<template>
  <Dialog :open="store.modalOpen" @update:open="onOpenChange">
    <DialogContent
      class="global-settings-modal flex w-[min(56rem,calc(100vw-2rem))] max-h-[min(86vh,100%)] flex-col overflow-hidden gap-0 p-0 sm:max-w-[56rem]"
      :show-close-button="false"
    >
      <header
        class="sticky top-0 z-[1] flex items-start justify-between gap-4 border-b border-border bg-card px-[1.1rem] py-4"
      >
        <div>
          <h2 :id="titleId" class="text-lg font-bold text-foreground">{{ t('settings.title') }}</h2>
          <p class="text-xs text-muted-foreground">{{ t('settings.subtitle') }}</p>
        </div>
        <div class="flex items-center gap-3">
          <Badge
            v-if="saveLabel"
            variant="outline"
            class="text-xs font-normal"
            :class="store.saveState === 'error' ? 'border-destructive/40 text-destructive' : ''"
            aria-live="polite"
          >
            {{ saveLabel }}
          </Badge>
          <Button variant="ghost" size="icon-sm" type="button" :aria-label="t('settings.close')" @click="store.closeModal()">
            <X :size="18" />
          </Button>
        </div>
      </header>

      <div class="grid min-h-0 flex-1 grid-cols-[12.5rem_minmax(0,1fr)] max-[720px]:grid-cols-1">
        <ScrollArea class="min-h-0 border-e border-border max-[720px]:max-h-[6.5rem] max-[720px]:border-e-0 max-[720px]:border-b">
          <nav
            class="flex flex-col gap-0.5 p-3 sm:gap-2 max-[720px]:flex-row max-[720px]:flex-wrap"
            :aria-label="t('settings.categoriesNav')"
          >
            <Button
              v-for="item in categories"
              :key="item.id"
              type="button"
              variant="ghost"
              size="lg"
              class="h-auto w-full justify-start gap-[0.55rem] rounded-md p-[var(--density-nav-pad)] text-start text-[0.8125rem] font-semibold max-[720px]:w-auto"
              :class="
                store.activeCategory === item.id
                  ? 'bg-brand text-white hover:bg-brand/90 hover:text-white'
                  : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-100'
              "
              :aria-current="store.activeCategory === item.id ? 'page' : undefined"
              @click="store.setCategory(item.id)"
            >
              <component :is="item.icon" :size="16" class="shrink-0" />
              <span class="hidden sm:inline">{{ item.label }}</span>
            </Button>
          </nav>
        </ScrollArea>
        <ScrollArea class="min-h-0 px-[1.1rem] pt-4 pb-5">
          <div v-if="!store.hydrated" class="space-y-4" aria-busy="true">
            <Skeleton class="h-5 w-40" />
            <Skeleton class="h-12 w-full" />
            <Skeleton class="h-12 w-full" />
            <Skeleton class="h-12 w-4/5" />
          </div>
          <template v-else>
            <SettingsGeneralPanel v-if="store.activeCategory === 'general'" />
            <SettingsAppearancePanel v-else-if="store.activeCategory === 'appearance'" />
            <SettingsPerformancePanel v-else-if="store.activeCategory === 'performance'" />
            <SettingsStoragePanel v-else-if="store.activeCategory === 'storage'" />
            <SettingsExportPanel v-else-if="store.activeCategory === 'export'" />
            <SettingsIntegrationsPanel v-else-if="store.activeCategory === 'integrations'" />
            <SettingsBackupPanel v-else-if="store.activeCategory === 'backup'" />
            <SettingsAboutPanel v-else />
          </template>
        </ScrollArea>
      </div>
    </DialogContent>
  </Dialog>
</template>