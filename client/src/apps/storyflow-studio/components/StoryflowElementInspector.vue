<script setup lang="ts">
import {
  STORYFLOW_CHARACTER_POSES,
  STORYFLOW_CHART_KINDS,
  STORYFLOW_FONT_FAMILIES,
  STORYFLOW_ICON_BADGE_SHAPES,
  type StoryflowChartDatum,
  type StoryflowChartElement,
  type StoryflowChartKind,
  type StoryflowCharacterPose,
  STORYFLOW_EFFECT_BLEND_MODES,
  type StoryflowEffectBlendMode,
  type StoryflowEffectKind,
} from '@shared/storyflowProject'
import { isStoryflowAtmosphericEffectKind, STORYFLOW_EFFECT_COLOR_SWATCHES } from '@shared/storyflowEffectPresets'
import { buildAnimalCatalogStyleTabs } from '@shared/storyflowAnimalCatalogGroups'
import {
  buildCharacterCatalogStyleTabs,
  filterCharacterCatalogPickerItems,
} from '@shared/storyflowCharacterCatalogGroups'
import type {
  StoryflowCatalogVisualListItem,
  StoryflowCharactersCatalogGroup,
  StoryflowPhotyCharacterDefinition,
} from '@shared/storyflowCatalog'
import {
  buildCharacterCatalogSwitcherEntries,
  catalogInspectorSwapUsesStyleTabs,
  defaultCatalogInspectorStyleTab,
  filterCatalogInspectorSwapRows,
  type StoryflowCharacterSwitcherEntry,
} from '@shared/storyflowCatalogInspectorSwap'
import {
  storyflowCatalogItemSupportsAccentRecolor,
  storyflowObjectAccentColorForCatalogItem,
} from '@shared/storyflowCatalogAccent'
import { computed, onMounted, ref, watch } from 'vue'
import StudioInput from '../../../components/studio/StudioInput.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { Button } from '@/components/shadcn/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/shadcn/tabs'
import {
  STORYFLOW_BUILTIN_ICONS,
  STORYFLOW_ICON_CATEGORY_IDS,
  type StoryflowIconCategoryId,
} from '../lib/storyflowBuiltinIcons'
import {
  STORYFLOW_CHART_PALETTE_PRESETS,
  storyflowProgressChartHeight,
} from '../lib/storyflowChartStarters'
import ColorField from '../../../components/ColorField.vue'
import ColorInput from '../../../components/ColorInput.vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import SliderField from '../../../components/SliderField.vue'
import StudioTextarea from '../../../components/studio/StudioTextarea.vue'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import { PanelsTopLeft, Trash2, Plus } from '@/lib/riboIcons'
import StoryflowBuiltinIconThumb from './StoryflowBuiltinIconThumb.vue'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'
import { fetchStoryflowCatalog } from '../lib/storyflowCatalogApi'
import { STORYFLOW_EFFECT_ADD_KINDS } from '../lib/storyflowEffectKinds'
import {
  loadStoryflowCharacterVisual,
  objectOutlineActive,
  resolveCharacterCatalogItem,
  resolveObjectCatalogItem,
} from '../lib/storyflowCatalogVisual'
import StoryflowAnimationFields from './StoryflowAnimationFields.vue'
import {
  scrollActiveStoryflowCatalogStyleTab,
  STORYFLOW_CATALOG_STYLE_TABS_LIST_CLASS,
  STORYFLOW_CATALOG_STYLE_TABS_TRIGGER_CLASS,
} from '../lib/storyflowCatalogStyleTabUi'
import StoryflowContentPositionFields from './StoryflowContentPositionFields.vue'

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
const iconCategoryOptions = computed(() =>
  STORYFLOW_ICON_CATEGORY_IDS.map((cat) => ({
    value: cat,
    label: t(`storyflow.icons.category.${cat}`),
  })),
)
const iconPickerIcons = computed(() =>
  STORYFLOW_BUILTIN_ICONS.filter((item) => item.category === iconCategory.value),
)

const contentAlignElement = computed(() => {
  const selected = el.value
  if (!selected) return null
  if (
    selected.kind === 'icon' ||
    selected.kind === 'image' ||
    selected.kind === 'video' ||
    selected.kind === 'character' ||
    selected.kind === 'object'
  ) {
    return selected
  }
  return null
})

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

function patchProgressChartHeightForRows(rowCount: number): Pick<StoryflowChartElement, 'height'> | undefined {
  if (el.value?.kind !== 'chart' || el.value.chartKind !== 'progress') return undefined
  const nextHeight = storyflowProgressChartHeight(rowCount)
  return el.value.height < nextHeight ? { height: nextHeight } : undefined
}

function addChartRow(): void {
  if (el.value?.kind !== 'chart' || el.value.data.length >= 32) return
  const nextData = [...el.value.data, { label: `Item ${el.value.data.length + 1}`, value: 10 }]
  store.patchChartSelected({
    data: nextData,
    ...patchProgressChartHeightForRows(nextData.length),
  })
}

function removeChartRow(index: number): void {
  if (el.value?.kind !== 'chart' || el.value.data.length <= 1) return
  const nextData = el.value.data.filter((_, i) => i !== index)
  store.patchChartSelected({
    data: nextData,
    ...patchProgressChartHeightForRows(nextData.length),
  })
}

function applyPalette(palette: string[]): void {
  store.patchChartSelected({ palette: [...palette] })
}

const effectKindOptions = computed(() =>
  STORYFLOW_EFFECT_ADD_KINDS.map((kind) => ({ value: kind, label: t(`storyflow.effects.kind.${kind}`) })),
)

const effectColor = computed({
  get: () => (el.value?.kind === 'effect' ? el.value.color : '#fbbf24'),
  set: (value: string) => store.patchEffectSelected({ color: value }),
})

const effectBlendOptions = computed(() =>
  STORYFLOW_EFFECT_BLEND_MODES.map((mode) => ({ value: mode, label: t(`storyflow.effects.blendMode.${mode}`) })),
)

const effectAtmospheric = computed(() => el.value?.kind === 'effect' && isStoryflowAtmosphericEffectKind(el.value.effectKind))

function onEffectKindChange(kind: StoryflowEffectKind): void {
  if (isStoryflowAtmosphericEffectKind(kind)) {
    store.applyEffectKindPreset(kind)
  } else {
    store.patchEffectSelected({ effectKind: kind })
  }
}

const characterCatalogItems = ref<StoryflowCatalogVisualListItem[]>([])
const characterCatalogDefs = ref<StoryflowPhotyCharacterDefinition[]>([])
const characterCatalogUnavailable = ref(false)
const objectCatalogItems = ref<StoryflowCatalogVisualListItem[]>([])
const objectCatalogGroups = ref<StoryflowCharactersCatalogGroup[]>([])
const characterCatalogGroups = ref<StoryflowCharactersCatalogGroup[]>([])
const objectInspectorStyleGroup = ref('')
const characterInspectorStyleGroup = ref('')
const objectInspectorTabsListRef = ref<unknown>(null)
const characterInspectorTabsListRef = ref<unknown>(null)

function scrollObjectInspectorStyleTab(): void {
  void scrollActiveStoryflowCatalogStyleTab(objectInspectorTabsListRef.value)
}

function scrollCharacterInspectorStyleTab(): void {
  void scrollActiveStoryflowCatalogStyleTab(characterInspectorTabsListRef.value)
}

const characterPickerCatalogItems = computed(() => filterCharacterCatalogPickerItems(characterCatalogItems.value))

watch(
  () => el.value?.kind,
  (kind) => {
    if (kind === 'character' && !characterCatalogItems.value.length) {
      void fetchStoryflowCatalog('characters').then((payload) => {
        if (payload.kind === 'characters') {
          characterCatalogItems.value = payload.items
          characterCatalogDefs.value = payload.characters ?? []
          characterCatalogGroups.value = payload.groups ?? []
        }
      })
    }
    if (kind === 'object' && !objectCatalogItems.value.length) {
      void fetchStoryflowCatalog('objects').then((payload) => {
        if (payload.kind === 'objects') {
          objectCatalogItems.value = payload.items
          objectCatalogGroups.value = payload.groups ?? []
        }
      })
    }
  },
  { immediate: true },
)

const characterPoseOptions = computed(() => {
  if (el.value?.kind !== 'character' || !el.value.catalogId) {
    return STORYFLOW_CHARACTER_POSES.map((pose) => ({ value: pose, label: t(`storyflow.characters.pose.${pose}`) }))
  }
  const item = resolveCharacterCatalogItem(characterCatalogItems.value, el.value)
  const characterId = item?.characterId ?? item?.id
  const def = characterCatalogDefs.value.find((row) => row.id === characterId)
  const poses = def?.poses?.length ? def.poses : [...STORYFLOW_CHARACTER_POSES]
  return poses.map((pose) => ({
    value: pose as StoryflowCharacterPose,
    label: t(`storyflow.characters.pose.${pose as StoryflowCharacterPose}`),
  }))
})

const characterAccent = computed({
  get: () => (el.value?.kind === 'character' ? el.value.accentColor : '#3b82f6'),
  set: (value: string) => store.patchCharacterSelected({ accentColor: value }),
})

const selectedObjectCatalogItem = computed(() => {
  if (el.value?.kind !== 'object' || !el.value.catalogId) return null
  return resolveObjectCatalogItem(objectCatalogItems.value, el.value.catalogId)
})

const objectAccentRecolorSupported = computed(() =>
  storyflowCatalogItemSupportsAccentRecolor(selectedObjectCatalogItem.value),
)

const objectAccent = computed({
  get: () => {
    if (el.value?.kind !== 'object') return '#3b82f6'
    const resolved =
      storyflowObjectAccentColorForCatalogItem(el.value.accentColor, selectedObjectCatalogItem.value) ??
      el.value.accentColor
    return resolved ?? '#3b82f6'
  },
  set: (value: string) => store.patchObjectSelected({ accentColor: value }),
})

const objectOutlineEnabled = computed({
  get: () => (el.value?.kind === 'object' ? objectOutlineActive(el.value.outlineColor) : false),
  set: (enabled: boolean) => {
    if (el.value?.kind !== 'object') return
    store.patchObjectSelected({ outlineColor: enabled ? '#f97316' : '#000000' })
  },
})

const objectOutlineColor = computed({
  get: () => (el.value?.kind === 'object' ? el.value.outlineColor : '#f97316'),
  set: (value: string) => store.patchObjectSelected({ outlineColor: value }),
})

const fitOptions = computed(() => [
  { value: 'contain', label: t('storyflow.objects.fit.contain') },
  { value: 'cover', label: t('storyflow.objects.fit.cover') },
])

const objectStyleTabs = computed(() =>
  buildAnimalCatalogStyleTabs(objectCatalogItems.value, objectCatalogGroups.value),
)

const characterStyleTabs = computed(() =>
  buildCharacterCatalogStyleTabs(characterCatalogItems.value, characterCatalogGroups.value),
)

const objectSwapRows = computed(() => {
  const selected = selectedObjectCatalogItem.value
  if (!catalogInspectorSwapUsesStyleTabs(selected)) {
    return objectCatalogItems.value
  }
  return filterCatalogInspectorSwapRows(
    objectCatalogItems.value,
    objectInspectorStyleGroup.value,
  )
})

const showObjectInspectorStyleTabs = computed(
  () =>
    catalogInspectorSwapUsesStyleTabs(selectedObjectCatalogItem.value) && objectStyleTabs.value.length > 1,
)

const characterRowsForInspectorSwap = computed(() => {
  const selected =
    el.value?.kind === 'character'
      ? resolveCharacterCatalogItem(characterCatalogItems.value, el.value)
      : null
  if (!catalogInspectorSwapUsesStyleTabs(selected)) {
    return characterPickerCatalogItems.value
  }
  return filterCatalogInspectorSwapRows(
    characterCatalogItems.value,
    characterInspectorStyleGroup.value,
  )
})

const characterSwitcherEntries = computed((): StoryflowCharacterSwitcherEntry[] =>
  buildCharacterCatalogSwitcherEntries(
    characterRowsForInspectorSwap.value,
    characterCatalogDefs.value,
    STORYFLOW_CHARACTER_POSES,
  ),
)

const showCharacterInspectorStyleTabs = computed(() => {
  if (el.value?.kind !== 'character') return false
  const selected = resolveCharacterCatalogItem(characterCatalogItems.value, el.value)
  return catalogInspectorSwapUsesStyleTabs(selected) && characterStyleTabs.value.length > 1
})

function syncObjectInspectorStyleGroup(): void {
  if (el.value?.kind !== 'object') return
  const tab = defaultCatalogInspectorStyleTab(
    selectedObjectCatalogItem.value,
    objectStyleTabs.value.map((row) => row.id),
  )
  if (tab) objectInspectorStyleGroup.value = tab
}

function syncCharacterInspectorStyleGroup(): void {
  if (el.value?.kind !== 'character') return
  const selected = resolveCharacterCatalogItem(characterCatalogItems.value, el.value)
  const tab = defaultCatalogInspectorStyleTab(
    selected,
    characterStyleTabs.value.map((row) => row.id),
  )
  if (tab) characterInspectorStyleGroup.value = tab
}

watch([selectedObjectCatalogItem, objectCatalogItems, objectStyleTabs], syncObjectInspectorStyleGroup, {
  immediate: true,
})

watch(
  () =>
    el.value?.kind === 'character'
      ? [el.value.catalogId, characterCatalogItems.value.length, characterStyleTabs.value.length]
      : null,
  () => syncCharacterInspectorStyleGroup(),
  { immediate: true },
)

watch(
  [showObjectInspectorStyleTabs, objectInspectorStyleGroup, () => objectCatalogItems.value.length],
  () => {
    if (!showObjectInspectorStyleTabs.value) return
    void scrollObjectInspectorStyleTab()
  },
  { flush: 'post' },
)

watch(
  [showCharacterInspectorStyleTabs, characterInspectorStyleGroup, () => characterCatalogItems.value.length],
  () => {
    if (!showCharacterInspectorStyleTabs.value) return
    void scrollCharacterInspectorStyleTab()
  },
  { flush: 'post' },
)

onMounted(() => {
  void scrollObjectInspectorStyleTab()
  void scrollCharacterInspectorStyleTab()
})

const characterSwitcherOptions = computed(() =>
  characterSwitcherEntries.value.map((entry) => ({
    value: entry.characterId,
    label: entry.name,
  })),
)

function selectedCharacterId(): string | null {
  if (el.value?.kind !== 'character' || !el.value.catalogId) return null
  const item = resolveCharacterCatalogItem(characterCatalogItems.value, el.value)
  return item?.characterId ?? item?.id ?? null
}

watch(
  () => {
    const current = el.value
    if (current?.kind !== 'character') return null
    return {
      catalogId: current.catalogId,
      assetId: current.assetId,
      pose: current.pose,
      catalogSize: characterCatalogItems.value.length,
    }
  },
  async (snapshot) => {
    if (!snapshot) {
      characterCatalogUnavailable.value = false
      return
    }
    const current = el.value
    if (current?.kind !== 'character') {
      characterCatalogUnavailable.value = false
      return
    }
    if (snapshot.assetId || !snapshot.catalogId) {
      characterCatalogUnavailable.value = false
      return
    }
    const visual = await loadStoryflowCharacterVisual(current, characterCatalogItems.value)
    characterCatalogUnavailable.value = !visual
  },
  { immediate: true },
)

function catalogRowForCharacter(characterId: string, pose: StoryflowCharacterPose): StoryflowCatalogVisualListItem | undefined {
  return characterPickerCatalogItems.value.find(
    (row) =>
      (row.characterId ?? row.id) === characterId &&
      (row.pose === pose || (!row.pose && pose === 'neutral')),
  )
}

function onCharacterPoseChange(pose: StoryflowCharacterPose): void {
  if (el.value?.kind !== 'character') return
  const characterId = selectedCharacterId()
  const row = characterId ? catalogRowForCharacter(characterId, pose) : undefined
  store.patchCharacterSelected({
    pose,
    ...(row ? { catalogId: row.id } : {}),
  })
}

function switchCharacterEntry(entry: StoryflowCharacterSwitcherEntry): void {
  if (el.value?.kind !== 'character') return
  const poses = entry.poses
  let nextPose: StoryflowCharacterPose = el.value.pose
  if (!poses.includes(nextPose)) {
    nextPose = poses.includes('neutral')
      ? 'neutral'
      : ((poses[0] ?? 'neutral') as StoryflowCharacterPose)
  }
  const row = catalogRowForCharacter(entry.characterId, nextPose) ?? characterPickerCatalogItems.value.find(
    (item) => (item.characterId ?? item.id) === entry.characterId,
  )
  if (!row) return
  store.patchCharacterSelected({
    catalogId: row.id,
    pose: nextPose,
    accentColor: entry.defaultAccent,
  })
}

function onCharacterSwitcherChange(characterId: string): void {
  const entry = characterSwitcherEntries.value.find((row) => row.characterId === characterId)
  if (entry) switchCharacterEntry(entry)
}

function switchObjectCatalog(catalogId: string): void {
  const row = objectCatalogItems.value.find((item) => item.id === catalogId)
  const patch: { catalogId: string; assetId?: undefined; accentColor?: string } = {
    catalogId,
    assetId: undefined,
  }
  if (row && storyflowCatalogItemSupportsAccentRecolor(row)) {
    const accent = storyflowObjectAccentColorForCatalogItem(
      el.value?.kind === 'object' ? el.value.accentColor : undefined,
      row,
    )
    if (accent) patch.accentColor = accent
  }
  store.patchObjectSelected(patch)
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
      <div v-if="contentAlignElement" class="space-y-4 border-b border-line px-4 py-4">
        <StoryflowContentPositionFields :element="contentAlignElement" />
      </div>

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
        <label class="mb-2 block">
          <span class="section-label mb-1 block">{{ t('storyflow.icons.categoryFilter') }}</span>
          <StudioSelect
            :model-value="iconCategory"
            :options="iconCategoryOptions"
            trigger-class="field w-full"
            :aria-label="t('storyflow.icons.categoryFilter')"
            @update:model-value="iconCategory = $event as StoryflowIconCategoryId"
          />
        </label>
        <div class="mb-3 grid max-h-40 grid-cols-5 gap-1 overflow-y-auto">
          <Button
            v-for="icon in iconPickerIcons"
            :key="icon.id"
            :variant="el.iconId === icon.id ? 'default' : 'ghost'"
            size="lg"
            type="button"
            class="h-auto min-h-0 p-1.5"
            @click="store.patchIconSelected({ iconId: icon.id })"
          >
            <StoryflowBuiltinIconThumb :icon-id="icon.id" :stroke-width="el.strokeWidth" />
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
          <div class="flex items-center gap-2">
            <StudioInput
              class="min-w-0 flex-1"
              :model-value="el.title"
              maxlength="120"
              @update:model-value="store.patchChartSelected({ title: String($event) })"
            />
            <ColorInput
              :model-value="el.titleColor"
              additive
              :aria-label="t('storyflow.charts.titleColor')"
              @update:model-value="store.patchChartSelected({ titleColor: $event })"
            />
          </div>
        </label>
        <div class="space-y-2">
          <span class="section-label block">{{ t('storyflow.charts.dataTable') }}</span>
          <div
            v-for="(row, index) in el.data"
            :key="index"
            class="grid grid-cols-[1fr_90px_32px_32px] items-center gap-1"
          >
            <StudioInput
              :model-value="row.label"
              class="min-w-auto"
              @update:model-value="patchChartDataRow(index, { label: String($event) })"
            />
            <StudioNumberField
              :model-value="row.value"
              :min="0"
              @update:model-value="patchChartDataRow(index, { value: $event })"
            />
            <ColorInput
              :model-value="row.color ?? el.palette[index % el.palette.length]"
              additive
              :aria-label="`${t('storyflow.inspector.color')} ${row.label}`"
              @update:model-value="patchChartDataRow(index, { color: $event })"
            />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              class="!bg-transparent"
              :aria-label="t('storyflow.inspector.delete')"
              @click="removeChartRow(index)"
            >
              <Trash2 class="size-4" aria-hidden="true" />
            </Button>
          </div>
          <Button type="button" variant="outline" size="sm" @click="addChartRow">
            <Plus class="size-4" aria-hidden="true" />
            {{ t('storyflow.charts.addRow') }}
          </Button>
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

      <SettingsAccordion v-else-if="el.kind === 'effect'" :title="t('storyflow.inspector.effectSection')" :open="true">
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.effects.effectType') }}</span>
          <StudioSelect
            :model-value="el.effectKind"
            :options="effectKindOptions"
            trigger-class="field w-full"
            @update:model-value="onEffectKindChange($event as StoryflowEffectKind)"
          />
        </label>
        <SliderField
          :model-value="Math.round(el.intensity * 100)"
          :label="t('storyflow.effects.intensity')"
          :min="0"
          :max="100"
          :step="1"
          suffix="%"
          @update:model-value="store.patchEffectSelected({ intensity: $event / 100 })"
        />
        <SliderField
          :model-value="el.speed"
          :label="t('storyflow.effects.speed')"
          :min="0.1"
          :max="4"
          :step="0.1"
          @update:model-value="store.patchEffectSelected({ speed: $event })"
        />
        <ColorField v-model="effectColor" :label="t('storyflow.inspector.color')" :show-swatches="false" />
        <div v-if="effectAtmospheric" class="mb-2 flex flex-wrap gap-2">
          <button
            v-for="swatch in STORYFLOW_EFFECT_COLOR_SWATCHES"
            :key="swatch"
            type="button"
            class="size-7 rounded-md border border-zinc-600/80 shadow-sm transition hover:scale-105"
            :style="{ backgroundColor: swatch }"
            :title="swatch"
            @click="store.patchEffectSelected({ color: swatch })"
          />
        </div>
        <SliderField
          :model-value="el.windAngleDeg"
          :label="t('storyflow.effects.windAngle')"
          :min="-60"
          :max="60"
          :step="1"
          :suffix="t('storyflow.effects.degreesSuffix')"
          @update:model-value="store.patchEffectSelected({ windAngleDeg: $event })"
        />
        <SliderField
          :model-value="el.scale"
          :label="t('storyflow.effects.scale')"
          :min="0.4"
          :max="2.5"
          :step="0.05"
          @update:model-value="store.patchEffectSelected({ scale: $event })"
        />
        <SliderField
          :model-value="Math.round(el.softness * 100)"
          :label="t('storyflow.effects.softness')"
          :min="0"
          :max="100"
          :step="1"
          suffix="%"
          @update:model-value="store.patchEffectSelected({ softness: $event / 100 })"
        />
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.effects.blendMode.label') }}</span>
          <StudioSelect
            :model-value="el.blendMode"
            :options="effectBlendOptions"
            trigger-class="field w-full"
            @update:model-value="store.patchEffectSelected({ blendMode: $event as StoryflowEffectBlendMode })"
          />
        </label>
        <SliderField
          v-if="el.effectKind === 'thunder'"
          :model-value="Math.round(el.flashIntensity * 100)"
          :label="t('storyflow.effects.flashIntensity')"
          :min="0"
          :max="100"
          :step="1"
          suffix="%"
          @update:model-value="store.patchEffectSelected({ flashIntensity: $event / 100 })"
        />
        <SliderField
          v-if="el.effectKind === 'thunder'"
          :model-value="el.strikeFrequency"
          :label="t('storyflow.effects.strikeFrequency')"
          :min="0.5"
          :max="24"
          :step="0.5"
          @update:model-value="store.patchEffectSelected({ strikeFrequency: $event })"
        />
        <SliderField
          v-else-if="effectAtmospheric"
          :model-value="Math.round(el.variation * 100)"
          :label="t('storyflow.effects.variation')"
          :min="0"
          :max="100"
          :step="1"
          suffix="%"
          @update:model-value="store.patchEffectSelected({ variation: $event / 100 })"
        />
        <Button variant="secondary" class="w-full" @click="store.regenerateEffectPattern()">
          {{ t('storyflow.effects.regeneratePattern') }}
        </Button>
      </SettingsAccordion>

      <SettingsAccordion
        v-else-if="el.kind === 'character'"
        :title="t('storyflow.inspector.characterSection')"
        :open="true"
      >
        <p v-if="characterCatalogUnavailable" class="mb-2 text-xs text-amber-500/90">
          {{ t('storyflow.characters.missingCatalog') }}
        </p>
        <div v-else-if="characterSwitcherEntries.length" class="mb-2 space-y-2">
          <div v-if="showCharacterInspectorStyleTabs" class="min-w-0 overflow-hidden">
            <Tabs v-model="characterInspectorStyleGroup" class="min-w-0 gap-0">
              <TabsList
                ref="characterInspectorTabsListRef"
                variant="line"
                :class="STORYFLOW_CATALOG_STYLE_TABS_LIST_CLASS"
              >
                <TabsTrigger
                  v-for="tab in characterStyleTabs"
                  :key="tab.id"
                  :value="tab.id"
                  :class="STORYFLOW_CATALOG_STYLE_TABS_TRIGGER_CLASS"
                >
                  {{ tab.label }}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <StudioSelect
            :model-value="selectedCharacterId() ?? ''"
            :options="characterSwitcherOptions"
            trigger-class="field w-full"
            @update:model-value="onCharacterSwitcherChange"
          />
        </div>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.characters.poseLabel') }}</span>
          <StudioSelect
            :model-value="el.pose"
            :options="characterPoseOptions"
            trigger-class="field w-full"
            @update:model-value="onCharacterPoseChange($event as StoryflowCharacterPose)"
          />
        </label>
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.characters.flipX') }}</span>
          <ToggleSwitch :model-value="el.flipX" @update:model-value="store.patchCharacterSelected({ flipX: $event })" />
        </label>
        <ColorField v-model="characterAccent" :label="t('storyflow.characters.accentColor')" :show-swatches="false" />
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.characters.shadow') }}</span>
          <ToggleSwitch
            :model-value="el.shadow.enabled"
            @update:model-value="store.patchCharacterSelected({ shadow: { ...el.shadow, enabled: $event } })"
          />
        </label>
      </SettingsAccordion>

      <SettingsAccordion v-else-if="el.kind === 'object'" :title="t('storyflow.inspector.objectSection')" :open="true">
        <div v-if="el.catalogId && objectSwapRows.length" class="mb-2 space-y-2">
          <div v-if="showObjectInspectorStyleTabs" class="min-w-0 overflow-hidden">
            <Tabs v-model="objectInspectorStyleGroup" class="min-w-0 gap-0">
              <TabsList
                ref="objectInspectorTabsListRef"
                variant="line"
                :class="STORYFLOW_CATALOG_STYLE_TABS_LIST_CLASS"
              >
                <TabsTrigger
                  v-for="tab in objectStyleTabs"
                  :key="tab.id"
                  :value="tab.id"
                  :class="STORYFLOW_CATALOG_STYLE_TABS_TRIGGER_CLASS"
                >
                  {{ tab.label }}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div class="max-h-36 space-y-1 overflow-y-auto">
            <Button
              v-for="row in objectSwapRows"
              :key="row.id"
              type="button"
              size="sm"
              :variant="el.catalogId === row.id ? 'default' : 'ghost'"
              class="w-full justify-start truncate"
              @click="switchObjectCatalog(row.id)"
            >
              {{ row.animalName ?? row.name }}
            </Button>
          </div>
        </div>
        <label class="block">
          <span class="section-label mb-1 block">{{ t('storyflow.objects.fitLabel') }}</span>
          <StudioSelect
            :model-value="el.fit"
            :options="fitOptions"
            trigger-class="field w-full"
            @update:model-value="store.patchObjectSelected({ fit: $event as 'contain' | 'cover' })"
          />
        </label>
        <ColorField
          v-if="objectAccentRecolorSupported"
          v-model="objectAccent"
          :label="t('storyflow.characters.accentColor')"
          :show-swatches="false"
        />
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.objects.flipX') }}</span>
          <ToggleSwitch :model-value="el.flipX" @update:model-value="store.patchObjectSelected({ flipX: $event })" />
        </label>
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.objects.flipY') }}</span>
          <ToggleSwitch :model-value="el.flipY" @update:model-value="store.patchObjectSelected({ flipY: $event })" />
        </label>
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.objects.shadow') }}</span>
          <ToggleSwitch
            :model-value="el.shadow.enabled"
            @update:model-value="store.patchObjectSelected({ shadow: { ...el.shadow, enabled: $event } })"
          />
        </label>
        <label class="flex items-center justify-between gap-3">
          <span>{{ t('storyflow.objects.outline') }}</span>
          <ToggleSwitch v-model="objectOutlineEnabled" />
        </label>
        <ColorField
          v-if="objectOutlineEnabled"
          v-model="objectOutlineColor"
          :label="t('storyflow.objects.outlineColor')"
          :show-swatches="false"
        />
        <Button
          v-if="objectOutlineEnabled"
          type="button"
          variant="ghost"
          size="sm"
          @click="store.patchObjectSelected({ outlineColor: '#000000' })"
        >
          {{ t('storyflow.objects.outlineClear') }}
        </Button>
      </SettingsAccordion>

      <StoryflowAnimationFields />
    </template>
  </div>
</template>