<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ExternalLink, Settings2, RefreshCcw } from '@/lib/riboIcons'
import {
  listSubscribeChannelPreferences,
  onSubscribeChannelsChanged,
  type SubscribeChannelPreference,
} from '../apps/frame-screensaver/lib/subscribeAnimation/subscribeAnimationChannelPreference'
import {
  onYoutubeChannelAvatarImgError,
  refreshYoutubeChannel,
  youtubeChannelAvatarImgSrc,
} from '../lib/youtubeChannelLookup'
import StudioSelect from './studio/StudioSelect.vue'
import { useI18n } from '../i18n'
import { useGlobalSettingsStore } from '../stores/globalSettings'
import { usePlatformStore } from '../stores/platform'
import { Button } from '@/components/shadcn/button'

const props = defineProps<{
  modelValue: string | null
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [channelId: string]
  manage: []
}>()

const { t } = useI18n()
const globalSettings = useGlobalSettingsStore()
const platform = usePlatformStore()
const channels = ref<SubscribeChannelPreference[]>([])
const refreshing = ref(false)

function refreshList(): void {
  channels.value = listSubscribeChannelPreferences()
}

let unsubscribe: (() => void) | null = null

onMounted(() => {
  refreshList()
  unsubscribe = onSubscribeChannelsChanged(refreshList)
})

onUnmounted(() => {
  unsubscribe?.()
})

const selected = computed(() => channels.value.find((c) => c.channelId === props.modelValue) ?? null)
const selectedAvatarSrc = computed(() =>
  youtubeChannelAvatarImgSrc(selected.value?.channelAvatarUrl, selected.value?.channelId),
)

const channelOptions = computed(() => {
  if (channels.value.length === 0) {
    return [{ value: '', label: t('settingsExtra.youtubeSelectorEmpty') }]
  }
  return channels.value.map((channel) => ({
    value: channel.channelId,
    label: channel.channelName,
  }))
})

function onSelect(value: string): void {
  const id = value.trim()
  if (id) emit('update:modelValue', id)
}

function openManage(): void {
  emit('manage')
  globalSettings.openModal('integrations')
}

function openChannel(): void {
  const url = selected.value?.channelUrl
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

async function refreshChannels(): Promise<void> {
  if (refreshing.value || props.disabled) return
  const selectedId = props.modelValue
  const list = selectedId
    ? channels.value.filter((channel) => channel.channelId === selectedId)
    : channels.value
  if (list.length === 0) {
    platform.toast(t('settingsExtra.youtubeSelectorNothingToRefresh'), 'info')
    return
  }
  refreshing.value = true
  try {
    let okCount = 0
    let lastName = ''
    let lastError = ''
    for (const channel of list) {
      const result = await refreshYoutubeChannel(channel.channelId)
      if (result.ok) {
        okCount += 1
        lastName = result.channel.channelName
      } else {
        lastError = result.error
      }
    }
    refreshList()
    if (okCount === 0) {
      platform.toast(lastError || t('settingsExtra.youtubeSelectorRefreshFailed'), 'error')
      return
    }
    // Re-emit selection so the host store reapplies refreshed name/avatar/subs.
    if (props.modelValue) emit('update:modelValue', props.modelValue)
    if (okCount === 1) {
      platform.toast(t('settingsExtra.youtubeSelectorRefreshedOne', { name: lastName }), 'success')
    } else {
      platform.toast(t('settingsExtra.youtubeSelectorRefreshedMany', { count: okCount }), 'success')
    }
  } catch (error) {
    platform.toast(
      error instanceof Error ? error.message : t('settingsExtra.youtubeSelectorRefreshFailed'),
      'error',
    )
  } finally {
    refreshing.value = false
  }
}
</script>

<template>
  <div class="youtube-channel-selector">
    <div v-if="selected" class="youtube-channel-selector__current">
      <img
        v-if="selectedAvatarSrc"
        class="youtube-channel-selector__avatar"
        :src="selectedAvatarSrc"
        alt=""
        width="28"
        height="28"
        @error="onYoutubeChannelAvatarImgError($event, selected?.channelAvatarUrl)"
      />
      <span v-else class="youtube-channel-selector__avatar youtube-channel-selector__avatar--empty" aria-hidden="true" />
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-medium text-zinc-100 !mb-0">{{ selected.channelName }}</p>
        <p v-if="selected.channelHandle" class="truncate text-xs text-zinc-500">@{{ selected.channelHandle }}</p>
      </div>
      <Button
        v-if="selected.channelUrl"
        variant="ghost"
        size="icon"
        class="focus-ring"
        type="button"
        :aria-label="t('settingsExtra.youtubeSelectorOpen')"
        @click="openChannel"
      >
        <ExternalLink :size="14" />
      </Button>
    </div>
    <StudioSelect
      :model-value="modelValue ?? ''"
      :options="channelOptions"
      trigger-class="field mt-2 w-full"
      :disabled="disabled || channels.length === 0"
      :aria-label="t('settingsExtra.youtubeSelectorLabel')"
      @update:model-value="onSelect"
    />

    <div class="flex items-center gap-1">
      <Button
        variant="link"
        class="mt-1 h-auto p-0 text-xs font-semibold text-brand"
        type="button"
        :disabled="disabled"
        @click="openManage"
      >
        <span class="inline-flex items-center gap-1">
          <Settings2 :size="12" />
          {{ t('settingsExtra.youtubeSelectorManage') }}
        </span>
      </Button>

      <Button
        variant="link"
        class="mt-1 ms-auto h-auto p-0 text-xs font-semibold text-brand"
        type="button"
        :title="t('settingsExtra.youtubeSelectorRefresh')"
        :aria-label="t('settingsExtra.youtubeSelectorRefresh')"
        :disabled="disabled || refreshing || channels.length === 0"
        @click="void refreshChannels()"
      >
        <span class="inline-flex items-center gap-1">
          <RefreshCcw :size="12" :class="refreshing ? 'animate-spin' : undefined" />
          <span class="sr-only">{{ refreshing ? t('settingsExtra.youtubeSelectorRefreshing') : t('settingsExtra.youtubeSelectorRefresh') }}</span>
        </span>
      </Button>
    </div>
  </div>
</template>
