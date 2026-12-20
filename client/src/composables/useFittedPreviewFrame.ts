import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'

/** Fit an export-sized Shorts frame into the preview well without CSS transform scale. */
export function useFittedPreviewFrame(frameWidth: Ref<number>, frameHeight: Ref<number>) {
  const root = ref<HTMLElement | null>(null)
  const player = ref<HTMLElement | null>(null)
  const controlsEl = ref<HTMLElement | null>(null)
  const fullscreen = ref(false)
  const display = ref({ width: 1, height: 1 })
  let resizeObserver: ResizeObserver | null = null

  const frameAspectStyle = computed(() => ({
    aspectRatio: `${frameWidth.value} / ${frameHeight.value}`,
  }))
  const displayStyle = computed(() => ({
    width: `${display.value.width}px`,
    height: `${display.value.height}px`,
  }))

  function measure() {
    const box = player.value ?? root.value
    if (!box || box.clientWidth < 20 || box.clientHeight < 20) return
    const width = Math.max(1, frameWidth.value)
    const height = Math.max(1, frameHeight.value)
    if (fullscreen.value) {
      const chrome = controlsEl.value?.offsetHeight ?? 68
      const availableH = Math.max(40, box.clientHeight - chrome)
      const scale = Math.min(box.clientWidth / width, availableH / height)
      display.value = { width: Math.max(1, width * scale), height: Math.max(1, height * scale) }
      return
    }
    const scale = Math.min(box.clientWidth / width, box.clientHeight / height)
    display.value = { width: Math.max(1, width * scale), height: Math.max(1, height * scale) }
  }

  function toggleFullscreen() {
    const node = player.value
    if (!node) return
    if (document.fullscreenElement === node) void document.exitFullscreen()
    else void node.requestFullscreen()
  }

  function onFullscreenChange() {
    fullscreen.value = document.fullscreenElement === player.value
    void nextTick(() => {
      measure()
      requestAnimationFrame(measure)
    })
  }

  onMounted(() => {
    measure()
    resizeObserver = new ResizeObserver(() => measure())
    if (root.value) resizeObserver.observe(root.value)
    if (player.value) resizeObserver.observe(player.value)
    if (controlsEl.value) resizeObserver.observe(controlsEl.value)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    void nextTick(measure)
  })

  onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    document.removeEventListener('fullscreenchange', onFullscreenChange)
    if (document.fullscreenElement === player.value) void document.exitFullscreen()
  })

  watch([frameWidth, frameHeight], () => measure())

  return {
    root,
    player,
    controlsEl,
    fullscreen,
    display,
    displayStyle,
    frameAspectStyle,
    measure,
    toggleFullscreen,
  }
}
