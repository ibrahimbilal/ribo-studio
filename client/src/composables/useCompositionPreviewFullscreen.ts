import { nextTick, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

function documentFullscreenElement(): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null }
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null
}

async function requestElementFullscreen(element: HTMLElement): Promise<void> {
  if (element.requestFullscreen) {
    await element.requestFullscreen()
    return
  }
  const legacy = element as HTMLElement & { webkitRequestFullscreen?: () => void }
  if (legacy.webkitRequestFullscreen) {
    legacy.webkitRequestFullscreen()
  }
}

/** Native + immersive fallback fullscreen for composition preview wells (Screensaver-style). */
export function useCompositionPreviewFullscreen(shell: Ref<HTMLElement | null>, onLayoutChange: () => void) {
  const fullscreen = ref(false)
  const immersiveFullscreen = ref(false)

  function syncFullscreenState() {
    const host = shell.value
    const native = Boolean(host && documentFullscreenElement() === host)
    fullscreen.value = native || immersiveFullscreen.value
  }

  function exitPreviewFullscreen() {
    const host = shell.value
    if (host && documentFullscreenElement() === host) void document.exitFullscreen()
    if (immersiveFullscreen.value) {
      immersiveFullscreen.value = false
      syncFullscreenState()
      void nextTick(() => {
        onLayoutChange()
        requestAnimationFrame(onLayoutChange)
      })
    }
  }

  async function toggleFullscreen() {
    const host = shell.value
    if (!host) return
    if (documentFullscreenElement() === host || immersiveFullscreen.value) {
      exitPreviewFullscreen()
      return
    }
    try {
      await requestElementFullscreen(host)
    } catch {
      immersiveFullscreen.value = true
      syncFullscreenState()
      void nextTick(() => {
        onLayoutChange()
        requestAnimationFrame(onLayoutChange)
      })
    }
  }

  function onFullscreenChange() {
    syncFullscreenState()
    void nextTick(() => {
      onLayoutChange()
      requestAnimationFrame(onLayoutChange)
    })
  }

  function onImmersiveKey(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !immersiveFullscreen.value) return
    if (documentFullscreenElement()) return
    event.preventDefault()
    exitPreviewFullscreen()
  }

  onMounted(() => {
    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.addEventListener('webkitfullscreenchange', onFullscreenChange)
    window.addEventListener('keydown', onImmersiveKey)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('fullscreenchange', onFullscreenChange)
    document.removeEventListener('webkitfullscreenchange', onFullscreenChange)
    window.removeEventListener('keydown', onImmersiveKey)
    exitPreviewFullscreen()
  })

  function previewHostBox(host: HTMLElement): { width: number; height: number } {
    let width = host.clientWidth
    let height = host.clientHeight
    if (fullscreen.value && (width < 240 || height < 180)) {
      width = window.innerWidth
      height = window.innerHeight
    }
    return { width, height }
  }

  return {
    fullscreen,
    immersiveFullscreen,
    toggleFullscreen,
    exitPreviewFullscreen,
    previewHostBox,
  }
}