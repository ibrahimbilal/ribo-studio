import { ref, watch } from 'vue'

export type ShortsEditorMode = 'ranking' | 'image-motion'

const KEY = 'vf-shorts-mode'

export function loadShortsMode(): ShortsEditorMode {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === 'image-motion') return 'image-motion'
  } catch {
    /* ignore */
  }
  return 'ranking'
}

/** Shell header + Shorts view; persisted to localStorage. */
export const shortsEditorMode = ref<ShortsEditorMode>(loadShortsMode())

watch(shortsEditorMode, (mode) => {
  try {
    localStorage.setItem(KEY, mode)
  } catch {
    /* ignore */
  }
})

export function saveShortsMode(mode: ShortsEditorMode): void {
  shortsEditorMode.value = mode
}