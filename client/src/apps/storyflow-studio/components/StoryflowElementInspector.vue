<script setup lang="ts">
import {
  STORYFLOW_CHART_KINDS,
  STORYFLOW_FONT_FAMILIES,
  STORYFLOW_ICON_BADGE_SHAPES,
  type StoryflowChartDatum,
  type StoryflowChartKind,
} from '@shared/storyflowProject'
import { computed, ref } from 'vue'
import StudioInput from '../../../components/studio/StudioInput.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { Button } from '@/components/shadcn/button'
import {
  STORYFLOW_BUILTIN_ICONS,
  STORYFLOW_ICON_CATEGORY_IDS,
  type StoryflowIconCategoryId,
} from '../lib/storyflowBuiltinIcons'
import { STORYFLOW_CHART_PALETTE_PRESETS } from '../lib/storyflowChartStarters'
import ColorField from '../../../components/ColorField.vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import SliderField from '../../../components/SliderField.vue'
import StudioTextarea from '../../../components/studio/StudioTextarea.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import { PanelsTopLeft } from '@/lib/riboIcons'
import StoryflowBuiltinIconThumb from './StoryflowBuiltinIconThumb.vue'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowAnimationFields from './StoryflowAnimationFields.vue'

const store = useStoryflowStore()
const { t } = useI18n()
const el = computed(() => store.selectedElement)

const opacityPercent = computed({
  get: () => (el.value ? Math.round(el.value.opacity * 100) : 100),
  set: (value: number) => store.patchSelectedElement({ opacity: value / 100 }),
})

const textColor = computed({
  get: () => (el.value?.kind === 'text' ? el.value.color : '#ffffff'),
  set: (value: string) => store.patchTextSelected({ color: value }),
})

const shapeFill = computed({
  get: () => (el.value?.kind === 'shape' ? el.value.fill : '#ffffff'),
  set: (value: string) => store.patchShapeSelected({ fill: value }),
})

const fontFamilyOptions = computed(() =>
  STORYFLOW_FONT_FAMILIES.map((font) => ({ value: font, label: font })),
)

const shapeStroke = computed({
  get: () => (el.value?.kind === 'shape' ? el.value.stroke : '#000000'),
  set: (value: string) => store.patchShapeSelected({ stroke: value }),
})

const iconCategory = ref<StoryflowIconCategoryId>('tech')
const iconPickerIcons = computed(() =>
  STORYFLOW_BUILTIN_ICONS.filter((item) => item.category === iconCategory.value),
)

const iconColor = computed({
  get: () => (el.value?.kind === 'icon' ? el.value.color : '#1f2937'),
  set: (value: string) => store.patchIconSelected({ color: value }),
})

const chartKindOptions = computed(() =>
  STORYFLOW_CHART_KINDS.map((kind) => ({ value: kind, label: t(`storyflow.charts.kind.${kind}`) })),
)

const badgeShapeOptions = computed(() =>
  STORYFLOW_ICON_BADGE_SHAPES.map((shape) => ({ value: shape, label: t(`storyflow.icons.badge.${shape}`) })),
)

function patchChartDataRow(index: number, patch: Partial<StoryflowChartDatum>): void {
  if (el.value?.kind !== 'chart') return
  const next = el.value.data.map((row, i) => (i === index ? { ...row, ...patch } : row))
  store.patchChartSelected({ data: next })
}

function addChartRow(): void {
  if (el.value?.kind !== 'chart' || el.value.data.length >= 32) return
  store.patchChartSelected({
    data: [...el.value.data, { label: `Item ${el.value.data.length + 1}`, value: 10 }],
  })
}

function removeChartRow(index: number): void {
  if (el.value?.kind !== 'chart' || el.value.data.length <= 1) return
  store.patchChartSelected({ data: el.value.data.filter((_, i) => i !== index) })
}

function applyPalette(palette: string[]): void {
  store.patchChartSelected({ palette: [...palette] })
}
</script>

<template>
  <div class="text-sm">
    <div class="space-y-4 p-4">
      <span class="section-label block">{{ t('storyflow.inspector.section') }}</span>

      <AppEmptyState v-if="!el" :title="t('storyflow.inspector.section')" :text="t('storyflow.inspector.none')">
        <template #icon><PanelsTopLeft :size="16" /></template>
      </AppEmptyState>

      <template v-else>
        <SliderField
          v-model="opacityPercent"
          :label="t('storyflow.inspector.opacity')"
          :min="0"
          :max="100"
          :step="1"
          suffix="%"
        />

        <div class="grid grid-cols-2 gap-3">
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.startTime') }}</span>
            <StudioNumberField
              class="w-full"
              :model-value="el.startTime"
              :min="0"
              :max="el.endTime"
              :step="0.05"
              :aria-label="t('storyflow.inspector.startTime')"
              @update:model-value="store.updateSelectedElementTiming({ startTime: $event })"
            />
          </label>
          <label class="block">
            <span class="section-label mb-1 block">{{ t('storyflow.inspector.endTime') }}</span>
            <StudioNumberField
              class="w-full"
              :model-value="el.endTime"
              :min="el.startTime"
              :max="store.scene.durationSec"
              :step="0.05"
              :aria-label="t('storyflow.inspector.endTime')"
              @update:model-value="store.updateSelectedElementTiming({ endTime: $event })"
            />
          </label>
        </div>
      </template>
    </div>

    <template v-if="el">
      <SettingsAccordion v-if="el.kind === 'text'" :title="t('storyflow.inspector.textContent')" :open="true">
        <StudioTextarea
          class="min-h-20"
          :aria-label="t('storyflow.inspector.textContent')"
          :model-value="el.content"
          @update:model-value="store.patchTextSelected({ content: $event })"
        />
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.fontFamily') }}</span>
          <StudioSelect
            :model-value="el.fontFamily"
            :options="fontFamilyOptions"
            trigger-class="field w-full"
            :aria-label="t('storyflow.inspector.fontFamily')"
            @update:model-value="
              store.patchTextSelected({ fontFamily: $event as typeof el.fontFamily })
            "
          />
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.fontSize') }}</span>
          <StudioNumberField
            class="w-full"
            :model-value="el.fontSize"
            :aria-label="t('storyflow.inspector.fontSize')"
            @update:model-value="store.patchTextSelected({ fontSize: $event })"
          />
        </label>
        <ColorField v-model="textColor" :label="t('storyflow.inspector.color')" :show-swatches="false" />
      </SettingsAccordion>

      <SettingsAccordion v-else-if="el.kind === 'shape'" :title="t('storyflow.timeline.shapeClip')" :open="true">
        <ColorField v-model="shapeFill" :label="t('storyflow.inspector.fill')" :show-swatches="false" />
        <ColorField v-model="shapeStroke" :label="t('storyflow.inspector.stroke')" :show-swatches="false" />
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.strokeWidth') }}</span>
          <StudioNumberField
            class="w-full"
            :model-value="el.strokeWidth"
            :min="0"
            :aria-label="t('storyflow.inspector.strokeWidth')"
            @update:model-value="store.patchShapeSelected({ strokeWidth: $event })"
          />
        </label>
      </SettingsAccordion>

      <SettingsAccordion v-else-if="el.kind === 'icon'" :title="t('storyflow.inspector.iconSection')" :open="true">
        <div class="mb-2 flex flex-wrap gap-1">
          <Button
            v-for="cat in STORYFLOW_ICON_CATEGORY_IDS"
            :key="cat"
            type="button"
            size="sm"
            :variant="iconCategory === cat ? 'default' : 'ghost'"
            @click="iconCategory = cat as StoryflowIconCategoryId"
          >
            {{ t(`storyflow.icons.category.${cat}`) }}
          </Button>
        </div>
        <div class="mb-3 grid max-h-40 grid-cols-5 gap-1 overflow-y-auto">
          <Button
            v-for="icon in iconPickerIcons"
            :key="icon.id"
            type="button"
            :variant="el.iconId === icon.id ? 'default' : 'ghost'"
            class="h-auto min-h-0 p-1.5"
            @click="store.patchIconSelected({ iconId: icon.id })"
          >
            <StoryflowBuiltinIconThumb
              :icon-id="icon.id"
              :color="el.color"
              :stroke-width="el.strokeWidth"
              class="size-6"
            />
          </Button>
        </div>
        <ColorField v-model="iconColor" :label="t('storyflow.inspector.color')" :show-swatches="false" />
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.inspector.strokeWidth') }}</span>
          <StudioNumberField
            class="w-full"
            :model-value="el.strokeWidth"
            :min="0"
            :max="24"
            @update:model-value="store.patchIconSelected({ strokeWidth: $event })"
          />
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.icons.badgeShape') }}</span>
          <StudioSelect
            :model-value="el.badgeShape"
            :options="badgeShapeOptions"
            trigger-class="field w-full"
            @update:model-value="store.patchIconSelected({ badgeShape: $event as typeof el.badgeShape })"
          />
        </label>
        <ColorField
          v-if="el.badgeShape !== 'none'"
          :model-value="el.badgeFill"
          :label="t('storyflow.icons.badgeFill')"
          :show-swatches="false"
          @update:model-value="store.patchIconSelected({ badgeFill: $event })"
        />
        <label v-if="el.badgeShape !== 'none'" class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.icons.badgePadding') }}</span>
          <StudioNumberField
            class="w-full"
            :model-value="el.badgePadding"
            :min="0"
            :max="48"
            @update:model-value="store.patchIconSelected({ badgePadding: $event })"
          />
        </label>
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.icons.shadow') }}</span>
          <ToggleSwitch
            :model-value="el.shadow.enabled"
            @update:model-value="store.patchIconSelected({ shadow: { ...el.shadow, enabled: $event } })"
          />
        </label>
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.icons.drawReveal') }}</span>
          <ToggleSwitch
            :model-value="el.drawReveal"
            @update:model-value="store.patchIconSelected({ drawReveal: $event })"
          />
        </label>
      </SettingsAccordion>

      <SettingsAccordion v-else-if="el.kind === 'chart'" :title="t('storyflow.inspector.chartSection')" :open="true">
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.charts.chartType') }}</span>
          <StudioSelect
            :model-value="el.chartKind"
            :options="chartKindOptions"
            trigger-class="field w-full"
            @update:model-value="store.patchChartSelected({ chartKind: $event as StoryflowChartKind })"
          />
        </label>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.charts.title') }}</span>
          <StudioInput
            class="w-full"
            :model-value="el.title"
            maxlength="120"
            @update:model-value="store.patchChartSelected({ title: String($event) })"
          />
        </label>
        <div class="space-y-2">
          <span class="section-label block">{{ t('storyflow.charts.dataTable') }}</span>
          <div
            v-for="(row, index) in el.data"
            :key="index"
            class="grid grid-cols-[1fr_72px_72px_32px] items-center gap-1"
          >
            <StudioInput
              :model-value="row.label"
              @update:model-value="patchChartDataRow(index, { label: String($event) })"
            />
            <StudioNumberField
              :model-value="row.value"
              :min="0"
              @update:model-value="patchChartDataRow(index, { value: $event })"
            />
            <input
              type="color"
              class="h-8 w-full cursor-pointer rounded border border-line bg-inset"
              :value="row.color ?? el.palette[index % el.palette.length]"
              @input="patchChartDataRow(index, { color: ($event.target as HTMLInputElement).value })"
            />
            <Button type="button" variant="ghost" size="sm" @click="removeChartRow(index)">×</Button>
          </div>
          <Button type="button" variant="outline" size="sm" @click="addChartRow">{{ t('storyflow.charts.addRow') }}</Button>
        </div>
        <div class="flex flex-wrap gap-1 pt-2">
          <Button
            v-for="(palette, index) in STORYFLOW_CHART_PALETTE_PRESETS"
            :key="index"
            type="button"
            variant="ghost"
            size="sm"
            class="h-7 gap-1 px-2"
            @click="applyPalette(palette)"
          >
            <span
              v-for="color in palette.slice(0, 4)"
              :key="color"
              class="size-3 rounded-full"
              :style="{ backgroundColor: color }"
            />
          </Button>
        </div>
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.charts.showLabels') }}</span>
          <ToggleSwitch :model-value="el.showLabels" @update:model-value="store.patchChartSelected({ showLabels: $event })" />
        </label>
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.charts.showGrid') }}</span>
          <ToggleSwitch :model-value="el.showGrid" @update:model-value="store.patchChartSelected({ showGrid: $event })" />
        </label>
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.charts.animateReveal') }}</span>
          <ToggleSwitch
            :model-value="el.animateReveal"
            @update:model-value="store.patchChartSelected({ animateReveal: $event })"
          />
        </label>
      </SettingsAccordion>

      <StoryflowAnimationFields />
    </template>
  </div>
</template>