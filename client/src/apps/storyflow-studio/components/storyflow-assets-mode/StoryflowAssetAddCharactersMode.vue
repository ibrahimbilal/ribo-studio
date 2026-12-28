<script setup lang="ts">
import {
  buildCharacterCatalogStyleTabs,
  filterCharacterCatalogItemsByStyleGroup,
  filterCharacterCatalogPickerItems,
} from '@shared/storyflowCharacterCatalogGroups'
import type {
  StoryflowCatalogCharacterStyleGroup,
  StoryflowCatalogVisualListItem,
  StoryflowPhotyCharacterDefinition,
} from '@shared/storyflowCatalog'
import type { StoryflowCharacterPose } from '@shared/storyflowProject'
import { computed, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/shadcn/button'
import { Input } from '@/components/shadcn/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/shadcn/tabs'
import FileDropZone from '../../../../components/FileDropZone.vue'
import { useI18n } from '../../../../i18n'
import { applyDevCharacterStyleGroupTabFixture } from '../../lib/storyflowCharacterCatalogDevFixture'
import { fetchStoryflowCatalog } from '../../lib/storyflowCatalogApi'
import {
  characterPoseFromRow,
  characterPreviewUrl,
  groupCharacterCatalogRows,
} from '../../lib/storyflowCharacterCatalogSearch'
import {
  getLastCharacterCatalogStyleTab,
  setLastCharacterCatalogStyleTab,
} from '../../lib/storyflowCharacterCatalogStyleTabSession'
import { STORYFLOW_IMAGE_UPLOAD_ACCEPT } from '../../lib/storyflowAssetUploadAccept'
import { useStoryflowStore } from '../../stores/storyflow'

const props = defineProps<{ active?: boolean }>()
const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

const uploading = ref(false)
const characterItems = ref<StoryflowCatalogVisualListItem[]>([])
const characterDefs = ref<StoryflowPhotyCharacterDefinition[]>([])
const characterCatalogGroups = ref<StoryflowCatalogCharacterStyleGroup[]>([])
const charactersCatalogLoaded = ref(false)
const characterSearch = ref('')
const styleGroupTab = ref('')

const pickerCharacterItems = computed(() => filterCharacterCatalogPickerItems(characterItems.value))

const characterStyleTabs = computed(() =>
  buildCharacterCatalogStyleTabs(characterItems.value, characterCatalogGroups.value),
)

const showStyleGroupTabs = computed(() => characterStyleTabs.value.length > 1)

const groupedCharacterViews = computed(() => {
  const pool =
    showStyleGroupTabs.value && styleGroupTab.value
      ? filterCharacterCatalogItemsByStyleGroup(characterItems.value, styleGroupTab.value)
      : pickerCharacterItems.value
  return groupCharacterCatalogRows(pool, characterDefs.value, characterSearch.value, (pose) =>
    t(`storyflow.characters.pose.${pose}`),
  )
})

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

watch(characterStyleTabs, syncStyleGroupTab, { immediate: true })

watch(styleGroupTab, (group) => {
  if (group) setLastCharacterCatalogStyleTab(group)
})

async function loadCharactersCatalog(): Promise<void> {
  const payload = await fetchStoryflowCatalog('characters')
  if (payload.kind === 'characters') {
    characterItems.value = applyDevCharacterStyleGroupTabFixture(payload.items)
    characterDefs.value = payload.characters ?? []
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

function pickCharacterCatalog(row: StoryflowCatalogVisualListItem, pose?: StoryflowCharacterPose): void {
  const accent = row.defaultAccent ?? '#3b82f6'
  store.addCharacter(row.id, accent, characterPoseFromRow(row, pose))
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
  <FileDropZone
    class="mb-4"
    :accept="STORYFLOW_IMAGE_UPLOAD_ACCEPT"
    :disabled="uploading"
    :label="t('storyflow.characters.dropUpload')"
    :hint="t('storyflow.assets.imageFormats')"
    @files="onCharacterUpload"
  />
  <Input v-model="characterSearch" class="mb-3" :placeholder="t('storyflow.characters.search')" />
  <Tabs v-if="showStyleGroupTabs" v-model="styleGroupTab" class="mb-2 gap-2">
    <TabsList variant="line" class="h-auto w-full flex-wrap justify-start gap-1 bg-transparent p-0">
      <TabsTrigger
        v-for="tab in characterStyleTabs"
        :key="tab.id"
        :value="tab.id"
        class="shrink-0 px-2 text-xs"
      >
        {{ tab.label }}
      </TabsTrigger>
    </TabsList>
  </Tabs>
  <div class="max-h-64 space-y-2 overflow-y-auto">
    <p v-if="charactersCatalogLoaded && !groupedCharacterViews.length" class="py-4 text-center text-sm text-zinc-500">
      {{ t('storyflow.characters.catalogEmpty') }}
    </p>
    <div
      v-for="{ group, tiles } in groupedCharacterViews"
      :key="group.rows[0]?.characterId ?? group.def?.id ?? group.rows[0]?.id"
      class="border-b border-line/60 py-3 last:border-b-0"
    >
      <div class="mb-2 flex min-w-0 items-center gap-2">
        <span class="truncate font-medium">{{ group.def?.name ?? group.rows[0]?.characterName ?? group.rows[0]?.name }}</span>
        <span
          v-if="group.def?.defaultAccent || group.rows[0]?.defaultAccent"
          class="size-3 shrink-0 rounded-full"
          :style="{ backgroundColor: group.def?.defaultAccent ?? group.rows[0]?.defaultAccent }"
        />
      </div>
      <div class="grid grid-cols-4 gap-2">
        <Button
          v-for="tile in tiles"
          :key="tile.pose"
          type="button"
          variant="ghost"
          class="h-auto min-h-0 flex flex-col gap-1 px-0 pb-2 text-center text-xs"
          :disabled="!tile.row"
          @click="tile.row && pickCharacterCatalog(tile.row, tile.pose)"
        >
          <img
            v-if="tile.row && characterPreviewUrl(tile.row)"
            :src="characterPreviewUrl(tile.row)"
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
          <span class="truncate leading-tight text-zinc-400">{{ t(`storyflow.characters.pose.${tile.pose}`) }}</span>
        </Button>
      </div>
    </div>
  </div>
</template>