<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { EllipsisVertical, RefreshCw, Star } from '@/lib/riboIcons'
import {
  getDefaultSubscribeChannelId,
  listSubscribeChannelPreferences,
  onSubscribeChannelsChanged,
  removeSubscribeChannelPreference,
  setDefaultSubscribeChannel,
  type SubscribeChannelPreference,
} from '../../apps/frame-screensaver/lib/subscribeAnimation/subscribeAnimationChannelPreference'
import * as api from '../../lib/api'
import {
  onYoutubeChannelAvatarImgError,
  registerYoutubeChannel,
  refreshYoutubeChannel,
  youtubeChannelAvatarImgSrc,
} from '../../lib/youtubeChannelLookup'
import { findProjectsReferencingChannel } from '../../lib/youtubeChannelProjectRefs'
import { useI18n } from '../../i18n'
import { useGlobalSettingsStore } from '../../stores/globalSettings'
import { usePlatformStore } from '../../stores/platform'
import AppAlertDialog from '../studio/AppAlertDialog.vue'
import StudioInput from '../studio/StudioInput.vue'
import { Skeleton } from '@/components/shadcn/skeleton'
import SettingsRow from './SettingsRow.vue'

const store = useGlobalSettingsStore()
const { t } = useI18n()
const platform = usePlatformStore()

const channels = ref<SubscribeChannelPreference[]>([])
const defaultId = ref<string | null>(null)
const addDraft = ref('')
const addBusy = ref(false)
const addError = ref<string | null>(null)
const addSuccess = ref<string | null>(null)
const menuOpenId = ref<string | null>(null)
const refreshingId = ref<string | null>(null)

const engines = ref<api.SystemInfo | null>(null)
const enginesLoading = ref(false)

const removeTarget = ref<SubscribeChannelPreference | null>(null)
const removeRefs = ref<Array<{ projectId: string; projectName: string }>>([])
const removeOpen = ref(false)

function refreshList(): void {
  channels.value = listSubscribeChannelPreferences()
  defaultId.value = getDefaultSubscribeChannelId()
}

let unsubscribe: (() => void) | null = null

onMounted(() => {
  refreshList()
  unsubscribe = onSubscribeChannelsChanged(refreshList)
  void refreshEngines()
})

onUnmounted(() => {
  unsubscribe?.()
})

watch(
  () => store.modalOpen && store.activeCategory === 'integrations',
  (open) => {
    if (open) {
      refreshList()
      void refreshEngines()
    }
  },
)

async function refreshEngines(): Promise<void> {
  enginesLoading.value = true
  try {
    engines.value = await api.fetchSystemInfo()
  } catch (error) {
    platform.toast(error instanceof Error ? error.message : t('settingsExtra.integrationsEnginesFailed'), 'error')
  } finally {
    enginesLoading.value = false
  }
}

async function addChannel(): Promise<void> {
  addError.value = null
  addSuccess.value = null
  const draft = addDraft.value.trim()
  if (!draft) {
    addError.value = t('settingsExtra.integrationsEnterChannel')
    return
  }
  addBusy.value = true
  try {
    const existing = channels.value.find(
      (c) =>
        c.channelId === draft ||
        c.channelUrl === draft ||
        (c.channelHandle && `@${c.channelHandle}`.toLowerCase() === draft.toLowerCase()),
    )
    const result = await registerYoutubeChannel(draft, { select: channels.value.length === 0 })
    if (!result.ok) {
      addError.value = result.error
      return
    }
    if (existing && existing.channelId === result.channel.channelId) {
      addSuccess.value = t('settingsExtra.integrationsAlreadyRegistered')
    } else {
      addSuccess.value = t('settingsExtra.integrationsAddedChannel', { name: result.channel.channelName })
      addDraft.value = ''
    }
    refreshList()
  } finally {
    addBusy.value = false
  }
}

async function onRefreshChannel(channel: SubscribeChannelPreference): Promise<void> {
  menuOpenId.value = null
  refreshingId.value = channel.channelId
  try {
    const result = await refreshYoutubeChannel(channel.channelId)
    if (!result.ok) {
      platform.toast(t('settingsExtra.integrationsRefreshKept', { error: result.error }), 'info')
      return
    }
    platform.toast(t('settingsExtra.integrationsRefreshed', { name: result.channel.channelName }), 'success')
    refreshList()
  } finally {
    refreshingId.value = null
  }
}

function onSetDefault(channel: SubscribeChannelPreference): void {
  menuOpenId.value = null
  setDefaultSubscribeChannel(channel.channelId)
  refreshList()
  platform.toast(t('settingsExtra.integrationsDefaultChannel', { name: channel.channelName }), 'success')
}

function openChannel(channel: SubscribeChannelPreference): void {
  menuOpenId.value = null
  window.open(channel.channelUrl, '_blank', 'noopener,noreferrer')
}

async function askRemove(channel: SubscribeChannelPreference): Promise<void> {
  menuOpenId.value = null
  removeTarget.value = channel
  removeRefs.value = await findProjectsReferencingChannel(channel.channelId)
  removeOpen.value = true
}

function confirmRemove(): void {
  const channel = removeTarget.value
  removeOpen.value = false
  if (!channel) return
  removeSubscribeChannelPreference(channel.channelId)
  refreshList()
  platform.toast(
    removeRefs.value.length
      ? t('settingsExtra.integrationsRemovedWithRefs', { name: channel.channelName })
      : t('settingsExtra.integrationsRemoved', { name: channel.channelName }),
    'success',
  )
  removeTarget.value = null
  removeRefs.value = []
}

function formatUpdated(ts: number): string {
  try {
    return new Date(ts).toLocaleString()
  } catch {
    return '—'
  }
}

const ffmpegPath = computed(() => engines.value?.enginePaths?.ffmpeg ?? null)
const ffprobePath = computed(() => engines.value?.enginePaths?.ffprobe ?? null)
</script>

<template>
  <div @click="menuOpenId = null">
    <h3 class="section-label">{{ t('integrations.youtubeSection') }}</h3>
    <p class="mb-3 text-xs text-zinc-500">
      {{ t('integrations.youtubeIntro') }}
    </p>

    <div class="mb-4 space-y-2">
      <label class="block text-xs text-zinc-500">{{ t('settingsExtra.integrationsAddLabel') }}</label>
      <div class="flex flex-wrap gap-2">
        <StudioInput
          v-model="addDraft"
          class="min-w-[14rem] flex-1"
          :placeholder="t('settingsExtra.integrationsAddPlaceholder')"
          :disabled="addBusy"
          @keydown.enter.prevent="addChannel"
        />
        <Button type="button" :disabled="addBusy" @click="addChannel">
          {{ addBusy ? t('settingsExtra.integrationsLookingUp') : t('settingsExtra.integrationsAddChannel') }}
        </Button>
      </div>
      <p v-if="addError" class="text-xs text-amber-300">{{ addError }}</p>
      <p v-else-if="addSuccess" class="text-xs text-emerald-300">{{ addSuccess }}</p>
    </div>

    <div v-if="channels.length === 0" class="rounded-lg bg-inset px-3 py-4 text-sm text-zinc-500">
      {{ t('settingsExtra.integrationsNoChannels') }}
    </div>
    <ul v-else class="space-y-2">
      <li
        v-for="channel in channels"
        :key="channel.channelId"
        class="relative flex items-start gap-3 rounded-lg border border-white/5 bg-inset/60 px-3 py-2"
      >
        <img
          v-if="youtubeChannelAvatarImgSrc(channel.channelAvatarUrl, channel.channelId)"
          class="mt-0.5 h-9 w-9 rounded-full object-cover"
          :src="youtubeChannelAvatarImgSrc(channel.channelAvatarUrl, channel.channelId)!"
          alt=""
          width="36"
          height="36"
          @error="onYoutubeChannelAvatarImgError($event, channel.channelAvatarUrl)"
        />
        <span v-else class="mt-0.5 grid h-9 w-9 place-items-center rounded-full bg-ghost text-xs text-zinc-500">?</span>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <p class="truncate text-sm font-semibold text-zinc-100">{{ channel.channelName }}</p>
            <span
              v-if="channel.channelId === defaultId"
              class="inline-flex items-center gap-1 rounded bg-brand/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand"
            >
              <Star :size="10" />
              {{ t('settingsExtra.integrationsDefaultBadge') }}
            </span>
          </div>
          <p class="truncate text-xs text-zinc-500">
            <span v-if="channel.channelHandle">@{{ channel.channelHandle }} · </span>
            {{ channel.channelSubscriberCount || t('settingsExtra.integrationsSubscribersUnavailable') }}
          </p>
          <p class="text-[11px] text-zinc-600">{{ t('settingsExtra.integrationsUpdated', { when: formatUpdated(channel.updatedAt) }) }}</p>
        </div>
        <div class="relative shrink-0" @click.stop>
          <Button
            variant="ghost"
            size="icon-sm"
            class="focus-ring text-zinc-400 hover:text-zinc-100"
            type="button"
            :aria-label="t('settingsExtra.integrationsChannelActions')"
            :aria-expanded="menuOpenId === channel.channelId"
            @click="menuOpenId = menuOpenId === channel.channelId ? null : channel.channelId"
          >
            <EllipsisVertical :size="16" />
          </Button>
          <div
            v-if="menuOpenId === channel.channelId"
            class="absolute end-0 z-10 mt-1 min-w-[11rem] rounded-lg border border-white/10 bg-elevated py-1 shadow-overlay"
            role="menu"
          >
            <Button
              variant="ghost"
              class="h-auto w-full justify-start rounded-none px-3 py-1.5 text-start text-xs font-normal text-zinc-200 hover:bg-white/5"
              type="button"
              role="menuitem"
              :disabled="channel.channelId === defaultId"
              @click="onSetDefault(channel)"
            >
              {{ t('settingsExtra.integrationsSetDefault') }}
            </Button>
            <Button
              variant="ghost"
              class="h-auto w-full justify-start rounded-none px-3 py-1.5 text-start text-xs font-normal text-zinc-200 hover:bg-white/5"
              type="button"
              role="menuitem"
              :disabled="refreshingId === channel.channelId"
              @click="onRefreshChannel(channel)"
            >
              {{ refreshingId === channel.channelId ? t('settingsExtra.integrationsRefreshing') : t('settingsExtra.integrationsRefreshChannel') }}
            </Button>
            <Button
              variant="ghost"
              class="h-auto w-full justify-start rounded-none px-3 py-1.5 text-start text-xs font-normal text-zinc-200 hover:bg-white/5"
              type="button"
              role="menuitem"
              @click="openChannel(channel)"
            >
              {{ t('settingsExtra.integrationsOpenYoutube') }}
            </Button>
            <Button
              variant="ghost"
              class="h-auto w-full justify-start rounded-none px-3 py-1.5 text-start text-xs font-normal text-amber-300 hover:bg-white/5"
              type="button"
              role="menuitem"
              @click="askRemove(channel)"
            >
              {{ t('settingsExtra.integrationsRemoveChannel') }}
            </Button>
          </div>
        </div>
      </li>
    </ul>

    <h3 class="section-label mt-8">{{ t('settingsExtra.integrationsYoutubeApiSection') }}</h3>
    <SettingsRow
      :label="t('settingsExtra.integrationsMetadataSource')"
      :hint="t('settingsExtra.integrationsMetadataHint')"
      :tooltip="t('settingsExtra.integrationsMetadataTooltip')"
    >
      <span class="text-sm text-zinc-300">{{ t('settingsExtra.integrationsPublicLookup') }}</span>
    </SettingsRow>
    <SettingsRow :label="t('settingsExtra.integrationsApiKey')">
      <span class="text-sm text-zinc-500">{{ t('settingsExtra.integrationsApiNotRequired') }}</span>
    </SettingsRow>
    <p class="mt-1 text-xs text-zinc-500">
      {{ t('settingsExtra.integrationsApiFootnote') }}
    </p>

    <h3 class="section-label mt-8">{{ t('integrations.enginesSection') }}</h3>
    <div class="mb-2 flex justify-end">
      <Button variant="ghost" type="button" :disabled="enginesLoading" @click="refreshEngines">
        <RefreshCw :size="14" :class="{ 'animate-spin': enginesLoading }" />
        {{ t('settingsExtra.integrationsDetectEngines') }}
      </Button>
    </div>
    <div v-if="enginesLoading && !engines" class="space-y-3" aria-busy="true">
      <Skeleton class="h-12 w-full" />
      <Skeleton class="h-12 w-full" />
      <Skeleton class="h-12 w-4/5" />
    </div>
    <template v-else>
      <SettingsRow :label="t('settingsExtra.integrationsFfmpeg')" :hint="ffmpegPath || undefined">
        <span class="max-w-[16rem] truncate text-end text-xs text-zinc-300">
          {{ engines?.ffmpegVersion || (enginesLoading ? t('settingsExtra.integrationsDetecting') : t('common.unavailable')) }}
        </span>
      </SettingsRow>
      <SettingsRow :label="t('settingsExtra.integrationsFfprobe')" :hint="ffprobePath || undefined">
        <span class="max-w-[16rem] truncate text-end text-xs text-zinc-300">
          {{ engines?.ffprobeVersion || (enginesLoading ? t('settingsExtra.integrationsDetecting') : t('common.unavailable')) }}
        </span>
      </SettingsRow>
      <SettingsRow :label="t('settingsExtra.integrationsAiUpscaling')">
        <span class="max-w-[16rem] text-end text-xs text-zinc-300">
          {{
            (engines?.upscalerEngines || [])
              .map((e) => `${e.label}${e.available ? '' : t('settingsExtra.integrationsEncoderOff')}`)
              .join(', ') || '—'
          }}
        </span>
      </SettingsRow>
      <SettingsRow :label="t('settingsExtra.integrationsHwEncoders')" :hint="t('settingsExtra.integrationsHwEncodersHint')">
        <span class="max-w-[16rem] text-end text-xs text-zinc-300">
          {{ (engines?.hardwareEncoders || []).map((e) => e.label).join(', ') || t('settingsExtra.integrationsNoneDetected') }}
        </span>
      </SettingsRow>
    </template>
    <p class="mt-2 text-xs text-zinc-500">
      {{ t('settingsExtra.integrationsPathsFootnote') }}
    </p>

    <AppAlertDialog
      :open="removeOpen"
      :title="t('settingsExtra.integrationsRemoveTitle')"
      :cancel-label="t('common.cancel')"
      :confirm-label="t('common.remove')"
      destructive
      @cancel="removeOpen = false"
      @confirm="confirmRemove"
    >
      <p class="text-sm text-muted-foreground">
        {{ t('settingsExtra.integrationsRemoveIntro') }}
        <strong class="text-foreground">{{ removeTarget?.channelName }}</strong>
        {{ t('settingsExtra.integrationsRemoveFromRegistry') }}
      </p>
      <p class="mt-2 text-xs text-muted-foreground">
        {{ t('settingsExtra.integrationsRemoveCacheNote') }}
      </p>
      <div v-if="removeRefs.length" class="mt-3 rounded-lg bg-muted/40 p-2 text-xs text-amber-200">
        <p class="font-semibold">{{ t('settingsExtra.integrationsReferencedBy', { n: removeRefs.length }) }}</p>
        <ul class="mt-1 list-disc ps-4 text-amber-100/90">
          <li v-for="ref in removeRefs.slice(0, 6)" :key="ref.projectId">{{ ref.projectName }}</li>
        </ul>
        <p class="mt-1">{{ t('settingsExtra.integrationsRefsPreserve') }}</p>
      </div>
    </AppAlertDialog>
  </div>
</template>
