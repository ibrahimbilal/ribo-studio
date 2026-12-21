<script setup lang="ts">
import { OUTPUTS, FRAME_RATES, frameMetrics } from '@shared/frame'
import {
  Hash,
  Info,
  ListOrdered,
  Palette,
  Plus,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignStart,
  Trash2,
  X,
} from '@/lib/riboIcons'
import { computed, ref } from 'vue'
import { useI18n } from '../i18n'
import { usePlayback } from '../composables/usePlayback'
import { formatRank, pageLabel } from '../lib/format'
import { FONT_OPTIONS } from '../lib/presets'
import { useGlobalSettingsStore } from '../stores/globalSettings'
import { useProjectStore } from '../stores/project'
import ColorField from './ColorField.vue'
import ColorHexControl from './ColorHexControl.vue'
import ColorInput from './ColorInput.vue'
import ColorSwatches from './ColorSwatches.vue'
import AdvancedAudioControls from './audio/AdvancedAudioControls.vue'
import AudioFileField from './audio/AudioFileField.vue'
import SourceClipAudioControls from './audio/SourceClipAudioControls.vue'
import SettingsAccordion from './SettingsAccordion.vue'
import SliderField from './SliderField.vue'
import StudioInput from './studio/StudioInput.vue'
import StudioTextarea from './studio/StudioTextarea.vue'
import StudioSelect from './studio/StudioSelect.vue'
import ToggleSwitch from './ToggleSwitch.vue'
import { Button } from '@/components/shadcn/button'

const store = useProjectStore()
const { t } = useI18n()
const aligns = computed(() => [
  { id: 'left' as const, icon: TextAlignStart, label: t('ranking.style.alignLeft') },
  { id: 'center' as const, icon: TextAlignCenter, label: t('ranking.style.alignCenter') },
  { id: 'right' as const, icon: TextAlignEnd, label: t('ranking.style.alignRight') },
])
const presetSelectOptions = computed(() => [
  { value: 'classic', label: t('ranking.style.presetClassic') },
  { value: 'tier', label: t('ranking.style.presetTier') },
  { value: 'minimal', label: t('ranking.style.presetMinimal') },
  { value: 'custom', label: t('ranking.style.custom') },
])

function onPresetKey(key: string): void {
  if (key === 'classic' || key === 'tier' || key === 'minimal') {
    store.applyPreset(key)
  }
}
const globalSettings = useGlobalSettingsStore()
const playback = usePlayback()

const props = withDefaults(defineProps<{ focus?: 'look' | 'sound' | 'output' | 'all' }>(), { focus: 'all' })
const showLook = computed(() => props.focus === 'look' || props.focus === 'all')
const showSound = computed(() => props.focus === 'sound' || props.focus === 'all')
const showOutput = computed(() => props.focus === 'output' || props.focus === 'all')
const exampleIndex = computed(() => {
  if (playback.activeIndex.value >= 0) return playback.activeIndex.value
  const selected = store.clips.findIndex((clip) => clip.id === store.selectedClipId)
  return selected >= 0 ? selected : 0
})
const exampleTotal = computed(() => Math.max(store.clips.length, 1))
const pageExample = computed(
  () => `${pageLabel(exampleIndex.value, exampleTotal.value)} ${t('ranking.style.exampleTitleSuffix')}`,
)
const numberExample = computed(
  () => `${formatRank(exampleIndex.value, store.style.ranking.format)} ${t('ranking.style.exampleTitleSuffix')}`,
)
const stackPreviewRows = computed(() =>
  [0, 1, 2].map(
    (index) => `${formatRank(index, store.style.ranking.format)} ${t('ranking.style.exampleTitleSuffix')}`,
  ),
)
const stackPreviewActive = computed(() => Math.min(exampleIndex.value, 2))
const pagePreviewLabel = computed(() =>
  store.style.ranking.pageStyle === 'number' ? numberExample.value : pageExample.value,
)
const rankingDisplayIsPage = computed(() => store.style.ranking.display === 'page')
const wordIndex = ref(0)
const activeWord = computed(() => store.spans[Math.min(wordIndex.value, Math.max(0, store.spans.length - 1))] ?? null)
const bannerLimit = computed(() => Math.round(store.style.video.height * 0.42))
const metrics = computed(() => frameMetrics(store.style.video.width, store.style.video.height, store.style.banner.height))
const layoutMetrics = computed(() =>
  frameMetrics(
    store.style.video.width,
    store.style.video.height,
    store.style.banner.visible === false ? 0 : store.style.banner.height,
  ),
)

function onMusicFiles(files: File[]) {
  const file = files[0]
  if (file) void store.setMusic(file)
}

function onBannerHeight(value: number) {
  const even = Math.round(value) % 2 === 0 ? Math.round(value) : Math.round(value) - 1
  store.style.banner.height = Math.max(80, even)
}

function onWordColor(color: string) {
  if (!activeWord.value) return
  const index = store.spans.findIndex((span) => span.id === activeWord.value?.id)
  if (index >= 0) store.setSpanColor(index, color)
}

function onAddPaletteColor(color: string) {
  store.addPaletteColor(color)
}

const fontOptions = computed(() => FONT_OPTIONS.map((font) => ({ value: font, label: font })))
const bannerWeightOptions = computed(() => [
  { value: '400', label: t('ranking.style.weightRegular') },
  { value: '500', label: t('ranking.style.weightMedium') },
  { value: '700', label: t('ranking.style.weightBold') },
  { value: '800', label: t('ranking.style.weightExtraBold') },
])
const rankingFormatOptions = computed(() => [
  { value: 'dot', label: '1.' },
  { value: 'plain', label: '1' },
  { value: 'hash', label: '#1' },
  { value: 'pad', label: '01' },
])
const rankingSortOptions = computed(() => [
  { value: 'list', label: t('ranking.style.sortAsListed') },
  { value: 'reverse', label: t('ranking.style.sortReverse') },
  { value: 'title', label: t('ranking.style.sortTitleAz') },
  { value: 'titleDesc', label: t('ranking.style.sortTitleZa') },
])
const outputResolutionOptions = computed(() =>
  OUTPUTS.map((output) => ({
    value: `${output.width}x${output.height}`,
    label: t('ranking.style.outputAspect', { label: output.label }),
  })),
)
const fpsOptions = computed(() =>
  FRAME_RATES.map((fps) => ({
    value: String(fps),
    label: t('ranking.style.fpsSuffix', { fps }),
  })),
)
const scaleModeOptions = computed(() => [
  { value: 'crop', label: t('ranking.style.scaleCrop') },
  { value: 'fit', label: t('ranking.style.scaleFit') },
  { value: 'blur', label: t('ranking.style.scaleBlur') },
])
const transitionOptions = computed(() => [
  { value: 'cut', label: t('ranking.style.transitionCut') },
  { value: 'fade', label: t('ranking.style.transitionFade') },
])
const videoResolutionKey = computed(
  () => `${store.style.video.width}x${store.style.video.height}`,
)

function onResolutionKey(key: string) {
  const [width, height] = key.split('x').map(Number)
  if (width && height) store.setResolution(width, height)
}

function setTitleHideAfterEnabled(enabled: boolean) {
  if (enabled && store.style.ranking.titleHideAfter <= 0) store.style.ranking.titleHideAfter = 3
  if (!enabled) store.style.ranking.titleHideAfter = 0
}
</script>

<template>
  <aside class="min-h-0 overflow-y-auto border-line">
    <SettingsAccordion v-show="showLook" :title="t('ranking.style.presets')" open>
        <label class="block">
          <span class="mb-1 block text-xs text-zinc-500">{{ t('ranking.style.presets') }}</span>
          <StudioSelect
            :model-value="store.activePreset"
            :options="presetSelectOptions"
            trigger-class="field w-full"
            :aria-label="t('ranking.style.presets')"
            @update:model-value="onPresetKey"
          />
        </label>
        <template v-if="store.style.ranking.visible">
          <div class="space-y-2">
            <div>
              <p class="!mb-1 block text-xs text-zinc-500">{{ t('ranking.style.numberDisplay') }}</p>
              <p class="text-xs leading-relaxed text-zinc-500">{{ t('ranking.style.numberDisplayHint') }}</p>
            </div>

            <div
              class="flex gap-1 rounded-[var(--radius-control)] bg-inset p-1"
              role="tablist"
              :aria-label="t('ranking.style.numberDisplay')"
            >
              <button
                type="button"
                role="tab"
                class="flex flex-1 items-center justify-center gap-1.5 rounded-[calc(var(--radius-control)-2px)] px-2 py-2 text-xs font-medium transition-colors cursor-pointer"
                :class="
                  !rankingDisplayIsPage
                    ? 'bg-elevated text-ink shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300'
                "
                :aria-selected="!rankingDisplayIsPage"
                @click="store.style.ranking.display = 'stack'"
              >
                <ListOrdered :size="15" class="shrink-0" aria-hidden="true" />
                {{ t('ranking.style.allNumbers') }}
              </button>
              <button
                type="button"
                role="tab"
                class="flex flex-1 items-center justify-center gap-1.5 rounded-[calc(var(--radius-control)-2px)] px-2 py-2 text-xs font-medium transition-colors cursor-pointer"
                :class="
                  rankingDisplayIsPage
                    ? 'bg-elevated text-ink shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300'
                "
                :aria-selected="rankingDisplayIsPage"
                @click="store.style.ranking.display = 'page'"
              >
                <Hash :size="15" class="shrink-0" aria-hidden="true" />
                {{ t('ranking.style.currentNumber') }}
              </button>
            </div>

            <div class="space-y-2 rounded-lg border border-line py-2 px-3">
              <div
                v-if="rankingDisplayIsPage"
                class="flex items-center justify-between gap-2"
              >
                <span class="text-xs font-medium text-zinc-300">{{ t('ranking.style.labelPreview') }}</span>
                <div
                  class="flex shrink-0 gap-0.5 rounded-sm bg-inset p-0.5"
                  role="tablist"
                  :aria-label="t('ranking.style.labelPreview')"
                >
                  <button
                    type="button"
                    role="tab"
                    class="rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer"
                    :class="
                      store.style.ranking.pageStyle !== 'number'
                        ? 'bg-brand text-brand-on'
                        : 'text-zinc-500 hover:text-zinc-300'
                    "
                    :aria-selected="store.style.ranking.pageStyle !== 'number'"
                    @click="store.style.ranking.pageStyle = 'fraction'"
                  >
                    {{ t('ranking.style.paginationMode') }}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    class="rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer"
                    :class="
                      store.style.ranking.pageStyle === 'number'
                        ? 'bg-brand text-brand-on'
                        : 'text-zinc-500 hover:text-zinc-300'
                    "
                    :aria-selected="store.style.ranking.pageStyle === 'number'"
                    @click="store.style.ranking.pageStyle = 'number'"
                  >
                    {{ t('ranking.style.currentClipMode') }}
                  </button>
                </div>
              </div>

              <div
                v-if="!rankingDisplayIsPage"
                class="rounded-lg border border-line bg-elevated px-3 py-3"
                role="tabpanel"
              >
                <ul class="space-y-1" aria-hidden="true">
                  <li
                    v-for="(label, index) in stackPreviewRows"
                    :key="index"
                    class="flex items-center gap-2 rounded-[calc(var(--radius-control)-2px)] px-2 py-1.5 text-xs font-medium transition-colors"
                    :class="
                      index === stackPreviewActive
                        ? 'bg-brand/15 text-brand'
                        : 'text-zinc-500'
                    "
                  >
                    <span class="truncate">{{ label }}</span>
                  </li>
                </ul>
              </div>
              <div
                v-else
                class="flex min-h-[4.5rem] items-center justify-center rounded-lg border border-line bg-elevated px-4 py-6 text-center text-sm font-semibold text-zinc-200"
                role="tabpanel"
              >
                {{ pagePreviewLabel }}
              </div>

              <p class="flex gap-1.5 text-xs leading-relaxed text-zinc-500">
                <Info :size="14" class="mt-0.5 shrink-0 text-zinc-500" aria-hidden="true" />
                <span>
                  <template v-if="rankingDisplayIsPage">
                    <span v-html="t('ranking.style.paginationShows', { pageExample, numberExample })" />
                  </template>
                  <template v-else>{{ t('ranking.style.allNumbersHint') }}</template>
                </span>
              </p>
            </div>
          </div>
        </template>
    </SettingsAccordion>

    <SettingsAccordion v-show="showLook" :title="t('ranking.style.colorSets')">
        <p class="text-xs leading-relaxed text-zinc-500">{{ t('ranking.style.colorSetsHint') }}</p>
        <div class="flex flex-wrap gap-2">
          <Button
            v-for="set in store.colorSets"
            :key="set.id"
            :variant="store.activeColorSetId === set.id ? 'default' : 'outline'"
            type="button"
            @click="store.setActiveColorSet(set.id)"
          >
            {{ set.name || t('common.untitled') }}
          </Button>
          <Button variant="ghost" size="icon" type="button" :aria-label="t('ranking.style.addColorSet')" :title="t('ranking.style.addColorSet')" @click="store.addColorSet">
            <Plus :size="16" />
          </Button>
        </div>
        <label class="block text-xs text-zinc-400">
          {{ t('ranking.style.setName') }}
          <StudioInput
            class="mt-1 w-full min-w-0"
            maxlength="40"
            :model-value="store.activeColorSet?.name ?? ''"
            @update:model-value="store.renameColorSet(String($event))"
          />
        </label>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="color in store.activeColors"
            :key="color"
            class="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-inset py-1 ps-1 pe-2"
          >
            <span class="h-5 w-5 rounded-full border border-white/20" :style="{ background: color }"></span>
            <Button
              variant="ghost"
              size="icon-xs"
              class="text-zinc-400"
              type="button"
              :aria-label="t('ranking.style.removeColor', { color })"
              :disabled="store.activeColors.length <= 1"
              @click="store.removePaletteColor(color)"
            >
              <X :size="12" />
            </Button>
          </span>
        </div>
        <div class="flex flex-wrap gap-2">
          <Button as="label" variant="ghost" class="relative cursor-pointer gap-2">
            <ColorHexControl
              model-value="#ffffff"
              concealed
              additive
              :picker-aria-label="t('ranking.style.addColor')"
              @change="onAddPaletteColor"
            />
            {{ t('ranking.style.addColor') }}
          </Button>
          <Button v-if="store.colorSets.length > 1" variant="destructive" type="button" @click="store.removeColorSet(store.activeColorSetId)">
            <Trash2 :size="16" />
            {{ t('ranking.style.deleteSet') }}
          </Button>
          <Button variant="outline" type="button" @click="store.resetColorSets">{{ t('ranking.style.resetDefaults') }}</Button>
        </div>
    </SettingsAccordion>

    <SettingsAccordion v-show="showLook" :title="t('ranking.style.titleSection')">
        <div class="flex items-center justify-between text-xs text-zinc-300">
          <span>{{ t('ranking.style.showTitle') }}</span>
          <ToggleSwitch v-model="store.style.banner.visible" :aria-label="t('ranking.style.showTitle')" />
        </div>
        <p v-if="store.style.banner.visible === false" class="text-xs leading-relaxed text-zinc-500">{{ t('ranking.style.titleHiddenHint') }}</p>
        <template v-if="store.style.banner.visible !== false">
          <StudioTextarea
            class="min-h-20 resize-y"
            :model-value="store.titleText"
            maxlength="180"
            @update:model-value="store.setTitleText($event)"
          />
          <p class="text-xs text-zinc-500">{{ t('ranking.style.titleLinesHint') }}</p>
          <div class="flex flex-wrap gap-2">
            <template v-for="(span, index) in store.spans" :key="span.id">
              <span v-if="span.breakBefore" class="basis-full"></span>
              <div class="chip cursor-pointer" :class="activeWord?.id === span.id ? 'ring-2 ring-brand' : ''" @click="wordIndex = index">
                <span>{{ span.text }}</span>
                <ColorInput
                  :model-value="span.color"
                  embedded
                  :aria-label="t('ranking.style.customColorForWord', { word: span.text })"
                  @update:model-value="store.setSpanColor(index, $event)"
                />
              </div>
            </template>
          </div>
          <div v-if="activeWord" class="space-y-2">
            <p class="text-xs text-zinc-500">{{ t('ranking.style.colorSetForWord', { word: activeWord.text }) }}</p>
            <ColorHexControl
              :model-value="activeWord.color"
              :picker-aria-label="t('ranking.style.customColorForWord', { word: activeWord.text })"
              @update:model-value="onWordColor"
            />
            <ColorSwatches :model-value="activeWord.color" @pick="onWordColor" />
          </div>
          <ColorField v-model="store.style.banner.background" :label="t('ranking.style.bannerBackground')" />
          <label class="block text-xs text-zinc-400">
            {{ t('ranking.style.font') }}
            <StudioSelect
              v-model="store.style.banner.fontFamily"
              :options="fontOptions"
              trigger-class="field mt-1 w-full"
              :aria-label="t('ranking.style.font')"
            />
          </label>
          <label class="block text-xs text-zinc-400">
            {{ t('ranking.style.weight') }}
            <StudioSelect
              :model-value="String(store.style.banner.fontWeight)"
              :options="bannerWeightOptions"
              trigger-class="field mt-1 w-full"
              :aria-label="t('ranking.style.weight')"
              @update:model-value="store.style.banner.fontWeight = Number($event)"
            />
          </label>
          <div class="flex gap-2">
            <Button
              v-for="align in aligns"
              :key="align.id"
              class="flex-1"
              :variant="store.style.banner.align === align.id ? 'default' : 'outline'"
              type="button"
              :aria-label="align.label"
              :title="align.label"
              @click="store.style.banner.align = align.id"
            >
              <component :is="align.icon" :size="16" />
            </Button>
          </div>
          <SliderField v-model="store.style.banner.fontSize" :label="t('ranking.style.fontSize')" :min="28" :max="140" suffix="px" />
          <SliderField :label="t('ranking.style.bannerHeight')" :model-value="metrics.bannerHeight" :min="80" :max="bannerLimit" :step="2" suffix="px" @update:model-value="onBannerHeight" />
          <SliderField v-model="store.style.banner.lineHeight" :label="t('ranking.style.lineSpacing')" :min="0.9" :max="1.6" :step="0.01" />
          <SliderField v-model="store.style.banner.outlineWidth" :label="t('ranking.style.textOutline')" :min="0" :max="12" suffix="px" />
          <ColorField v-model="store.style.banner.outlineColor" :label="t('ranking.style.outlineColor')" />
          <div class="flex items-center justify-between text-xs text-zinc-300">
            <span>{{ t('ranking.style.textShadow') }}</span>
            <ToggleSwitch v-model="store.style.banner.shadow" :aria-label="t('ranking.style.textShadow')" />
          </div>
        </template>
    </SettingsAccordion>

    <SettingsAccordion v-show="showLook" :title="t('ranking.style.rankingSection')">
        <div class="flex items-center justify-between text-xs text-zinc-300">
          <span>{{ t('ranking.style.showRankingNumbers') }}</span>
          <ToggleSwitch v-model="store.style.ranking.visible" :aria-label="t('ranking.style.showRankingNumbers')" />
        </div>
        <div class="flex items-center justify-between text-xs text-zinc-300">
          <span>{{ t('ranking.style.showClipTitles') }}</span>
          <ToggleSwitch v-model="store.style.caption.enabled" :aria-label="t('ranking.style.showClipTitles')" />
        </div>
        <div v-if="store.style.caption.enabled" class="flex items-center justify-between text-xs text-zinc-300">
          <span>{{ t('ranking.style.showPreviousTitles') }}</span>
          <ToggleSwitch v-model="store.style.ranking.showPreviousTitles" :aria-label="t('ranking.style.showPreviousTitles')" />
        </div>
        <p v-if="store.style.caption.enabled" class="text-xs leading-relaxed text-zinc-500">{{ t('ranking.style.previousTitlesHint') }}</p>
        <div v-if="store.style.caption.enabled" class="flex items-center justify-between text-xs text-zinc-300">
          <span>{{ t('ranking.style.hideTitleAfter') }}</span>
          <ToggleSwitch
            :model-value="store.style.ranking.titleHideAfter > 0"
            :aria-label="t('ranking.style.hideTitleAfter')"
            @update:model-value="setTitleHideAfterEnabled"
          />
        </div>
        <SliderField
          v-if="store.style.caption.enabled && store.style.ranking.titleHideAfter > 0"
          v-model="store.style.ranking.titleHideAfter"
          :label="t('ranking.style.hideAfter')"
          :min="0.5"
          :max="30"
          :step="0.5"
          suffix="s"
        />
        <p v-if="store.style.caption.enabled && store.style.ranking.titleHideAfter > 0" class="text-xs leading-relaxed text-zinc-500">
          {{ t('ranking.style.hideTitleHint') }}
        </p>
        <p
          v-if="!store.style.ranking.visible && !store.style.caption.enabled"
          class="text-xs leading-relaxed text-zinc-500"
        >
          {{ t('ranking.style.rankingHiddenHint') }}
        </p>
        <template v-if="store.style.ranking.visible">
          <ColorField v-model="store.style.ranking.color" :label="t('ranking.style.numberColor')" />
          <Button variant="outline" size="lg" type="button" @click="store.cycleRankColors">
            <Palette :size="16" />
            {{ t('ranking.style.cycleAcrossClips') }}
          </Button>
          <label class="block text-xs text-zinc-400">
            {{ t('ranking.style.font') }}
            <StudioSelect
              v-model="store.style.ranking.fontFamily"
              :options="fontOptions"
              trigger-class="field mt-1 w-full"
              :aria-label="t('ranking.style.font')"
            />
          </label>
          <label class="block text-xs text-zinc-400">
            {{ t('ranking.style.format') }}
            <StudioSelect
              v-model="store.style.ranking.format"
              :options="rankingFormatOptions"
              trigger-class="field mt-1 w-full"
              :aria-label="t('ranking.style.format')"
            />
          </label>
          <SliderField v-model="store.style.ranking.fontSize" :label="t('ranking.style.numberSize')" :min="36" :max="360" suffix="px" />
          <SliderField v-model="store.style.ranking.outlineWidth" :label="t('ranking.style.outline')" :min="0" :max="28" suffix="px" />
          <ColorField v-model="store.style.ranking.outlineColor" :label="t('ranking.style.outlineColor')" />
          <SliderField v-model="store.style.ranking.opacity" :label="t('ranking.style.opacity')" :min="0.2" :max="1" :step="0.05" />
          <div class="flex items-center justify-between text-xs text-zinc-300">
            <span>{{ t('ranking.style.numberShadow') }}</span>
            <ToggleSwitch v-model="store.style.ranking.shadow" :aria-label="t('ranking.style.numberShadow')" />
          </div>
        </template>
        <template v-if="store.style.ranking.visible || store.style.caption.enabled">
          <label class="block text-xs text-zinc-400">
            {{ t('ranking.style.sortRanking') }}
            <StudioSelect
              v-model="store.style.ranking.sort"
              :options="rankingSortOptions"
              trigger-class="field mt-1 w-full"
              :aria-label="t('ranking.style.sortRanking')"
            />
          </label>
          <p class="text-xs leading-relaxed text-zinc-500">{{ t('ranking.style.sortHint') }}</p>
          <SliderField v-model="store.style.ranking.itemSpacing" :label="t('ranking.style.itemSpacing')" :min="0" :max="100" suffix="%" />
          <SliderField v-model="store.style.ranking.positionX" :label="t('ranking.style.leftPosition')" :min="0" :max="Math.round(store.style.video.width * 0.7)" suffix="px" />
          <SliderField v-model="store.style.ranking.positionY" :label="t('ranking.style.topPosition')" :min="0" :max="Math.round(layoutMetrics.videoHeight * 0.95)" suffix="px" />
        </template>
        <template v-if="store.style.caption.enabled">
          <SliderField v-model="store.style.caption.fontSize" :label="t('ranking.style.clipTitleSize')" :min="18" :max="90" suffix="px" />
          <p class="text-xs leading-relaxed text-zinc-500">{{ t('ranking.style.perClipTitleColor') }}</p>
        </template>
    </SettingsAccordion>

    <SettingsAccordion v-show="showOutput" :title="t('ranking.style.videoSection')" open>
        <label class="block text-xs text-zinc-400">
          {{ t('ranking.style.output') }}
          <StudioSelect
            :model-value="videoResolutionKey"
            :options="outputResolutionOptions"
            trigger-class="field mt-1 w-full"
            :aria-label="t('ranking.style.output')"
            @update:model-value="onResolutionKey"
          />
        </label>
        <label class="block text-xs text-zinc-400">
          {{ t('ranking.style.frameRate') }}
          <StudioSelect
            :model-value="String(store.style.video.fps)"
            :options="fpsOptions"
            trigger-class="field mt-1 w-full"
            :aria-label="t('ranking.style.frameRate')"
            @update:model-value="store.style.video.fps = Number($event)"
          />
        </label>
        <label class="block text-xs text-zinc-400">
          {{ t('ranking.style.scaling') }}
          <StudioSelect
            v-model="store.style.video.scaleMode"
            :options="scaleModeOptions"
            trigger-class="field mt-1 w-full"
            :aria-label="t('ranking.style.scaling')"
          />
        </label>
        <ColorField v-if="store.style.video.scaleMode !== 'crop'" v-model="store.style.video.backgroundColor" :label="t('ranking.style.paddingColor')" />
        <label class="block text-xs text-zinc-400">
          {{ t('ranking.style.transition') }}
          <StudioSelect
            v-model="store.style.video.transition"
            :options="transitionOptions"
            trigger-class="field mt-1 w-full"
            :aria-label="t('ranking.style.transition')"
          />
        </label>
        <SliderField
          v-if="store.style.video.transition === 'fade'"
          v-model="store.style.video.fadeDuration"
          :label="t('ranking.style.crossfade')"
          :min="0.1"
          :max="1"
          :step="0.05"
          suffix="s"
        />
    </SettingsAccordion>

    <SettingsAccordion v-show="showSound" :title="t('ranking.style.audioSection')" open>
      <SourceClipAudioControls
        v-model:keep-audio="store.style.video.keepAudio"
        v-model:normalize="store.style.video.normalize"
        v-model:original-volume="store.style.video.originalVolume"
      />
      <div class="space-y-2 border-t border-line pt-3">
        <p class="section-label">{{ t('ranking.style.backgroundMusic') }}</p>
        <AudioFileField
          :file-name="store.musicName"
          :file-size="store.musicFileSize"
          :preview-url="store.musicUrl"
          :label="t('ranking.style.dropAudio')"
          :drop-label="t('common.dropHere')"
          :replace-label="t('ranking.style.dropNewAudio')"
          :replace-drop-label="t('ranking.style.dropToReplaceAudio')"
          :background-audio-label="t('ranking.style.backgroundAudioName')"
          :remove-audio-label="t('ranking.style.removeAudio')"
          @files="onMusicFiles"
          @clear="store.setMusic(null)"
        />
        <AdvancedAudioControls
          v-if="store.musicName"
          v-model:volume="store.style.video.musicVolume"
          v-model:fade-in="store.style.video.musicFadeIn"
          v-model:fade-out="store.style.video.musicFadeOut"
          :volume-label="t('ranking.style.musicVolume')"
          :fade-in-label="t('ranking.style.fadeIn')"
          :fade-out-label="t('ranking.style.fadeOut')"
          volume-as-percent
          :show-loop="false"
        />
      </div>
    </SettingsAccordion>
  </aside>
</template>
