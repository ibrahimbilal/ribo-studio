<script setup lang="ts">
import {
  buildAnimalCatalogStyleTabs,
  filterAnimalCatalogItemsByStyleGroup,
  filterAnimalCatalogPickerItems,
} from '@shared/storyflowAnimalCatalogGroups'
import type { StoryflowCatalogVisualListItem, StoryflowCharactersCatalogGroup } from '@shared/storyflowCatalog'
import { computed, onMounted, ref, watch } from 'vue'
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
  animalCatalogPickerTileLabel,
  animalPreviewUrl,
  catalogAnimalPoseLabelFallback,
  filterAnimalCatalogPickerRows,
} from '../../lib/storyflowAnimalCatalogSearch'
import {
  getLastAnimalCatalogStyleTab,
  setLastAnimalCatalogStyleTab,
} from '../../lib/storyflowAnimalCatalogStyleTabSession'
import { fetchStoryflowCatalog } from '../../lib/storyflowCatalogApi'
import {
  scrollActiveStoryflowCatalogStyleTab,
  STORYFLOW_CATALOG_STYLE_TABS_LIST_CLASS,
  STORYFLOW_CATALOG_STYLE_TABS_TRIGGER_CLASS,
} from '../../lib/storyflowCatalogStyleTabUi'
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
const styleTabsListRef = ref<unknown>(null)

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

const styleGroupPool = computed(() => {
  if (showStyleGroupTabs.value && styleGroupTab.value) {
    return filterAnimalCatalogItemsByStyleGroup(objectItems.value, styleGroupTab.value)
  }
  return pickerObjectItems.value
})

const animalPickerTiles = computed(() =>
  filterAnimalCatalogPickerRows(styleGroupPool.value, objectSearch.value, catalogPoseLabel),
)

function pickerTileLabel(row: StoryflowCatalogVisualListItem): string {
  return animalCatalogPickerTileLabel(row, animalPickerTiles.value, catalogPoseLabel)
}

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

function scrollActiveStyleTabIntoView(): void {
  void scrollActiveStoryflowCatalogStyleTab(styleTabsListRef.value)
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
  <div v-if="showStyleGroupTabs" class="mb-2 min-w-0 shrink-0 overflow-hidden">
    <Tabs v-model="styleGroupTab" class="min-w-0 gap-0">
      <TabsList ref="styleTabsListRef" variant="line" :class="STORYFLOW_CATALOG_STYLE_TABS_LIST_CLASS">
        <TabsTrigger
          v-for="tab in animalStyleTabs"
          :key="tab.id"
          :value="tab.id"
          :class="STORYFLOW_CATALOG_STYLE_TABS_TRIGGER_CLASS"
        >
          {{ tab.label }}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  </div>
  <div class="max-h-64 min-h-0 overflow-y-auto">
    <p v-if="objectCatalogLoaded && !animalPickerTiles.length" class="py-4 text-center text-sm text-zinc-500">
      {{ t('storyflow.objects.catalogEmpty') }}
    </p>
    <div class="grid grid-cols-4 gap-2">
      <Button
        v-for="row in animalPickerTiles"
        :key="row.id"
        type="button"
        variant="ghost"
        class="h-auto min-h-0 flex flex-col gap-1 px-0 pb-2 text-center text-xs"
        @click="pickObjectCatalog(row)"
      >
        <img
          v-if="animalPreviewUrl(row)"
          :src="animalPreviewUrl(row)"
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
        <span class="truncate leading-tight text-zinc-400">{{ pickerTileLabel(row) }}</span>
      </Button>
    </div>
  </div>
</template>