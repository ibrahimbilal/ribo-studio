<script setup lang="ts">
import { maxBadgeMarginPx, type FixedAnchor } from '@shared/thumbnailLayout'
import {
  storyflowContentAlignFromCell,
  storyflowContentAlignToCell,
  type StoryflowContentAlignCell,
} from '@shared/storyflowLayout'
import { DURATION_BADGE_OPTIONS, RESOLUTION_BADGE_OPTIONS } from '@shared/thumbnailBadges'
import type { BadgeId } from '@shared/thumbnailProject'
import { Button } from '@/components/shadcn/button'
import { Undo2 } from '@/lib/riboIcons'
import { computed } from 'vue'
import AppContentPositionGrid from '../../../components/studio/AppContentPositionGrid.vue'
import SettingsAccordion from '../../../components/SettingsAccordion.vue'
import SliderField from '../../../components/SliderField.vue'
import StudioSelect from '../../../components/studio/StudioSelect.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { useI18n, type MessageKey } from '../../../i18n'
import { useThumbnailStore } from '../stores/thumbnail'

const props = defineProps<{
  badgeId: BadgeId
  title: string
}>()

const store = useThumbnailStore()
const { t } = useI18n()

const badge = computed(() => store.doc[props.badgeId])

const labelOptions = computed(() =>
  props.badgeId === 'resolution' ? RESOLUTION_BADGE_OPTIONS : DURATION_BADGE_OPTIONS,
)

const textFieldLabel = computed(() =>
  props.badgeId === 'resolution' ? t('thumbnail.settings.resolution') : t('thumbnail.settings.duration'),
)

const marginMaxPx = computed(() => maxBadgeMarginPx(store.doc.export.width, store.doc.export.height))

const CELL_LABEL_KEYS: Record<StoryflowContentAlignCell, MessageKey> = {
  'top-left': 'thumbnail.anchors.topLeft',
  'top-center': 'thumbnail.anchors.topCenter',
  'top-right': 'thumbnail.anchors.topRight',
  'middle-left': 'thumbnail.anchors.middleLeft',
  center: 'thumbnail.anchors.center',
  'middle-right': 'thumbnail.anchors.middleRight',
  'bottom-left': 'thumbnail.anchors.bottomLeft',
  'bottom-center': 'thumbnail.anchors.bottomCenter',
  'bottom-right': 'thumbnail.anchors.bottomRight',
}

const anchorAlign = computed(() => {
  const anchor = badge.value.anchor
  if (anchor === 'free') {
    return storyflowContentAlignFromCell('top-left')
  }
  return storyflowContentAlignFromCell(anchor as StoryflowContentAlignCell)
})

function cellAriaLabel(cell: StoryflowContentAlignCell): string {
  return t(CELL_LABEL_KEYS[cell])
}

function onAnchorAlignH(alignH: (typeof anchorAlign.value)['alignH']): void {
  if (badge.value.deliberate) return
  const cell = storyflowContentAlignToCell(alignH, anchorAlign.value.alignV)
  store.place(props.badgeId, cell as FixedAnchor)
}

function onAnchorAlignV(alignV: (typeof anchorAlign.value)['alignV']): void {
  if (badge.value.deliberate) return
  const cell = storyflowContentAlignToCell(anchorAlign.value.alignH, alignV)
  store.place(props.badgeId, cell as FixedAnchor)
}

const badgeTextOptions = computed(() =>
  labelOptions.value.map((option) => ({ value: option.label, label: option.label })),
)

function onLabelChange(value: string): void {
  store.setBadgeText(props.badgeId, value)
}
</script>

<template>
  <SettingsAccordion :title="title" :open="true">
    <div class="flex items-center justify-between gap-3">
      <span class="text-sm">{{ t('thumbnail.settings.showBadge') }}</span>
      <ToggleSwitch
        :model-value="badge.enabled"
        :aria-label="t('thumbnail.settings.showBadgeAria', { section: title })"
        @update:model-value="store.setBadgeEnabled(badgeId, $event)"
      />
    </div>
    <div class="settings-reveal" :class="{ 'is-open': badge.enabled }" :inert="!badge.enabled">
      <div class="settings-reveal__inner">
        <div class="space-y-3 pt-3">
          <label class="block text-xs text-zinc-500">
            {{ textFieldLabel }}
            <StudioSelect
              :model-value="badge.text"
              :options="badgeTextOptions"
              trigger-class="field mt-1 w-full"
              :aria-label="textFieldLabel"
              @update:model-value="onLabelChange"
            />
          </label>
          <AppContentPositionGrid
            :label="t('thumbnail.settings.position')"
            :align-h="anchorAlign.alignH"
            :align-v="anchorAlign.alignV"
            :cell-aria-label="cellAriaLabel"
            @update:align-h="onAnchorAlignH"
            @update:align-v="onAnchorAlignV"
          />
          <SliderField
            v-if="!badge.deliberate"
            :label="t('thumbnail.settings.distanceFromEdges')"
            :model-value="Math.round(badge.margin)"
            :min="0"
            :max="marginMaxPx"
            suffix="px"
            @update:model-value="store.setMargin(badgeId, $event)"
          />
          <SliderField
            :label="badge.deliberate ? t('thumbnail.settings.horizontalPosition') : t('thumbnail.settings.horizontalOffset')"
            :model-value="Math.round((badge.deliberate ? badge.x : badge.offsetX) * 100)"
            :min="badge.deliberate ? 0 : -45"
            :max="badge.deliberate ? 100 : 45"
            suffix="%"
            @update:model-value="store.setHorizontal(badgeId, $event / 100)"
          />
          <SliderField
            :label="badge.deliberate ? t('thumbnail.settings.verticalPosition') : t('thumbnail.settings.verticalOffset')"
            :model-value="Math.round((badge.deliberate ? badge.y : badge.offsetY) * 100)"
            :min="badge.deliberate ? 0 : -45"
            :max="badge.deliberate ? 100 : 45"
            suffix="%"
            @update:model-value="store.setVertical(badgeId, $event / 100)"
          />
          <Button variant="secondary" size="lg" type="button" @click="store.resetPosition(badgeId)">
            <Undo2 class="size-4" aria-hidden="true" />
            {{ t('thumbnail.settings.resetPosition') }}
          </Button>
        </div>
      </div>
    </div>
  </SettingsAccordion>
</template>