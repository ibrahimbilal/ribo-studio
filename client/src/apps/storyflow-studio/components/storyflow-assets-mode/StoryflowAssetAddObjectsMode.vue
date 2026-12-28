<script setup lang="ts">
import type { StoryflowCatalogVisualListItem } from '@shared/storyflowCatalog'
import { computed, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/shadcn/button'
import { Input } from '@/components/shadcn/input'
import FileDropZone from '../../../../components/FileDropZone.vue'
import { useI18n } from '../../../../i18n'
import { fetchStoryflowCatalog } from '../../lib/storyflowCatalogApi'
import { STORYFLOW_IMAGE_UPLOAD_ACCEPT } from '../../lib/storyflowAssetUploadAccept'
import { useStoryflowStore } from '../../stores/storyflow'

const props = defineProps<{ active?: boolean }>()
const emit = defineEmits<{ close: [] }>()

const store = useStoryflowStore()
const { t } = useI18n()

const uploading = ref(false)
const objectItems = ref<StoryflowCatalogVisualListItem[]>([])
const objectCatalogLoaded = ref(false)
const objectSearch = ref('')
const objectCategory = ref('all')

const objectCategories = computed(() => {
  const ids = new Set<string>()
  for (const item of objectItems.value) ids.add(item.category)
  return [...ids].sort()
})

const filteredObjects = computed(() => {
  const q = objectSearch.value.trim().toLowerCase()
  return objectItems.value.filter((item) => {
    if (objectCategory.value !== 'all' && item.category !== objectCategory.value) return false
    if (!q) return true
    return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
  })
})

async function loadObjectsCatalog(): Promise<void> {
  const payload = await fetchStoryflowCatalog('objects')
  if (payload.kind === 'objects') objectItems.value = payload.items
  objectCatalogLoaded.value = true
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
  <Input v-model="objectSearch" class="mb-2" :placeholder="t('storyflow.objects.search')" />
  <div class="mb-2 flex flex-wrap gap-1">
    <Button
      type="button"
      size="sm"
      :variant="objectCategory === 'all' ? 'default' : 'ghost'"
      @click="objectCategory = 'all'"
    >
      {{ t('storyflow.objects.categoryAll') }}
    </Button>
    <Button
      v-for="cat in objectCategories"
      :key="cat"
      type="button"
      size="sm"
      :variant="objectCategory === cat ? 'default' : 'ghost'"
      @click="objectCategory = cat"
    >
      {{ cat }}
    </Button>
  </div>
  <div class="max-h-64 grid grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
    <p
      v-if="objectCatalogLoaded && !filteredObjects.length"
      class="col-span-full py-4 text-center text-sm text-zinc-500"
    >
      {{ t('storyflow.objects.catalogEmpty') }}
    </p>
    <Button
      v-for="item in filteredObjects"
      :key="item.id"
      type="button"
      variant="ghost"
      class="h-auto min-h-0 flex flex-col gap-1 py-2 text-xs"
      @click="pickObjectCatalog(item)"
    >
      <img
        v-if="item.pngUrl || item.svgUrl"
        :src="item.pngUrl ?? item.svgUrl"
        alt=""
        class="aspect-square w-full rounded bg-zinc-900 object-contain"
      />
      <span class="truncate">{{ item.name }}</span>
    </Button>
  </div>
</template>