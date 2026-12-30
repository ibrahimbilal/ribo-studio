<script setup lang="ts">
import {
  buildCharacterCatalogStyleTabs,
  filterCharacterCatalogItemsByStyleGroup,
  filterCharacterCatalogPickerItems,
} from '@shared/storyflowCharacterCatalogGroups'
import type {
  StoryflowCatalogVisualListItem,
  StoryflowCharactersCatalogGroup,
} from '@shared/storyflowCatalog'
import type { StoryflowCharacterPose } from '@shared/storyflowProject'
import { computed, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/shadcn/button'
import { Input } from '@/components/shadcn/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/shadcn/tabs'
import FileDropZone from '../../../../components/FileDropZone.vue'
import { useI18n, type MessageKey } from '../../../../i18n'
import { applyDevCharacterStyleGroupTabFixture } from '../../lib/storyflowCharacterCatalogDevFixture'
import { fetchStoryflowCatalog } from '../../lib/storyflowCatalogApi'
import {
  characterCatalogPickerTileLabel,
  characterPoseFromRow,
  characterPreviewUrl,
  catalogCharacterPoseLabelFallback,
  filterCharacterCatalogPickerRows,
} from '../../lib/storyflowCharacterCatalogSearch'
import {
  getLastCharacterCatalogStyleTab,
  setLastCharacterCatalogStyleTab,
} from '../../lib/storyflowCharacterCatalogStyleTabSession'
import {
  scrollActiveStoryflowCatalogStyleTab,
  STORYFLOW_CATALOG_PICKER_GRID_CLASS,
  STORYFLOW_CATALOG_PICKER_ROOT_CLASS,
  STORYFLOW_CATALOG_PICKER_SEARCH_CLASS,
  STORYFLOW_CATALOG_PICKER_TILE_BUTTON_CLASS,
  STORYFLOW_CATALOG_PICKER_TILE_IMAGE_CLASS,
  STORYFLOW_CATALOG_PICKER_TILE_LABEL_CLASS,
  STORYFLOW_CATALOG_PICKER_TILE_SCROLL_CLASS,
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
const characterItems = ref<StoryflowCatalogVisualListItem[]>([])
const characterCatalogGroups = ref<StoryflowCharactersCatalogGroup[]>([])
const charactersCatalogLoaded = ref(false)
const characterSearch = ref('')
const styleGroupTab = ref('')
const styleTabsListRef = ref<unknown>(null)

const pickerCharacterItems = computed(() => filterCharacterCatalogPickerItems(characterItems.value))

const characterStyleTabs = computed(() =>
  buildCharacterCatalogStyleTabs(characterItems.value, characterCatalogGroups.value),
)

const showStyleGroupTabs = computed(() => characterStyleTabs.value.length > 1)

function catalogPoseLabel(pose: string): string {
  const key = `storyflow.characters.pose.${pose}` as MessageKey
  const label = t(key)
  return label === key ? catalogCharacterPoseLabelFallback(pose) : label
}

const styleGroupPool = computed(() => {
  if (showStyleGroupTabs.value && styleGroupTab.value) {
    return filterCharacterCatalogItemsByStyleGroup(characterItems.value, styleGroupTab.value)
  }
  return pickerCharacterItems.value
})

const characterPickerTiles = computed(() =>
  filterCharacterCatalogPickerRows(styleGroupPool.value, characterSearch.value, catalogPoseLabel),
)

function pickerTileLabel(row: StoryflowCatalogVisualListItem): string {
  return characterCatalogPickerTileLabel(row, characterPickerTiles.value, catalogPoseLabel)
}

function syncStyleGroupTab(): void {
  const tabs = characterStyleTabs.value
  const ids = tabs.map((tab) => tab.id)
  if (!ids.length) {
    styleGroupTab.value = ''
    return
  }
  const remembered = getLastCharacterCatalogStyleTab()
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

watch(characterStyleTabs, syncStyleGroupTab, { immediate: true })

watch(styleGroupTab, (group) => {
  if (group) setLastCharacterCatalogStyleTab(group)
  void scrollActiveStyleTabIntoView()
})

async function loadCharactersCatalog(): Promise<void> {
  const payload = await fetchStoryflowCatalog('characters')
  if (payload.kind === 'characters') {
    characterItems.value = applyDevCharacterStyleGroupTabFixture(payload.items)
    characterCatalogGroups.value = payload.groups ?? []
  }
  charactersCatalogLoaded.value = true
  syncStyleGroupTab()
}

watch(
  () => props.active,
  (isActive) => {
    if (isActive && !charactersCatalogLoaded.value) void loadCharactersCatalog()
  },
  { immediate: true },
)

function pickCharacterCatalog(row: StoryflowCatalogVisualListItem): void {
  const accent = row.defaultAccent ?? '#3b82f6'
  const poseId = characterPoseFromRow(row)
  store.addCharacter(row.id, accent, poseId as StoryflowCharacterPose)
  emit('close')
}

async function onCharacterUpload(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.addCharacterFromUpload(file)
    emit('close')
  } finally {
    uploading.value = false
  }
}

onMounted(() => {
  if (props.active && !charactersCatalogLoaded.value) void loadCharactersCatalog()
})
</script>

<template>
  <div :class="STORYFLOW_CATALOG_PICKER_ROOT_CLASS">
  <FileDropZone
    class="mb-4 min-w-0 max-w-full"
    :accept="STORYFLOW_IMAGE_UPLOAD_ACCEPT"
    :disabled="uploading"
    :label="t('storyflow.characters.dropUpload')"
    :hint="t('storyflow.assets.imageFormats')"
    @files="onCharacterUpload"
  />
  <Input
    v-model="characterSearch"
    :class="STORYFLOW_CATALOG_PICKER_SEARCH_CLASS"
    :placeholder="t('storyflow.characters.search')"
  />
  <div v-if="showStyleGroupTabs" class="mb-2 min-w-0 shrink-0 overflow-hidden">
    <Tabs v-model="styleGroupTab" class="min-w-0 gap-0">
      <TabsList ref="styleTabsListRef" variant="line" :class="STORYFLOW_CATALOG_STYLE_TABS_LIST_CLASS">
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
  <div :class="STORYFLOW_CATALOG_PICKER_TILE_SCROLL_CLASS">
    <p v-if="charactersCatalogLoaded && !characterPickerTiles.length" class="py-4 text-center text-sm text-zinc-500">
      {{ t('storyflow.characters.catalogEmpty') }}
    </p>
    <div :class="STORYFLOW_CATALOG_PICKER_GRID_CLASS">
      <Button
        v-for="row in characterPickerTiles"
        :key="row.id"
        type="button"
        variant="ghost"
        :class="STORYFLOW_CATALOG_PICKER_TILE_BUTTON_CLASS"
        @click="pickCharacterCatalog(row)"
      >
        <img
          v-if="characterPreviewUrl(row)"
          :src="characterPreviewUrl(row)"
          alt=""
          :class="STORYFLOW_CATALOG_PICKER_TILE_IMAGE_CLASS"
          draggable="false"
        />
        <span
          v-else
          class="flex aspect-square w-full max-w-full items-center justify-center rounded bg-zinc-800/80 text-zinc-600"
          aria-hidden="true"
        >
          —
        </span>
        <span :class="STORYFLOW_CATALOG_PICKER_TILE_LABEL_CLASS">{{ pickerTileLabel(row) }}</span>
      </Button>
    </div>
  </div>
  </div>
</template>