<script setup lang="ts">
import { Button } from '@/components/shadcn/button'
import { APP_LANGUAGES, type AppLanguage } from '@shared/globalSettings'
import { isUsableMicrophoneDeviceId } from '@shared/storyflowMicrophoneDevice'
import StudioSelect from '../studio/StudioSelect.vue'
import ToggleSwitch from '../ToggleSwitch.vue'
import { useI18n } from '../../i18n'
import { useMicrophoneDevices } from '../../lib/useMicrophoneDevices'
import { useGlobalSettingsStore } from '../../stores/globalSettings'
import SettingsRow from './SettingsRow.vue'
import { computed } from 'vue'

const store = useGlobalSettingsStore()
const { t } = useI18n()
const { micDevices, micPermission, refreshMicrophones } = useMicrophoneDevices()

const languageOptions = computed(() =>
  APP_LANGUAGES.map((item) => ({ value: item.id, label: item.nativeLabel })),
)

const microphoneOptions = computed(() => [
  { value: '', label: t('general.microphoneSystemDefault') },
  ...micDevices.value.map((device) => ({ value: device.deviceId, label: device.label })),
])

function onMicrophoneChange(value: string): void {
  store.patchGeneral({
    microphoneDeviceId: isUsableMicrophoneDeviceId(value) ? value : null,
  })
}

async function onRefreshMicrophones(): Promise<void> {
  await refreshMicrophones()
}

async function onDesktopNotifications(value: boolean): Promise<void> {
  if (value && typeof Notification !== 'undefined' && Notification.permission === 'default') {
    try {
      await Notification.requestPermission()
    } catch {
      // Permission prompt may be blocked.
    }
  }
  store.patchGeneral({ desktopNotifications: value })
}
</script>

<template>
  <div>
    <h3 class="section-label">{{ t('general.section') }}</h3>
    <SettingsRow :label="t('general.language')" :hint="t('general.languageHint')">
      <StudioSelect
        :model-value="store.general.language"
        :options="languageOptions"
        :aria-label="t('general.language')"
        @update:model-value="store.patchGeneral({ language: $event as AppLanguage })"
      />
    </SettingsRow>
    <SettingsRow
      :label="t('general.desktopNotifications')"
      :hint="t('general.desktopNotificationsHint')"
      :tooltip="t('general.desktopNotificationsTooltip')"
    >
      <ToggleSwitch
        :model-value="store.general.desktopNotifications"
        :aria-label="t('general.desktopNotifications')"
        @update:model-value="onDesktopNotifications"
      />
    </SettingsRow>
    <SettingsRow
      :label="t('general.exportCompletionNotifications')"
      :hint="t('general.exportCompletionNotificationsHint')"
    >
      <ToggleSwitch
        :model-value="store.general.exportCompletionNotifications"
        :aria-label="t('general.exportCompletionNotifications')"
        @update:model-value="store.patchGeneral({ exportCompletionNotifications: $event })"
      />
    </SettingsRow>
    <SettingsRow :label="t('general.rememberLastApp')" :hint="t('general.rememberLastAppHint')">
      <ToggleSwitch
        :model-value="store.general.rememberLastApp"
        :aria-label="t('general.rememberLastApp')"
        @update:model-value="store.patchGeneral({ rememberLastApp: $event })"
      />
    </SettingsRow>
    <h3 class="section-label mt-6">{{ t('general.microphoneSection') }}</h3>
    <SettingsRow :label="t('general.microphone')" :hint="t('general.microphoneHint')">
      <div class="flex min-w-0 flex-col items-end gap-2">
        <StudioSelect
          :model-value="store.general.microphoneDeviceId ?? ''"
          :options="microphoneOptions"
          trigger-class="w-full min-w-[12rem] max-w-xs"
          :aria-label="t('general.microphone')"
          @update:model-value="onMicrophoneChange"
        />
        <Button variant="outline"
          class="text-xs" type="button" @click="onRefreshMicrophones">
          {{ t('general.microphoneRefresh') }}
        </Button>
      </div>
    </SettingsRow>
    <p v-if="micDevices.length === 0" class="-mt-2 text-xs text-zinc-500">{{ t('general.microphoneNone') }}</p>
    <p v-if="micPermission === 'denied'" class="-mt-2 text-xs text-rose-400">{{ t('general.microphonePermissionDenied') }}</p>
    <p v-if="micPermission === 'unsupported'" class="-mt-2 text-xs text-rose-400">{{ t('general.microphoneUnsupported') }}</p>
    <div class="mt-4">
      <Button variant="outline" type="button" @click="store.resetGeneral()">
        {{ t('general.reset') }}
      </Button>
    </div>
  </div>
</template>
