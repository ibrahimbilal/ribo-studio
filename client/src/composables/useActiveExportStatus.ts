import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { shortsEditorMode } from '../apps/image-motion-shorts/lib/shortsMode'
import { useScreensaverExportStatus } from '../apps/frame-screensaver/composables/useScreensaverExportStatus'
import { useImageMotionExportStatus } from '../apps/image-motion-shorts/composables/useImageMotionExportStatus'
import { useRankingExportStatus } from './useRankingExportStatus'

export function useActiveExportStatus() {
  const route = useRoute()
  const ranking = useRankingExportStatus()
  const imageMotion = useImageMotionExportStatus()
  const screensaver = useScreensaverExportStatus()

  function current() {
    if (route.name === 'screensaver') return screensaver
    if (route.name === 'shorts') {
      return shortsEditorMode.value === 'image-motion' ? imageMotion : ranking
    }
    return null
  }

  const visible = computed(() => current()?.visible.value ?? false)
  const rows = computed(() => current()?.rows.value ?? [])
  const progress = computed(() => current()?.progress.value ?? null)
  const tone = computed(() => current()?.tone.value ?? 'active')

  return { visible, rows, progress, tone }
}