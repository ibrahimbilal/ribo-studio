import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  attachDeviceChangeListener,
  listMicrophoneDevices,
  queryMicrophonePermission,
  type MicrophoneDevice,
  type MicrophonePermissionState,
} from '../apps/storyflow-studio/lib/microphoneManager'

export function useMicrophoneDevices(): {
  micDevices: ReturnType<typeof ref<MicrophoneDevice[]>>
  micPermission: ReturnType<typeof ref<MicrophonePermissionState>>
  refreshMicrophones: () => Promise<void>
} {
  const micDevices = ref<MicrophoneDevice[]>([])
  const micPermission = ref<MicrophonePermissionState>('unknown')

  async function refreshMicrophones(): Promise<void> {
    micPermission.value = await queryMicrophonePermission()
    micDevices.value = await listMicrophoneDevices()
  }

  let detachDevices: () => void = () => undefined

  onMounted(() => {
    void refreshMicrophones()
    detachDevices = attachDeviceChangeListener(() => {
      void refreshMicrophones()
    })
  })

  onBeforeUnmount(() => {
    detachDevices()
  })

  return { micDevices, micPermission, refreshMicrophones }
}