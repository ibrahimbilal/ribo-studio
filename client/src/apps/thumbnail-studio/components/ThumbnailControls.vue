<script setup lang="ts">
import { BADGE_STYLES, THUMBNAIL_OUTPUTS, type BadgeStyleId } from '@shared/thumbnailProject'
import { Button } from '@/components/shadcn/button'
import { Download } from '@/lib/riboIcons'
import { computed, onMounted } from 'vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import AppFramePickerList from '../../../components/studio/AppFramePickerList.vue'
import { S } from '../../frame-screensaver/lib/screensaverI18n'
import { useI18n } from '../../../i18n'
import type { Component } from 'vue'
import { stylePreviewSvgUrl } from '../lib/badgeAssets'
import AppSettingsTabs from '../../../components/studio/AppSettingsTabs.vue'
import SliderField from '../../../components/SliderField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import ThumbnailBadgeSettings from './ThumbnailBadgeSettings.vue'
import { useThumbnailStore } from '../stores/thumbnail'

type ThumbnailInspectorTab = 'content' | 'output' | 'style'

const store = useThumbnailStore()
const { t } = useI18n()
onMounted(() => {
  void store.loadFrames()
})

function onFrameSelect(frameId: string): void {
  void store.selectFrame(frameId)
}

function onFrameClearSelection(frameId: string): void {
  if (store.composition.frameId !== frameId) return
  void store.selectFrame(frameId)
}
const group = defineModel<ThumbnailInspectorTab>({ required: true })

defineProps<{
  inspectorTabs: Array<{ id: ThumbnailInspectorTab; label: string; icon: Component }>
}>()

const badges = computed(() => [
  { id: 'resolution' as const, title: t('thumbnail.settings.resolutionBadge') },
  { id: 'duration' as const, title: t('thumbnail.settings.durationBadge') },
])

const anyBadgeEnabled = computed(() => store.doc.resolution.enabled || store.doc.duration.enabled)

const sharedStyle = computed(() =>
  store.doc.resolution.appearance.styleId === store.doc.duration.appearance.styleId ? store.doc.resolution.appearance.styleId : null,
)

function swatchUrl(styleId: BadgeStyleId): string | null {
  return stylePreviewSvgUrl(styleId)
}

const exportSizeOptions = computed(() =>
  THUMBNAIL_OUTPUTS.map((size) => ({
    value: `${size.width}x${size.height}`,
    label: size.label,
  })),
)

const exportSizeKey = computed(
  () => `${store.doc.export.width}x${store.doc.export.height}`,
)

function onExportSizeKey(key: string): void {
  const [width, height] = key.split('x').map(Number)
  store.setExportSize(width, height)
}
</script>

<template>
  <aside class="studio-panel flex h-full min-h-0 w-full shrink-0 flex-col lg:w-[320px] lg:max-w-[320px] lg:flex-none border-white/5 xl:border-s">
    <div class="shrink-0 border-b border-line px-4 pb-0 pt-4 lg:border-b-0 lg:pb-3">
      <h2 class="text-sm font-bold text-ink">{{ t('thumbnail.settings.title') }}</h2>
      <AppSettingsTabs v-model="group" :items="inspectorTabs" variant="bar" />
    </div>
    <div class="min-h-0 min-w-0 flex-1 overflow-y-auto">
      <Transition name="settings-pane" mode="out-in">
        <div v-if="group === 'content'" key="content">
          <SettingsAccordion :title="t(S('settings.frames.accordion'))" :open="false">
            <AppFramePickerList
              :selected-frame-id="store.composition.frameId"
              :uploaded-frames="store.frames"
              :uploading="store.frameUploading"
              @select="onFrameSelect"
              @clear-selection="onFrameClearSelection"
              @remove-uploaded="(id) => void store.removeFrame(id)"
              @upload="(files) => void store.uploadFrames(files)"
            />
          </SettingsAccordion>
          <ThumbnailBadgeSettings
            v-for="section in badges"
            :key="section.id"
            :badge-id="section.id"
            :title="section.title"
          />
        </div>
        <SettingsAccordion v-else-if="group === 'style'" key="style" :title="t('thumbnail.settings.badgeStyle')" :open="true">
          <p v-if="!anyBadgeEnabled" class="text-xs text-zinc-500">{{ t('thumbnail.settings.badgeStyleHint') }}</p>
          <div class="settings-reveal" :class="{ 'is-open': anyBadgeEnabled }" :inert="!anyBadgeEnabled">
            <div class="settings-reveal__inner">
              <div class="space-y-3">
                <p class="text-xs text-zinc-500">{{ t('thumbnail.settings.badgeStyleNote') }}</p>
                <SliderField
                  :label="t('thumbnail.settings.badgeSize')"
                  :model-value="Math.round(store.doc.resolution.appearance.scale * 100)"
                  :min="25"
                  :max="200"
                  suffix="%"
                  @update:model-value="store.setBadgeScale($event / 100)"
                />
                <div class="grid grid-cols-2 gap-2">
                  <Button
                    v-for="style in BADGE_STYLES"
                    :key="style.id"
                    variant="ghost"
                    class="h-auto min-h-0 flex items-center justify-center rounded-md border border-line bg-inset p-2 font-normal hover:bg-inset"
                    :class="sharedStyle === style.id ? 'border-brand ring-1 ring-brand' : 'hover:border-zinc-600'"
                    type="button"
                    :aria-label="style.label"
                    :aria-pressed="sharedStyle === style.id"
                    @click="store.setBadgeStyle(style.id)"
                  >
                    <img v-if="swatchUrl(style.id)" :src="swatchUrl(style.id)!" alt="" class="pointer-events-none h-10 w-auto max-w-full object-contain" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </SettingsAccordion>
        <SettingsAccordion v-else key="output" :title="t('thumbnail.settings.export')" :open="true">
          <label class="mb-0 block text-xs text-zinc-500">
            {{ t('thumbnail.settings.size') }}
            <StudioSelect
              :model-value="exportSizeKey"
              :options="exportSizeOptions"
              trigger-class="field mt-1 w-full"
              :aria-label="t('thumbnail.settings.size')"
              @update:model-value="onExportSizeKey"
            />
          </label>
          <div class="grid grid-cols-2 gap-2 mt-3">
            <Button
              class="text-xs"
              :variant="store.doc.export.format === 'png' ? 'default' : 'ghost'"
              type="button"
              @click="store.setExportFormat('png')"
            >
              PNG
            </Button>
            <Button
              class="text-xs"
              :variant="store.doc.export.format === 'jpeg' ? 'default' : 'ghost'"
              type="button"
              @click="store.setExportFormat('jpeg')"
            >
              JPEG
            </Button>
          </div>
          <SliderField
            v-if="store.doc.export.format === 'jpeg'"
            :label="t('thumbnail.settings.jpegQuality')"
            :model-value="Math.round(store.doc.export.jpegQuality * 100)"
            :min="50"
            :max="100"
            suffix="%"
            @update:model-value="store.setJpegQuality($event / 100)"
          />
        </SettingsAccordion>
      </Transition>
    </div>

    <div class="shrink-0 space-y-3 border-t border-line p-4">
      <Button
        class="w-full py-3 text-sm"
        type="button"
        :disabled="Boolean(store.exportDuplicateBlocker)"
        @click="store.download()"
      >
        <Download :size="16" />
        {{ t('thumbnail.settings.downloadThumbnail') }}
      </Button>
      <p v-if="store.exportDuplicateBlocker" class="text-xs text-zinc-500">{{ store.exportDuplicateBlocker }}</p>
    </div>
  </aside>
</template>
