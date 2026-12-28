<script setup lang="ts">
import {
  STORYFLOW_CHARACTER_POSES,
  STORYFLOW_CHART_KINDS,
  STORYFLOW_SHAPE_KINDS,
  type StoryflowChartKind,
  type StoryflowCharacterPose,
  type StoryflowShapeKind,
} from '@shared/storyflowProject'
import type {
  StoryflowCatalogVisualListItem,
  StoryflowPhotyCharacterDefinition,
  StoryflowSoundFxKitCategory,
} from '@shared/storyflowCatalog'
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/shadcn/button'
import { Input } from '@/components/shadcn/input'
import { Plus } from '@/lib/riboIcons'
import AudioTrackCard from '../../../components/audio/AudioTrackCard.vue'
import AppDialog from '../../../components/studio/AppDialog.vue'
import FileDropZone from '../../../components/FileDropZone.vue'
import { exclusiveAudioPreview } from '../../../composables/useExclusiveAudioPreview'
import { formatAudioTechnicalMetaLine } from '../../../lib/audioTechnicalMeta'
import { audioFormatKey } from '../../../lib/media'
import { useI18n } from '../../../i18n'
import { isComingSoonAssetMode, type StoryflowAssetAddMode } from '../lib/storyflowAssetTypes'
import {
  STORYFLOW_ICON_CATEGORY_IDS,
  STORYFLOW_BUILTIN_ICONS,
  type StoryflowIconCategoryId,
} from '../lib/storyflowBuiltinIcons'
import {
  fetchStoryflowCatalog,
  fetchStoryflowSoundFxCatalog,
  storyflowCatalogSfxInsertVolume,
  storyflowSoundFxPlaybackUrl,
  type StoryflowSoundFxCatalogItem,
} from '../lib/storyflowCatalogApi'
import { STORYFLOW_EFFECT_ADD_KINDS, type StoryflowEffectAddKind } from '../lib/storyflowEffectKinds'
import { paintStoryflowEffectPreview } from '../lib/storyflowEffectPaint'
import { STORYFLOW_CHART_KIND_ICONS } from '../lib/storyflowChartKindIcons'
import { STORYFLOW_SHAPE_KIND_ICONS } from '../lib/storyflowShapeKindIcons'
import StoryflowBuiltinIconThumb from './StoryflowBuiltinIconThumb.vue'
import { useStoryflowStore } from '../stores/storyflow'

export type { StoryflowAssetAddMode } from '../lib/storyflowAssetTypes'

const open = defineModel<boolean>('open', { default: false })
const mode = defineModel<StoryflowAssetAddMode | null>('mode', { default: null })

const store = useStoryflowStore()
const { t } = useI18n()
const focusInspector = inject<(tab: 'music') => void>('storyflowFocusInspector')
const uploading = ref(false)

const shapeKinds = STORYFLOW_SHAPE_KINDS
const chartKinds = STORYFLOW_CHART_KINDS

const iconSearch = ref('')
const iconCategory = ref<StoryflowIconCategoryId | 'all'>('tech')
const filteredIcons = computed(() => {
  const q = iconSearch.value.trim().toLowerCase()
  const categoryScope = q ? 'all' : iconCategory.value
  return STORYFLOW_BUILTIN_ICONS.filter((item) => {
    if (categoryScope !== 'all' && item.category !== categoryScope) return false
    if (!q) return true
    return item.id.includes(q) || t(item.labelKey).toLowerCase().includes(q)
  })
})

const sfxCategories = ref<StoryflowSoundFxKitCategory[]>([])
const sfxItems = ref<StoryflowSoundFxCatalogItem[]>([])
const sfxKitDefaultVolume = ref<number | undefined>(undefined)
const sfxCatalogLoaded = ref(false)
const sfxCategory = ref('all')
const sfxSearch = ref('')
const sfxPreviewId = ref<string | null>(null)
const sfxPreviewProgress = ref(0)
const sfxPreviewAudioEl = ref<HTMLAudioElement | null>(null)

const filteredSfx = computed(() => {
  const q = sfxSearch.value.trim().toLowerCase()
  return sfxItems.value.filter((item) => {
    if (sfxCategory.value !== 'all' && item.category !== sfxCategory.value) return false
    if (!q) return true
    return item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)
  })
})

const imageAccept = 'image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg'
const videoAccept = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v'
const musicAccept = 'audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm'
const sfxAccept = musicAccept

const characterItems = ref<StoryflowCatalogVisualListItem[]>([])
const characterDefs = ref<StoryflowPhotyCharacterDefinition[]>([])
const charactersCatalogLoaded = ref(false)
const characterSearch = ref('')

const objectItems = ref<StoryflowCatalogVisualListItem[]>([])
const objectCatalogLoaded = ref(false)
const objectSearch = ref('')
const objectCategory = ref('all')

type CharacterCatalogGroup = {
  def?: StoryflowPhotyCharacterDefinition
  rows: StoryflowCatalogVisualListItem[]
}

function characterPosesForGroup(group: CharacterCatalogGroup): StoryflowCharacterPose[] {
  const raw = group.def?.poses?.length ? group.def.poses : [...STORYFLOW_CHARACTER_POSES]
  return raw.filter((pose): pose is StoryflowCharacterPose =>
    (STORYFLOW_CHARACTER_POSES as readonly string[]).includes(pose),
  )
}

function characterNameMatchesSearch(group: CharacterCatalogGroup, q: string): boolean {
  const name = group.def?.name ?? group.rows[0]?.characterName ?? group.rows[0]?.name ?? ''
  if (name.toLowerCase().includes(q)) return true
  return group.rows.some((row) => row.name.toLowerCase().includes(q))
}

function characterSearchTokens(q: string): string[] {
  return q.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function characterPosesMatchingQuery(token: string): StoryflowCharacterPose[] {
  if (!token) return []
  return STORYFLOW_CHARACTER_POSES.filter((pose) => {
    if (pose.includes(token)) return true
    return t(`storyflow.characters.pose.${pose}`).toLowerCase().includes(token)
  })
}

function tokenMatchesCharacterGroup(group: CharacterCatalogGroup, token: string): boolean {
  if (characterNameMatchesSearch(group, token)) return true
  const poses = characterPosesForGroup(group)
  if (characterPosesMatchingQuery(token).some((pose) => poses.includes(pose))) return true
  return group.rows.some((row) => row.pose?.toLowerCase().includes(token))
}

function characterGroupMatchesSearch(group: CharacterCatalogGroup, tokens: string[]): boolean {
  if (!tokens.length) return true
  return tokens.every((token) => tokenMatchesCharacterGroup(group, token))
}

function characterPoseTokensFromSearch(tokens: string[]): Set<StoryflowCharacterPose> {
  const hits = new Set<StoryflowCharacterPose>()
  for (const token of tokens) {
    for (const pose of characterPosesMatchingQuery(token)) hits.add(pose)
  }
  return hits
}

type CharacterPoseTile = { pose: StoryflowCharacterPose; row?: StoryflowCatalogVisualListItem }

function characterPoseTiles(group: CharacterCatalogGroup): CharacterPoseTile[] {
  return characterPosesForGroup(group).map((pose) => ({ pose, row: catalogRowForPose(group, pose) }))
}

function characterPoseTilesForSearch(group: CharacterCatalogGroup, tokens: string[]): CharacterPoseTile[] {
  const all = characterPoseTiles(group)
  if (!tokens.length) return all
  const poseHits = characterPoseTokensFromSearch(tokens)
  if (!poseHits.size) return all
  return all.filter((tile) => poseHits.has(tile.pose))
}

const groupedCharacters = computed(() => {
  const tokens = characterSearchTokens(characterSearch.value)
  const byCharacter = new Map<string, CharacterCatalogGroup>()
  for (const row of characterItems.value) {
    const key = row.characterId ?? row.id
    const bucket = byCharacter.get(key) ?? { rows: [] }
    const def = characterDefs.value.find((item) => item.id === key)
    bucket.def = def
    bucket.rows.push(row)
    byCharacter.set(key, bucket)
  }
  return [...byCharacter.values()].filter((group) => characterGroupMatchesSearch(group, tokens))
})

const groupedCharacterViews = computed(() => {
  const tokens = characterSearchTokens(characterSearch.value)
  return groupedCharacters.value
    .map((group) => ({ group, tiles: characterPoseTilesForSearch(group, tokens) }))
    .filter((entry) => entry.tiles.length > 0)
})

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

const dialogTitle = () => {
  const value = mode.value
  if (!value) return ''
  if (value === 'video') return t('storyflow.assets.addVideoTitle')
  if (value === 'shape') return t('storyflow.assets.addShapeTitle')
  if (value === 'music') return t('storyflow.assets.addMusicTitle')
  if (value === 'icons') return t('storyflow.assets.addIconsTitle')
  if (value === 'charts') return t('storyflow.assets.addChartsTitle')
  if (value === 'soundFx') return t('storyflow.assets.addSoundFxTitle')
  if (value === 'effects') return t('storyflow.assets.addEffectsTitle')
  if (value === 'characters') return t('storyflow.assets.addCharactersTitle')
  if (value === 'objects') return t('storyflow.assets.addObjectsTitle')
  if (isComingSoonAssetMode(value)) return t('storyflow.assets.comingSoonTitle')
  return t('storyflow.assets.addImageTitle')
}

watch(open, (isOpen) => {
  if (!isOpen) {
    uploading.value = false
    stopSfxPreview()
  }
  if (isOpen && mode.value === 'soundFx' && !sfxCatalogLoaded.value) void loadSfxCatalog()
  if (isOpen && mode.value === 'characters' && !charactersCatalogLoaded.value) void loadCharactersCatalog()
  if (isOpen && mode.value === 'objects' && !objectCatalogLoaded.value) void loadObjectsCatalog()
})

async function loadCharactersCatalog(): Promise<void> {
  const payload = await fetchStoryflowCatalog('characters')
  if (payload.kind === 'characters') {
    characterItems.value = payload.items
    characterDefs.value = payload.characters ?? []
  }
  charactersCatalogLoaded.value = true
}

async function loadObjectsCatalog(): Promise<void> {
  const payload = await fetchStoryflowCatalog('objects')
  if (payload.kind === 'objects') objectItems.value = payload.items
  objectCatalogLoaded.value = true
}

async function loadSfxCatalog(): Promise<void> {
  const payload = await fetchStoryflowSoundFxCatalog()
  sfxCategories.value = payload.categories
  sfxKitDefaultVolume.value = payload.defaultVolume
  sfxItems.value = payload.items
  sfxCatalogLoaded.value = true
}

function close(): void {
  stopSfxPreview()
  open.value = false
}

async function onFiles(files: File[]): Promise<void> {
  if (!files.length || uploading.value) return
  uploading.value = true
  try {
    const addToScene = files.length === 1
    for (const file of files) await store.uploadAsset(file, { addToScene })
    close()
  } finally {
    uploading.value = false
  }
}

function onPickShape(shapeKind: StoryflowShapeKind): void {
  store.addShape(shapeKind)
  close()
}

function onPickIcon(iconId: string): void {
  store.addIcon(iconId)
  close()
}

function onPickChart(chartKind: StoryflowChartKind): void {
  store.addChart(chartKind)
  close()
}

function onPickEffect(effectKind: StoryflowEffectAddKind): void {
  store.addEffect(effectKind)
  close()
}

function characterPreviewUrl(row: StoryflowCatalogVisualListItem): string {
  return row.pngUrl ?? row.svgUrl ?? ''
}

function catalogRowForPose(group: CharacterCatalogGroup, pose: string): StoryflowCatalogVisualListItem | undefined {
  return group.rows.find((row) => row.pose === pose || (!row.pose && pose === 'neutral'))
}

function characterPoseFromRow(
  row: StoryflowCatalogVisualListItem,
  pose?: StoryflowCharacterPose,
): StoryflowCharacterPose {
  if (pose) return pose
  if (row.pose && (STORYFLOW_CHARACTER_POSES as readonly string[]).includes(row.pose)) {
    return row.pose as StoryflowCharacterPose
  }
  return 'neutral'
}

function pickCharacterCatalog(row: StoryflowCatalogVisualListItem, pose?: StoryflowCharacterPose): void {
  const accent = row.defaultAccent ?? '#3b82f6'
  store.addCharacter(row.id, accent, characterPoseFromRow(row, pose))
  close()
}

function pickObjectCatalog(row: StoryflowCatalogVisualListItem): void {
  store.addObject(row.id)
  close()
}

async function onCharacterUpload(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.addCharacterFromUpload(file)
    close()
  } finally {
    uploading.value = false
  }
}

async function onObjectUpload(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.addObjectFromUpload(file)
    close()
  } finally {
    uploading.value = false
  }
}

function effectPreviewCanvas(el: HTMLCanvasElement, kind: StoryflowEffectAddKind): void {
  const w = el.width
  const h = el.height
  const ctx = el.getContext('2d')
  if (!ctx) return
  paintStoryflowEffectPreview(ctx, kind, w, h, '#fbbf24', 0.75, 0.6)
}

function mountEffectPreview(canvas: HTMLCanvasElement | null, kind: StoryflowEffectAddKind): void {
  if (!canvas) return
  canvas.width = 96
  canvas.height = 64
  effectPreviewCanvas(canvas, kind)
}

async function onMusicFiles(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.persistBackgroundMusicBlob(file, file.name, 'imported', file.type)
    if (store.doc.backgroundMusic) {
      focusInspector?.('music')
      close()
    }
  } finally {
    uploading.value = false
  }
}

async function onSfxUpload(files: File[]): Promise<void> {
  const file = files[0]
  if (!file || uploading.value) return
  uploading.value = true
  try {
    await store.addSoundFxFromUpload(file)
    close()
  } finally {
    uploading.value = false
  }
}

function sfxCatalogMetaLine(item: StoryflowSoundFxCatalogItem): string {
  return formatAudioTechnicalMetaLine({
    fileSize: item.fileSize,
    durationSec: item.durationSec,
    sampleRate: item.sampleRate,
    channels: item.channels,
  })
}

function sfxCatalogFormatName(item: StoryflowSoundFxCatalogItem): string {
  const ext = audioFormatKey('', item.mimeType)
  return ext ? `${item.id}.${ext}` : item.id
}

function syncSfxPreviewProgress(): void {
  const audio = sfxPreviewAudioEl.value
  if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return
  sfxPreviewProgress.value = Math.min(100, (audio.currentTime / audio.duration) * 100)
}

function stopSfxPreview(): void {
  sfxPreviewAudioEl.value?.pause()
  sfxPreviewId.value = null
  sfxPreviewProgress.value = 0
  exclusiveAudioPreview.release(stopSfxPreview)
}

async function toggleSfxPreview(item: StoryflowSoundFxCatalogItem): Promise<void> {
  if (sfxPreviewId.value === item.id) {
    stopSfxPreview()
    return
  }
  stopSfxPreview()
  sfxPreviewId.value = item.id
  exclusiveAudioPreview.register(stopSfxPreview)
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  const url = storyflowSoundFxPlaybackUrl(item)
  if (!url) return
  const audio = sfxPreviewAudioEl.value
  if (!audio) return
  audio.src = url
  try {
    await audio.play()
    syncSfxPreviewProgress()
  } catch {
    stopSfxPreview()
  }
}

function addCatalogSfx(item: StoryflowSoundFxCatalogItem): void {
  const duration = item.durationSec ?? 1
  const fileUrl = storyflowSoundFxPlaybackUrl(item)
  const volume = storyflowCatalogSfxInsertVolume(item, sfxKitDefaultVolume.value)
  store.addSoundFxFromCatalog(item.id, item.name, duration, fileUrl, volume)
  close()
}

onMounted(() => {
  if (open.value && mode.value === 'soundFx') void loadSfxCatalog()
  if (open.value && mode.value === 'characters') void loadCharactersCatalog()
  if (open.value && mode.value === 'objects') void loadObjectsCatalog()
})

onBeforeUnmount(() => {
  stopSfxPreview()
})
</script>

<template>
  <AppDialog :open="open && Boolean(mode)" :title="dialogTitle()" @cancel="close">
    <template v-if="mode === 'image'">
      <FileDropZone
        :accept="imageAccept"
        :disabled="uploading"
        :label="t('storyflow.assets.dropImages')"
        :hint="t('storyflow.assets.imageFormats')"
        multiple
        @files="onFiles"
      />
    </template>
    <template v-else-if="mode === 'video'">
      <FileDropZone
        :accept="videoAccept"
        :disabled="uploading"
        :label="t('storyflow.assets.dropVideos')"
        :hint="t('storyflow.assets.videoFormats')"
        multiple
        @files="onFiles"
      />
    </template>
    <template v-else-if="mode === 'shape'">
      <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.assets.pickShapeHint') }}</p>
      <div class="grid grid-cols-3 gap-2">
        <Button
          v-for="kind in shapeKinds"
          :key="kind"
          variant="ghost"
          class="h-auto min-h-0 flex flex-col items-center gap-1.5 py-3 text-center"
          type="button"
          @click="onPickShape(kind)"
        >
          <component :is="STORYFLOW_SHAPE_KIND_ICONS[kind]" class="size-6 shrink-0" aria-hidden="true" />
          <span class="font-medium leading-tight">{{ t(`storyflow.assets.shape.${kind}`) }}</span>
        </Button>
      </div>
    </template>
    <template v-else-if="mode === 'music'">
      <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.music.hint') }}</p>
      <FileDropZone
        :accept="musicAccept"
        :disabled="uploading"
        :label="t('storyflow.assets.dropMusic')"
        :hint="t('storyflow.assets.musicFormats')"
        @files="onMusicFiles"
      />
    </template>
    <template v-else-if="mode === 'icons'">
      <Input v-model="iconSearch" class="mb-3" :placeholder="t('storyflow.icons.search')" />
      <div class="mb-3 flex flex-wrap gap-1 border-b border-line pb-2">
        <Button
          type="button"
          size="sm"
          :variant="iconCategory === 'all' ? 'default' : 'ghost'"
          @click="iconCategory = 'all'"
        >
          {{ t('storyflow.icons.categoryAll') }}
        </Button>
        <Button
          v-for="cat in STORYFLOW_ICON_CATEGORY_IDS"
          :key="cat"
          type="button"
          size="sm"
          :variant="iconCategory === cat ? 'default' : 'ghost'"
          @click="iconCategory = cat"
        >
          {{ t(`storyflow.icons.category.${cat}`) }}
        </Button>
      </div>
      <div class="max-h-72 overflow-y-auto" role="list">
        <div class="grid grid-cols-4 gap-2">
          <Button
            v-for="icon in filteredIcons"
            :key="icon.id"
            type="button"
            variant="ghost"
            size="lg"
            class="h-auto min-h-0 flex flex-col items-center gap-1 py-2 text-center text-xs"
            @click="onPickIcon(icon.id)"
          >
            <StoryflowBuiltinIconThumb :icon-id="icon.id" />
            <span class="truncate leading-tight">{{ t(icon.labelKey) }}</span>
          </Button>
        </div>
        <p v-if="!filteredIcons.length" class="py-6 text-center text-sm text-zinc-500">{{ t('storyflow.icons.empty') }}</p>
      </div>
    </template>
    <template v-else-if="mode === 'charts'">
      <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.charts.pickHint') }}</p>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Button
          v-for="kind in chartKinds"
          :key="kind"
          type="button"
          variant="ghost"
          class="h-auto min-h-0 flex flex-col items-center gap-1.5 py-3 text-center"
          @click="onPickChart(kind)"
        >
          <component :is="STORYFLOW_CHART_KIND_ICONS[kind]" class="size-6 shrink-0" aria-hidden="true" />
          <span class="text-sm font-semibold capitalize leading-tight">{{ t(`storyflow.charts.kind.${kind}`) }}</span>
        </Button>
      </div>
    </template>
    <template v-else-if="mode === 'soundFx'">
      <FileDropZone
        class="mb-4"
        :accept="sfxAccept"
        :disabled="uploading"
        :label="t('storyflow.soundFx.dropUpload')"
        :hint="t('storyflow.soundFx.uploadFormats')"
        @files="onSfxUpload"
      />
      <Input v-model="sfxSearch" class="mb-2" :placeholder="t('storyflow.soundFx.search')" />
      <div class="mb-2 flex flex-wrap gap-1 border-b border-line pb-2">
        <Button
          type="button"
          size="sm"
          :variant="sfxCategory === 'all' ? 'default' : 'ghost'"
          @click="sfxCategory = 'all'"
        >
          {{ t('storyflow.soundFx.categoryAll') }}
        </Button>
        <Button
          v-for="cat in sfxCategories"
          :key="cat.id"
          type="button"
          size="sm"
          :variant="sfxCategory === cat.id ? 'default' : 'ghost'"
          @click="sfxCategory = cat.id"
        >
          {{ cat.label }}
        </Button>
      </div>
      <div class="max-h-56 space-y-2 overflow-y-auto pr-1">
        <p v-if="sfxCatalogLoaded && !filteredSfx.length" class="py-4 text-center text-sm text-zinc-500">
          {{ t('storyflow.soundFx.catalogEmpty') }}
        </p>
        <ul v-else class="space-y-2">
          <li v-for="item in filteredSfx" :key="item.id">
            <AudioTrackCard
              :title="item.name"
              :meta-line="sfxCatalogMetaLine(item) || null"
              status="ready"
              :status-label="t('storyflow.soundFx.catalogBundledStatus')"
              :status-tooltip="t('storyflow.soundFx.catalogBundledStatus')"
              :status-aria-label="t('storyflow.soundFx.catalogBundledStatus')"
              :format-file-name="sfxCatalogFormatName(item)"
              :playing="sfxPreviewId === item.id"
              :playback-progress="sfxPreviewId === item.id ? sfxPreviewProgress : null"
              show-play
              :play-label="t('storyflow.soundFx.preview')"
              :pause-label="t('storyflow.soundFx.stop')"
              @toggle-play="toggleSfxPreview(item)"
            >
              <template #trailing>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  class="icon-action"
                  :aria-label="t('storyflow.soundFx.addToProject')"
                  :title="t('storyflow.soundFx.addToProject')"
                  @click="addCatalogSfx(item)"
                >
                  <Plus :size="16" />
                </Button>
              </template>
            </AudioTrackCard>
          </li>
        </ul>
        <audio
          ref="sfxPreviewAudioEl"
          class="sr-only"
          preload="metadata"
          @timeupdate="syncSfxPreviewProgress"
          @pause="sfxPreviewId = null"
          @ended="stopSfxPreview"
        />
      </div>
    </template>
    <template v-else-if="mode === 'effects'">
      <p class="mb-3 text-sm text-zinc-400">{{ t('storyflow.effects.pickHint') }}</p>
      <div class="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto overflow-x-hidden">
        <Button
          v-for="kind in STORYFLOW_EFFECT_ADD_KINDS"
          :key="kind"
          type="button"
          variant="ghost"
          class="h-auto min-h-0 items-start justify-start gap-3 py-3 text-left"
          @click="onPickEffect(kind)"
        >
          <canvas
            :ref="(node) => mountEffectPreview(node as HTMLCanvasElement | null, kind)"
            class="size-24 shrink-0 rounded border border-line bg-zinc-900"
            aria-hidden="true"
          />
          <span>
            <span class="block text-sm font-semibold">{{ t(`storyflow.effects.kind.${kind}`) }}</span>
            <span class="mt-0.5 block text-xs text-zinc-400 whitespace-normal">{{ t(`storyflow.effects.kindDesc.${kind}`) }}</span>
          </span>
        </Button>
      </div>
    </template>
    <template v-else-if="mode === 'characters'">
      <FileDropZone
        class="mb-4"
        :accept="imageAccept"
        :disabled="uploading"
        :label="t('storyflow.characters.dropUpload')"
        :hint="t('storyflow.assets.imageFormats')"
        @files="onCharacterUpload"
      />
      <Input v-model="characterSearch" class="mb-3" :placeholder="t('storyflow.characters.search')" />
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
              class="h-auto min-h-0 flex flex-col gap-1 pb-2 px-0 text-center text-xs"
              :disabled="!tile.row"
              @click="tile.row && pickCharacterCatalog(tile.row, tile.pose)"
            >
              <img
                v-if="tile.row && characterPreviewUrl(tile.row)"
                :src="characterPreviewUrl(tile.row)"
                alt=""
                class="aspect-square w-full object-contain"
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
    <template v-else-if="mode === 'objects'">
      <FileDropZone
        class="mb-4"
        :accept="imageAccept"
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
    <template v-else-if="mode && isComingSoonAssetMode(mode)">
      <p class="text-sm text-zinc-400">{{ t('storyflow.assets.comingSoonBody') }}</p>
    </template>
  </AppDialog>
</template>