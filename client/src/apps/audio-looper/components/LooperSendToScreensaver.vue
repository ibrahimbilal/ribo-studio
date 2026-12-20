<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { MonitorPlay } from '@/lib/riboIcons'
import { computed, ref } from 'vue'
import AppCheckbox from '../../../components/studio/AppCheckbox.vue'
import AppEmptyState from '../../../components/studio/AppEmptyState.vue'
import AppDialog from '../../../components/studio/AppDialog.vue'
import AppRadio from '../../../components/studio/AppRadio.vue'
import { useI18n } from '../../../i18n'
import { usePlatformStore } from '../../../stores/platform'
import { projectHasBackgroundAudio } from '../../frame-screensaver/lib/screensaverAudioRefs'
import { useScreensaverStore } from '../../frame-screensaver/stores/screensaver'
import {
  sendLooperPlanToScreensaverProjects,
  transferNotificationMessage,
} from '../lib/sendToScreensaver'
import {
  deselectAllProjectIds,
  selectAllCheckboxState,
  selectAllProjectIds,
  sendButtonLabel,
  toggleProjectSelection,
  type PlaylistOrderMode,
} from '../lib/sendToScreensaverSelection'
import { useAudioLooperStore } from '../stores/audioLooper'

const store = useAudioLooperStore()
const platform = usePlatformStore()
const screensaver = useScreensaverStore()
const { t } = useI18n()

const sendOpen = ref(false)
const sending = ref(false)
const selectedIds = ref<string[]>([])
const playlistOrderMode = ref<PlaylistOrderMode>('shared')

const editableProjects = computed(() =>
  screensaver.projects.filter((project) => project.mediaKind === 'image' || project.mediaKind === 'video'),
)

const editableIds = computed(() => editableProjects.value.map((project) => project.id))

const selectedCount = computed(() => selectedIds.value.length)

const selectAllState = computed(() =>
  selectAllCheckboxState(selectedIds.value.length, editableIds.value.length),
)

const canOpen = computed(() => store.readyTracks.length > 0 && !sending.value && !store.sendBlocker)
const canSend = computed(() => canOpen.value && selectedCount.value > 0)
const visible = computed(() => store.hasSource)
const showPlaylistOrder = computed(() => store.readyTracks.length >= 2)

const projectsWithExistingAudio = computed(() =>
  editableProjects.value.filter(
    (project) => selectedIds.value.includes(project.id) && projectHasBackgroundAudio(project),
  ),
)

const liveSelected = computed(() =>
  editableProjects.value.filter((project) => selectedIds.value.includes(project.id) && project.live),
)

const primaryLabel = computed(() => sendButtonLabel(selectedCount.value, sending.value))

const replaceAudioMessage = computed(() => {
  const count = projectsWithExistingAudio.value.length
  if (count === 0) return ''
  if (count === 1) {
    return t('looper.sendScreensaver.replaceOneAudio', { name: projectsWithExistingAudio.value[0]?.name ?? '' })
  }
  return t('looper.sendScreensaver.replaceManyAudio', { count })
})

async function openSendDialog() {
  if (!canOpen.value) return
  if (!screensaver.hydrated) await screensaver.init()
  const firstId = editableIds.value[0]
  selectedIds.value = firstId ? [firstId] : []
  playlistOrderMode.value = 'shared'
  sendOpen.value = true
}

function closeSendDialog() {
  if (sending.value) return
  sendOpen.value = false
}

function toggleProject(id: string) {
  selectedIds.value = toggleProjectSelection(selectedIds.value, id)
}

function onSelectAllChange(checked: boolean) {
  selectedIds.value = checked ? selectAllProjectIds(editableIds.value) : deselectAllProjectIds()
}

function statusLabel(project: (typeof editableProjects.value)[number]): string {
  if (project.live) {
    return project.render.status === 'queued' ? t('looper.sendScreensaver.statusQueued') : t('looper.sendScreensaver.statusRendering')
  }
  if (project.audio.present) return t('looper.sendScreensaver.statusHasAudio')
  return t('looper.sendScreensaver.statusNoAudio')
}

async function confirmSend() {
  if (!canSend.value || sending.value) return
  sending.value = true
  try {
    const result = await sendLooperPlanToScreensaverProjects(selectedIds.value, {
      playlistOrderMode: showPlaylistOrder.value ? playlistOrderMode.value : 'shared',
    })
    const notice = transferNotificationMessage(result)
    platform.toast(notice.text, notice.tone)
    if (result.ok.length > 0) sendOpen.value = false
  } catch (error) {
    platform.toast(error instanceof Error ? error.message : t('looper.sendScreensaver.sendFailed'), 'error')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <Button
    v-if="visible"
    variant="ghost"
    size="icon"
    type="button"
    :disabled="!canOpen"
    :aria-label="sending ? t('looper.sendScreensaver.ariaSending') : t('looper.sendScreensaver.ariaSend')"
    :title="sending ? t('looper.sendScreensaver.sending') : t('looper.sendScreensaver.title')"
    @click="openSendDialog"
  >
    <MonitorPlay :size="18" aria-hidden="true" />
  </Button>

  <AppDialog :open="sendOpen" :title="t('looper.sendScreensaver.title')" @cancel="closeSendDialog">
    <p class="text-sm text-zinc-300">
      {{ t('looper.sendScreensaver.intro') }}
    </p>

    <div
      v-if="editableIds.length > 0"
      class="mt-3 flex items-center justify-between gap-2"
    >
      <label class="inline-flex cursor-pointer items-center gap-2.5 text-sm text-zinc-200">
        <AppCheckbox
          :checked="selectAllState === 'checked'"
          :indeterminate="selectAllState === 'indeterminate'"
          :disabled="sending"
          :aria-label="t('looper.sendScreensaver.selectAllAria')"
          @change="onSelectAllChange"
        />
        {{ t('looper.sendScreensaver.selectAll') }}
      </label>
      <p class="text-xs text-zinc-400">
        {{ t('looper.sendScreensaver.selectedTemplate', { selected: selectedIds.length, total: editableIds.length }) }}
      </p>
    </div>

    <div class="mt-3 max-h-56 space-y-1 overflow-y-auto rounded-md border border-line bg-inset p-1">
      <AppEmptyState
        v-if="editableProjects.length === 0"
        class="px-2 py-4"
        :title="t('looper.sendScreensaver.noProjectsTitle')"
        :text="t('looper.sendScreensaver.noProjectsDescription')"
      >
        <template #icon><MonitorPlay :size="16" /></template>
      </AppEmptyState>
      <label
        v-for="project in editableProjects"
        :key="project.id"
        class="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-white/5"
        :class="
          selectedIds.includes(project.id)
            ? 'bg-brand/10 ring-1 ring-inset ring-brand/35'
            : ''
        "
      >
        <AppCheckbox
          class="shrink-0"
          :checked="selectedIds.includes(project.id)"
          :disabled="sending"
          :aria-label="t('looper.sendScreensaver.selectProjectAria', { name: project.name })"
          @change="() => toggleProject(project.id)"
        />
        <div class="h-10 w-16 shrink-0 overflow-hidden rounded bg-zinc-900">
          <img v-if="project.thumbnail" :src="project.thumbnail" alt="" class="h-full w-full object-cover" />
          <span v-else class="flex h-full items-center justify-center text-[10px] text-zinc-600">{{ t('looper.sendScreensaver.noImage') }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium text-zinc-100" :title="project.name">{{ project.name }}</p>
          <p class="mt-0.5 text-xs text-zinc-500">
            {{ project.mediaLabel }} · {{ statusLabel(project) }}
            <span v-if="project.live" class="text-amber-200">{{ t('looper.sendScreensaver.skipLiveSuffix') }}</span>
          </p>
        </div>
      </label>
    </div>

    <div v-if="showPlaylistOrder" class="mt-4 space-y-2" role="radiogroup" :aria-label="t('looper.sendScreensaver.playlistOrder')">
      <p class="section-label">{{ t('looper.sendScreensaver.playlistOrder') }}</p>
      <label class="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-200">
        <AppRadio
          v-model="playlistOrderMode"
          name="looper-playlist-order"
          value="shared"
          :disabled="sending"
          :aria-label="t('looper.sendScreensaver.sameOrderAria')"
        />
        {{ t('looper.sendScreensaver.sameOrder') }}
      </label>
      <label class="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-200">
        <AppRadio
          v-model="playlistOrderMode"
          name="looper-playlist-order"
          value="unique"
          :disabled="sending"
          :aria-label="t('looper.sendScreensaver.uniqueOrderAria')"
        />
        {{ t('looper.sendScreensaver.uniqueOrder') }}
      </label>
      <p v-if="playlistOrderMode === 'unique'" class="text-xs text-zinc-500">
        {{ t('looper.sendScreensaver.uniqueOrderHint') }}
      </p>
    </div>

    <p v-if="projectsWithExistingAudio.length > 0" class="mt-3 text-sm text-amber-200">
      {{ replaceAudioMessage }}
    </p>
    <p v-if="liveSelected.length > 0" class="mt-2 text-sm text-zinc-400">
      {{ t('looper.sendScreensaver.skipLiveNote') }}
    </p>

    <template #actions>
      <Button variant="ghost" type="button" :disabled="sending" @click="closeSendDialog">
        {{ t('common.cancel') }}
      </Button>
      <Button
        class="disabled:opacity-40"
        type="button"
        :disabled="!canSend"
        @click="confirmSend"
      >
        {{ primaryLabel }}
      </Button>
    </template>
  </AppDialog>
</template>