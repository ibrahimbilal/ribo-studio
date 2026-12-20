<script setup lang="ts">
import { ANCHORS, maxBadgeMarginPx, type FixedAnchor } from '@shared/thumbnailLayout'
import { DURATION_BADGE_OPTIONS, RESOLUTION_BADGE_OPTIONS } from '@shared/thumbnailBadges'
import type { BadgeId } from '@shared/thumbnailProject'
import { Button } from '@/components/shadcn/button'
import {
  SquareArrowDown02,
  SquareArrowDownLeft,
  SquareArrowDownRight,
  SquareDot,
  SquareArrowLeft02,
  SquareArrowRight02,
  SquareArrowUp02,
  SquareArrowUpLeft,
  SquareArrowUpRight02,
  Undo2,
} from '@/lib/riboIcons'
import type { Component } from 'vue'
import { computed } from 'vue'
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

const ANCHOR_LABEL_KEYS: Record<string, MessageKey> = {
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

const ANCHOR_ICONS: Record<FixedAnchor, Component> = {
  'top-left': SquareArrowUpLeft,
  'top-center': SquareArrowUp02,
  'top-right': SquareArrowUpRight02,
  'middle-left': SquareArrowLeft02,
  center: SquareDot,
  'middle-right': SquareArrowRight02,
  'bottom-left': SquareArrowDownLeft,
  'bottom-center': SquareArrowDown02,
  'bottom-right': SquareArrowDownRight,
}

const anchorGridItems = ANCHORS.map((anchor) => ({
  id: anchor.id,
  labelKey: ANCHOR_LABEL_KEYS[anchor.id],
  icon: ANCHOR_ICONS[anchor.id],
}))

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
          <div class="block">
            <p class="mb-2 text-xs text-zinc-500">{{ t('thumbnail.settings.position') }}</p>
            <div class="grid grid-cols-3 gap-2 max-w-max mx-auto">
              <Button
                v-for="item in anchorGridItems"
                :key="item.id"
                size="icon-lg"
                :variant="badge.anchor === item.id && !badge.deliberate ? 'default' : 'ghost'"
                type="button"
                :aria-label="item.labelKey ? t(item.labelKey) : item.id"
                :title="item.labelKey ? t(item.labelKey) : item.id"
                @click="store.place(badgeId, item.id)"
              >
                <component :is="item.icon" class="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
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