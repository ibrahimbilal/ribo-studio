<script setup lang="ts">
import {
  buildAnimalCatalogStyleTabs,
  filterAnimalCatalogItemsByStyleGroup,
  filterAnimalCatalogPickerItems,
} from '@shared/storyflowAnimalCatalogGroups'
import type { StoryflowCatalogVisualListItem, StoryflowCharactersCatalogGroup } from '@shared/storyflowCatalog'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/shadcn/button'
import { Input } from '@/components/shadcn/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/shadcn/tabs'
import FileDropZone from '../../../../components/FileDropZone.vue'
import { useI18n, type MessageKey } from '../../../../i18n'
import {
  applyDevAnimalStyleGroupTabFixture,
  devAnimalCatalogGroupsFixture,
} from '../../lib/storyflowAnimalCatalogDevFixture'
import {
  animalCatalogGroupKey,
  animalPreviewUrl,
  catalogAnimalPoseLabelFallback,
  groupAnimalCatalogRows,
} from '../../lib/storyflowAnimalCatalogSearch'
import {
  getLastAnimalCatalogStyleTab,
  setLastAnimalCatalogStyleTab,
} from '../../lib/storyflowAnimalCatalogStyleTabSession'
import { fetchStoryflowCatalog } from '../../lib/storyflowCatalogApi'
import { STORYFLOW_IMAGE_UPLOAD_ACCEPT } from '../../lib/storyflowAssetUploadAccept'
import { useStoryflowStore } from '../../stores/storyflow'

const props = defineProps<{ active?: boolean }>()
const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

const uploading = ref(false)
const objectItems = ref<StoryflowCatalogVisualListItem[]>([])
const animalCatalogGroups = ref<StoryflowCharactersCatalogGroup[]>([])
const objectCatalogLoaded = ref(false)
const objectSearch = ref('')
const styleGroupTab = ref('')
const styleTabsListRef = ref<HTMLElement | null>(null)

const pickerObjectItems = computed(() => filterAnimalCatalogPickerItems(objectItems.value))

const animalStyleTabs = computed(() =>
  buildAnimalCatalogStyleTabs(objectItems.value, animalCatalogGroups.value),
)

const showStyleGroupTabs = computed(() => animalStyleTabs.value.length > 1)

function catalogPoseLabel(pose: string): string {
  const key = `storyflow.objects.pose.${pose}` as MessageKey
  const label = t(key)
  return label === key ? catalogAnimalPoseLabelFallback(pose) : label
}

const groupedAnimalViews = computed(() => {
  const pool =
    showStyleGroupTabs.value && styleGroupTab.value
      ? filterAnimalCatalogItemsByStyleGroup(objectItems.value, styleGroupTab.value)
      : pickerObjectItems.value
  return groupAnimalCatalogRows(pool, objectSearch.value, catalogPoseLabel)
})

function syncStyleGroupTab(): void {
  const tabs = animalStyleTabs.value
  const ids = tabs.map((tab) => tab.id)
  if (!ids.length) {
    styleGroupTab.value = ''
    return
  }
  const remembered = getLastAnimalCatalogStyleTab()
  if (remembered && ids.includes(remembered)) {
    styleGroupTab.value = remembered
    return
  }
  if (!ids.includes(styleGroupTab.value)) {
    styleGroupTab.value = ids[0]!
  }
}

async function scrollActiveStyleTabIntoView(): Promise<void> {
  await nextTick()
  const list = styleTabsListRef.value
  if (!list) return
  const active = list.querySelector<HTMLElement>('[data-state="active"]')
  active?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
}

watch(animalStyleTabs, syncStyleGroupTab, { immediate: true })

watch(styleGroupTab, (group) => {
  if (group) setLastAnimalCatalogStyleTab(group)
  void scrollActiveStyleTabIntoView()
})

async function loadObjectsCatalog(): Promise<void> {
  const payload = await fetchStoryflowCatalog('objects')
  if (payload.kind === 'objects') {
    objectItems.value = applyDevAnimalStyleGroupTabFixture(payload.items)
    const useDevGroups =
      import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('storyflowAnimalGroupTabs') === '1'
    animalCatalogGroups.value = useDevGroups ? devAnimalCatalogGroupsFixture() : (payload.groups ?? [])
  }
  objectCatalogLoaded.value = true
  syncStyleGroupTab()
}

watch(
  () => props.active,
  (isActive) => {
    if (isActive && !objectCatalogLoaded.value) void loadObjectsCatalog()
  },
  { immediate: true },
)

function pickObjectCatalog(row: StoryflowCatalogVisualListItem): void {
  store.addObject(row.id)
  emit('close')
}

async function onObjectUpload(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.addObjectFromUpload(file)
    emit('close')
  } finally {
    uploading.value = false
  }
}

function animalGroupListKey(group: (typeof groupedAnimalViews.value)[number]['group']): string {
  return group.rows[0] ? animalCatalogGroupKey(group.rows[0]) : 'animal'
}

onMounted(() => {
  if (props.active && !objectCatalogLoaded.value) void loadObjectsCatalog()
})
</script>

<template>
  <FileDropZone
    class="mb-4"
    :accept="STORYFLOW_IMAGE_UPLOAD_ACCEPT"
    :disabled="uploading"
    :label="t('storyflow.objects.dropUpload')"
    :hint="t('storyflow.assets.imageFormats')"
    @files="onObjectUpload"
  />
  <Input v-model="objectSearch" class="mb-3" :placeholder="t('storyflow.objects.search')" />
  <div v-if="showStyleGroupTabs" class="mb-2 shrink-0">
    <Tabs v-model="styleGroupTab" class="gap-0">
      <TabsList
        ref="styleTabsListRef"
        variant="line"
        class="flex flex-wrap items-start justify-start !h-auto w-full gap-1 overflow-x-auto overflow-y-hidden bg-transparent p-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <TabsTrigger
          v-for="tab in animalStyleTabs"
          :key="tab.id"
          :value="tab.id"
          class="shrink-1 basis-auto grow-0 px-2 text-xs cursor-pointer"
        >
          {{ tab.label }}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  </div>
  <div class="max-h-64 min-h-0 space-y-2 overflow-y-auto">
    <p v-if="objectCatalogLoaded && !groupedAnimalViews.length" class="py-4 text-center text-sm text-zinc-500">
      {{ t('storyflow.objects.catalogEmpty') }}
    </p>
    <div
      v-for="{ group, tiles } in groupedAnimalViews"
      :key="animalGroupListKey(group)"
      class="border-b border-line/60 py-3 last:border-b-0"
    >
      <div class="mb-2 min-w-0 truncate font-medium">
        {{ group.rows[0]?.animalName ?? group.rows[0]?.name }}
      </div>
      <div class="grid grid-cols-4 gap-2">
        <Button
          v-for="tile in tiles"
          :key="`${tile.row?.id ?? animalGroupListKey(group)}-${tile.pose}`"
          type="button"
          variant="ghost"
          class="h-auto min-h-0 flex flex-col gap-1 px-0 pb-2 text-center text-xs"
          :disabled="!tile.row"
          @click="tile.row && pickObjectCatalog(tile.row)"
        >
          <img
            v-if="tile.row && animalPreviewUrl(tile.row)"
            :src="animalPreviewUrl(tile.row)"
            alt=""
            class="aspect-square w-full object-contain"
            draggable="false"
          />
          <span
            v-else
            class="flex aspect-square w-full items-center justify-center rounded bg-zinc-800/80 text-zinc-600"
            aria-hidden="true"
          >
            —
          </span>
          <span class="truncate leading-tight text-zinc-400">{{ catalogPoseLabel(tile.pose) }}</span>
        </Button>
      </div>
    </div>
  </div>
</template>