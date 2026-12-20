<script setup lang="ts">
import {
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  Check,
  Crop,
  Expand,
  Maximize,
  Minimize,
  Pause,
  Play,
  Redo2,
  RefreshCw,
  RotateCcw,
  Scan,
  Shrink,
  Undo2,
  ZoomIn,
  ZoomOut,
} from '@/lib/riboIcons'
import { Button } from '@/components/shadcn/button'
import { Slider } from '@/components/shadcn/slider'
import StudioNumberField from '../../../components/studio/StudioNumberField.vue'
import { storeToRefs } from 'pinia'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useScreensaverDrawScheduler } from '../composables/useScreensaverDrawScheduler'
import { imageContains } from '../lib/composeCanvas'
import { createCanvas2DScreensaverRenderer, createScreensaverRenderer } from '../lib/render/createScreensaverRenderer'
import { createWebGL2ScreensaverRenderer } from '../lib/render/createWebGL2ScreensaverRenderer'
import type { ScreensaverImageRenderer, ScreensaverRenderInput } from '../lib/render/types'
import { useScreensaverStore } from '../stores/screensaver'
import { BRAND } from '../../../lib/brand'
import { useI18n } from '../../../i18n'
import { S } from '../lib/screensaverI18n'
import { drawSubscribeAnimationOnPreviewOverlay } from '../lib/subscribeAnimation/subscribeAnimationCanvasPreview'

const store = useScreensaverStore()
const { t } = useI18n()
const { previewRenderer } = storeToRefs(store)
const shell = ref<HTMLElement | null>(null)
const shellHeight = ref(180)
const desktopPreview = ref(false)
const fullscreen = ref(false)
/** In-app fullscreen when the browser blocks element.requestFullscreen (e.g. some embedded hosts). */
const immersiveFullscreen = ref(false)
let desktopPreviewMq: MediaQueryList | null = null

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

function syncDesktopPreview(): void {
  desktopPreview.value = desktopPreviewMq?.matches ?? false
}

function previewHostBox(host: HTMLElement): { width: number; height: number } {
  let width = host.clientWidth
  let height = host.clientHeight
  if (fullscreen.value && (width < 240 || height < 180)) {
    width = window.innerWidth
    height = window.innerHeight
  }
  return { width, height }
}

function previewPixelSize(boxW: number, boxH: number): { width: number; height: number } {
  const widthCap = Math.max(240, boxW)
  const useLargeLayout = fullscreen.value || (desktopPreview.value && boxH >= 120)
  if (!useLargeLayout) {
    const height = Math.round((widthCap * 9) / 16)
    return { width: widthCap, height }
  }
  let width = widthCap
  let height = Math.round((width * 9) / 16)
  if (height > boxH) {
    height = Math.max(180, boxH)
    width = Math.round((height * 16) / 9)
  }
  return { width, height }
}
const previewCanvas = ref<HTMLCanvasElement | null>(null)
/** New DOM canvas per backend switch (WebGL and 2D cannot share one canvas). */
const previewCanvasKey = ref(0)
const overlayCanvas = ref<HTMLCanvasElement | null>(null)
const media = ref<CanvasImageSource | null>(null)
const mediaWidth = ref(0)
const mediaHeight = ref(0)
const selected = ref(false)
const zoom = ref(1)
const panX = ref(0)
const panY = ref(0)
let renderer: ScreensaverImageRenderer | null = null
const scheduler = useScreensaverDrawScheduler(() => renderer)
function webGlBlockedBySession(): boolean {
  try {
    return sessionStorage.getItem('ribo-screensaver-webgl-failed') === '1'
  } catch {
    return false
  }
}

function rendererLifecycleOptions() {
  return {
    onRestoreFailed: () => {
      if (store.previewRenderer === 'auto') {
        try {
          sessionStorage.setItem('ribo-screensaver-webgl-failed', '1')
        } catch {
          // ignore
        }
      }
      void remountPreviewRenderer()
    },
  }
}

async function remountPreviewRenderer(): Promise<void> {
  scheduler.cancel()
  renderer?.dispose()
  renderer = null
  previewCanvasKey.value += 1
  await nextTick()
  await mountRenderer()
  resize()
}

async function mountRenderer(): Promise<void> {
  const preview = previewCanvas.value
  if (!preview) return
  const mode = store.previewRenderer
  const lifecycle = rendererLifecycleOptions()
  if (mode === 'canvas2d') {
    renderer = await createCanvas2DScreensaverRenderer(preview)
  } else if (mode === 'webgl2') {
    try {
      renderer = await createWebGL2ScreensaverRenderer(preview, lifecycle)
    } catch {
      renderer = await createCanvas2DScreensaverRenderer(preview)
    }
  } else if (webGlBlockedBySession()) {
    renderer = await createCanvas2DScreensaverRenderer(preview)
  } else {
    renderer = await createScreensaverRenderer(preview, lifecycle)
  }
  if (shell.value) {
    const { width, height } = previewPixelSize(shell.value.clientWidth, shell.value.clientHeight)
    shellHeight.value = height
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    renderer.resize(width, height, Math.round(width * ratio), Math.round(height * ratio))
  }
  store.setPreviewRendererActive(renderer.backend)
  draw()
}
let gesture: null | { kind: 'move' | 'scale' | 'rotate'; startX: number; startY: number; originX: number; originY: number; originW: number; originH: number; originRot: number; startAngle: number } = null
let cropGesture: null | { kind: 'move' | 'resize'; handle: string; start: { x: number; y: number; w: number; h: number }; pointer: { x: number; y: number } } = null
let pointers = new Map<number, { x: number; y: number }>()
let pinch: { dist: number; zoom: number } | null = null

const cropAspects = computed(
  () =>
    [
      ['free', t(S('canvas.cropAspects.free'))],
      ['16:9', t(S('canvas.cropAspects.r169'))],
      ['4:3', t(S('canvas.cropAspects.r43'))],
      ['3:2', t(S('canvas.cropAspects.r32'))],
      ['1:1', t(S('canvas.cropAspects.r11'))],
      ['original', t(S('canvas.cropAspects.original'))],
      ['custom', t(S('canvas.cropAspects.custom'))],
    ] as const,
)

const viewLabel = computed(() => `${Math.round(zoom.value * 100)}%`)
const playing = ref(false)
const subscribePreviewTime = ref(0)
let subscribePreviewRaf = 0
let subscribePreviewStarted = 0

function showSubscribeOnCanvas(): boolean {
  return (
    Boolean(store.subscribeAnimation.enabled && store.subscribeAnimation.previewOnCanvas) &&
    (store.mediaKind === 'image' || store.mediaKind === 'video') &&
    Boolean(store.objectUrl) &&
    !store.cropEditing
  )
}

function stopSubscribePreviewLoop() {
  cancelAnimationFrame(subscribePreviewRaf)
  subscribePreviewRaf = 0
}

function advanceSubscribePreviewTime(now = performance.now()): void {
  const duration = store.subscribeAnimation.durationSec
  subscribePreviewTime.value = duration > 0 ? ((now - subscribePreviewStarted) / 1000) % duration : 0
}

function subscribeVideoPlaying(): boolean {
  return Boolean(previewVideo && !previewVideo.paused)
}

function startSubscribePreviewLoop() {
  stopSubscribePreviewLoop()
  if (!showSubscribeOnCanvas()) return
  subscribePreviewStarted = performance.now()
  const tick = (now: number) => {
    if (!showSubscribeOnCanvas()) {
      stopSubscribePreviewLoop()
      return
    }
    advanceSubscribePreviewTime(now)
    // While video is playing, the video RAF drives overlay via `draw()`; when paused or on stills, redraw here.
    if (store.mediaKind !== 'video' || !subscribeVideoPlaying()) {
      redrawSubscribePreviewOverlayOnly()
    }
    subscribePreviewRaf = requestAnimationFrame(tick)
  }
  subscribePreviewRaf = requestAnimationFrame(tick)
}

function syncSubscribePreviewLoop() {
  if (showSubscribeOnCanvas()) startSubscribePreviewLoop()
  else stopSubscribePreviewLoop()
}

function drawSubscribeAnimationOverlay(ctx: CanvasRenderingContext2D, element: HTMLCanvasElement) {
  if (!showSubscribeOnCanvas()) return
  drawSubscribeAnimationOnPreviewOverlay({
    ctx,
    overlay: element,
    outputWidth: store.outputWidth,
    outputHeight: store.outputHeight,
    settings: store.subscribeAnimation,
    timeSec: subscribePreviewTime.value,
    mapPoint: (nx, ny) => forward(nx, ny, element),
  })
}

function drawPreviewOverlayContents(ctx: CanvasRenderingContext2D, element: HTMLCanvasElement) {
  if (store.objectUrl) drawOutputFrameBorder(ctx, element)
  drawSubscribeAnimationOverlay(ctx, element)
  if (selected.value && media.value) drawHandles(ctx, element)
}

function redrawSubscribePreviewOverlayOnly() {
  const overlay = overlayCanvas.value
  if (!overlay || store.cropEditing) return
  const ctx = overlay.getContext('2d')
  if (!ctx) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, overlay.width, overlay.height)
  drawPreviewOverlayContents(ctx, overlay)
}

let videoPreviewRaf = 0

function stopVideoPreviewLoop() {
  cancelAnimationFrame(videoPreviewRaf)
  videoPreviewRaf = 0
}

function startVideoPreviewLoop(video: HTMLVideoElement) {
  stopVideoPreviewLoop()
  const tick = () => {
    if (video !== previewVideo || video.paused) {
      stopVideoPreviewLoop()
      return
    }
    advanceSubscribePreviewTime()
    draw()
    videoPreviewRaf = requestAnimationFrame(tick)
  }
  videoPreviewRaf = requestAnimationFrame(tick)
}

function togglePlay() {
  const video = media.value
  if (!(video instanceof HTMLVideoElement)) return
  if (video.paused) {
    void video.play().then(() => {
      playing.value = true
      startVideoPreviewLoop(video)
    })
  } else {
    video.pause()
    playing.value = false
    stopVideoPreviewLoop()
  }
}

let mediaLoadId = 0
let previewVideo: HTMLVideoElement | null = null

function loadMedia(url: string | null, kind: 'image' | 'video' | null) {
  const loadId = ++mediaLoadId
  stopVideoPreviewLoop()
  if (previewVideo) {
    previewVideo.pause()
    previewVideo.removeAttribute('src')
    previewVideo.load()
    previewVideo = null
  }
  media.value = null
  mediaWidth.value = 0
  mediaHeight.value = 0
  playing.value = false
  selected.value = false
  if (!url || !kind) {
    resetView()
    draw()
    return
  }
  if (kind === 'image') {
    const image = new Image()
    image.onload = () => {
      if (loadId !== mediaLoadId) return
      media.value = image
      mediaWidth.value = image.naturalWidth
      mediaHeight.value = image.naturalHeight
      draw()
    }
    image.src = url
    return
  }
  const video = document.createElement('video')
  previewVideo = video
  video.muted = true
  video.playsInline = true
  video.loop = true
  video.preload = 'auto'
  video.onloadeddata = () => {
    if (loadId !== mediaLoadId) return
    media.value = video
    mediaWidth.value = video.videoWidth
    mediaHeight.value = video.videoHeight
    draw()
    void video.play().then(() => {
      if (loadId !== mediaLoadId) return
      playing.value = true
      syncSubscribePreviewLoop()
      startVideoPreviewLoop(video)
    })
  }
  video.src = url
}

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
      resize()
      requestAnimationFrame(resize)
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
      resize()
      requestAnimationFrame(resize)
    })
  }
}

function onFullscreenChange() {
  syncFullscreenState()
  void nextTick(() => {
    resize()
    requestAnimationFrame(resize)
  })
}

function resize() {
  const preview = previewCanvas.value
  const overlay = overlayCanvas.value
  const host = shell.value
  if (!preview || !overlay || !host) return
  const box = previewHostBox(host)
  const { width, height } = previewPixelSize(box.width, box.height)
  shellHeight.value = height
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const pixelWidth = Math.round(width * ratio)
  const pixelHeight = Math.round(height * ratio)
  for (const element of [preview, overlay]) {
    element.style.width = `${width}px`
    element.style.height = `${height}px`
    element.width = pixelWidth
    element.height = pixelHeight
  }
  renderer?.resize(width, height, pixelWidth, pixelHeight)
  draw()
}

function buildRenderInput(): ScreensaverRenderInput {
  return {
    composition: store.composition,
    compareAdjustments: store.compareAdjustments,
    frame: store.frameImage,
    source: media.value,
    sourceWidth: mediaWidth.value,
    sourceHeight: mediaHeight.value,
    view: { panX: panX.value, panY: panY.value, zoom: zoom.value },
    previewReducedQuality: store.previewInteracting,
  }
}

function draw() {
  const preview = previewCanvas.value
  const overlay = overlayCanvas.value
  if (!preview || !overlay) return
  const octx = overlay.getContext('2d')
  if (!octx) return
  if (store.cropEditing && media.value) {
    octx.setTransform(1, 0, 0, 1, 0, 0)
    octx.clearRect(0, 0, overlay.width, overlay.height)
    const pctx = preview.getContext('2d')
    pctx?.clearRect(0, 0, preview.width, preview.height)
    drawCrop(octx, overlay)
    return
  }
  scheduler.scheduleDraw(() => buildRenderInput(), () => {
    const ctx = overlay.getContext('2d')
    if (!ctx) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, overlay.width, overlay.height)
    drawPreviewOverlayContents(ctx, overlay)
  })
}

function drawOutputFrameBorder(ctx: CanvasRenderingContext2D, element: HTMLCanvasElement) {
  const corners = [
    forward(0, 0, element),
    forward(1, 0, element),
    forward(1, 1, element),
    forward(0, 1, element),
  ]
  const w = element.width
  const h = element.height
  const viewChanged =
    Math.abs(zoom.value - 1) > 0.004 || Math.abs(panX.value) > 0.001 || Math.abs(panY.value) > 0.001

  if (viewChanged) {
    ctx.save()
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)'
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.moveTo(corners[0].x, corners[0].y)
    for (let i = 1; i < corners.length; i += 1) ctx.lineTo(corners[i].x, corners[i].y)
    ctx.closePath()
    ctx.fill('evenodd')
    ctx.restore()
  }

  ctx.save()
  ctx.strokeStyle = '#F4320B'
  ctx.lineWidth = Math.max(2, Math.round(Math.min(w, h) / 360))
  ctx.setLineDash([10, 8])
  ctx.beginPath()
  corners.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)))
  ctx.closePath()
  ctx.stroke()
  ctx.restore()
}

function drawCrop(ctx: CanvasRenderingContext2D, element: HTMLCanvasElement) {
  const box = sourceBox(element)
  ctx.fillStyle = '#101114'
  ctx.fillRect(0, 0, element.width, element.height)
  if (media.value) ctx.drawImage(media.value, box.x, box.y, box.w, box.h)
  const crop = store.composition.crop
  const rect = {
    x: box.x + crop.x * box.w,
    y: box.y + crop.y * box.h,
    w: crop.w * box.w,
    h: crop.h * box.h,
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)'
  ctx.fillRect(0, 0, element.width, element.height)
  ctx.save()
  ctx.beginPath()
  ctx.rect(rect.x, rect.y, rect.w, rect.h)
  ctx.clip()
  ctx.clearRect(rect.x, rect.y, rect.w, rect.h)
  if (media.value) ctx.drawImage(media.value, box.x, box.y, box.w, box.h)
  ctx.restore()
  ctx.strokeStyle = BRAND
  ctx.lineWidth = 2
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h)
}

function drawHandles(ctx: CanvasRenderingContext2D, element: HTMLCanvasElement) {
  const corners = imageCorners().map((point) => forward(point.x, point.y, element))
  ctx.strokeStyle = BRAND
  ctx.lineWidth = 2
  ctx.beginPath()
  corners.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)))
  ctx.closePath()
  ctx.stroke()
  for (const point of corners) {
    ctx.fillStyle = '#101114'
    ctx.strokeStyle = BRAND
    ctx.fillRect(point.x - 6, point.y - 6, 12, 12)
    ctx.strokeRect(point.x - 6, point.y - 6, 12, 12)
  }
  const top = forward(store.composition.x + store.composition.width / 2, store.composition.y, element)
  const knob = { x: top.x, y: top.y - 28 }
  ctx.beginPath()
  ctx.moveTo(top.x, top.y)
  ctx.lineTo(knob.x, knob.y)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(knob.x, knob.y, 7, 0, Math.PI * 2)
  ctx.fillStyle = BRAND
  ctx.fill()
}

function sourceBox(element: HTMLCanvasElement) {
  const scale = Math.min(element.width / mediaWidth.value, element.height / mediaHeight.value)
  const w = mediaWidth.value * scale
  const h = mediaHeight.value * scale
  return { x: (element.width - w) / 2, y: (element.height - h) / 2, w, h }
}

function imageCorners() {
  const composition = store.composition
  const cx = composition.x + composition.width / 2
  const cy = composition.y + composition.height / 2
  const hw = composition.width / 2
  const hh = composition.height / 2
  const rad = (composition.rotation * Math.PI) / 180
  return [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ].map(([lx, ly]) => ({
    x: cx + lx * Math.cos(rad) - ly * Math.sin(rad),
    y: cy + lx * Math.sin(rad) + ly * Math.cos(rad),
  }))
}

function forward(nx: number, ny: number, element: HTMLCanvasElement) {
  const cx = element.width / 2
  const cy = element.height / 2
  return {
    x: (nx * element.width - cx) * zoom.value + cx + panX.value * element.width,
    y: (ny * element.height - cy) * zoom.value + cy + panY.value * element.height,
  }
}

function normFromEvent(event: PointerEvent): { x: number; y: number } | null {
  const element = overlayCanvas.value
  if (!element) return null
  const rect = element.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * element.width
  const y = ((event.clientY - rect.top) / rect.height) * element.height
  const cx = element.width / 2
  const cy = element.height / 2
  const px = (x - cx - panX.value * element.width) / zoom.value + cx
  const py = (y - cy - panY.value * element.height) / zoom.value + cy
  return { x: px / element.width, y: py / element.height }
}

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0 && event.pointerType === 'mouse') return
  store.setPreviewInteracting(true)
  shell.value?.focus()
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (pointers.size === 2) {
    pinch = { dist: pointerDistance(), zoom: zoom.value }
    gesture = null
    return
  }
  const element = overlayCanvas.value
  if (!element || !shell.value) return
  try {
    shell.value.setPointerCapture(event.pointerId)
  } catch {
    // A pointer that cannot be captured still delivers move and up through the shell.
  }
  if (store.cropEditing) {
    startCrop(event)
    return
  }
  const point = normFromEvent(event)
  if (!point) return
  const handle = hitHandle(event)
  if (handle === 'rotate') {
    const centerX = store.composition.x + store.composition.width / 2
    const centerY = store.composition.y + store.composition.height / 2
    gesture = {
      kind: 'rotate',
      startX: point.x,
      startY: point.y,
      originX: store.composition.x,
      originY: store.composition.y,
      originW: store.composition.width,
      originH: store.composition.height,
      originRot: store.composition.rotation,
      startAngle: Math.atan2(point.y - centerY, point.x - centerX),
    }
    selected.value = true
    return
  }
  if (handle === 'scale') {
    gesture = {
      kind: 'scale',
      startX: point.x,
      startY: point.y,
      originX: store.composition.x,
      originY: store.composition.y,
      originW: store.composition.width,
      originH: store.composition.height,
      originRot: store.composition.rotation,
      startAngle: 0,
    }
    selected.value = true
    return
  }
  if (imageContains(store.composition, point.x, point.y)) {
    selected.value = true
    gesture = {
      kind: 'move',
      startX: point.x,
      startY: point.y,
      originX: store.composition.x,
      originY: store.composition.y,
      originW: store.composition.width,
      originH: store.composition.height,
      originRot: store.composition.rotation,
      startAngle: 0,
    }
  }
}

function onPointerMove(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (pinch && pointers.size >= 2) {
    const dist = pointerDistance()
    if (pinch.dist > 0) zoom.value = clamp(pinch.zoom * (dist / pinch.dist), 0.25, 4)
    draw()
    return
  }
  if (cropGesture) {
    moveCrop(event)
    return
  }
  if (!gesture) return
  const point = normFromEvent(event)
  if (!point) return
  const composition = { ...store.composition }
  if (gesture.kind === 'move') {
    composition.x = gesture.originX + (point.x - gesture.startX)
    composition.y = gesture.originY + (point.y - gesture.startY)
  } else if (gesture.kind === 'scale') {
    const centerX = gesture.originX + gesture.originW / 2
    const centerY = gesture.originY + gesture.originH / 2
    const start = Math.hypot(gesture.startX - centerX, gesture.startY - centerY) || 0.001
    const next = Math.hypot(point.x - centerX, point.y - centerY)
    const factor = clamp(next / start, 0.05, 8)
    composition.width = gesture.originW * factor
    composition.height = gesture.originH * factor
    composition.x = centerX - composition.width / 2
    composition.y = centerY - composition.height / 2
  } else {
    const centerX = gesture.originX + gesture.originW / 2
    const centerY = gesture.originY + gesture.originH / 2
    const angle = Math.atan2(point.y - centerY, point.x - centerX)
    let rotation = gesture.originRot + ((angle - gesture.startAngle) * 180) / Math.PI
    if (event.shiftKey) rotation = Math.round(rotation / 15) * 15
    composition.rotation = clamp(rotation, -180, 180)
  }
  store.replaceComposition(composition)
  draw()
}

function onPointerUp(event: PointerEvent) {
  pointers.delete(event.pointerId)
  if (pointers.size < 2) pinch = null
  if (gesture || cropGesture) store.commitComposition()
  gesture = null
  cropGesture = null
  if (pointers.size === 0) store.setPreviewInteracting(false)
}

function hitHandle(event: PointerEvent): 'scale' | 'rotate' | null {
  const element = overlayCanvas.value
  if (!element || !selected.value) return null
  const rect = element.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * element.width
  const y = ((event.clientY - rect.top) / rect.height) * element.height
  const corners = imageCorners().map((point) => forward(point.x, point.y, element))
  if (corners.some((point) => Math.hypot(point.x - x, point.y - y) < 16)) return 'scale'
  const top = forward(store.composition.x + store.composition.width / 2, store.composition.y, element)
  if (Math.hypot(top.x - x, top.y - 28 - y) < 16) return 'rotate'
  return null
}

function startCrop(event: PointerEvent) {
  const element = overlayCanvas.value
  if (!element) return
  const rect = element.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * element.width
  const y = ((event.clientY - rect.top) / rect.height) * element.height
  const box = sourceBox(element)
  const crop = store.composition.crop
  const left = box.x + crop.x * box.w
  const top = box.y + crop.y * box.h
  const right = left + crop.w * box.w
  const bottom = top + crop.h * box.h
  const near = (px: number, py: number) => Math.hypot(px - x, py - y) < 18
  let handle = ''
  if (near(left, top)) handle = 'nw'
  else if (near(right, top)) handle = 'ne'
  else if (near(right, bottom)) handle = 'se'
  else if (near(left, bottom)) handle = 'sw'
  cropGesture = {
    kind: handle ? 'resize' : 'move',
    handle,
    start: { ...crop },
    pointer: { x, y },
  }
}

function moveCrop(event: PointerEvent) {
  const element = overlayCanvas.value
  if (!element || !cropGesture) return
  const rect = element.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * element.width
  const y = ((event.clientY - rect.top) / rect.height) * element.height
  const box = sourceBox(element)
  const dx = (x - cropGesture.pointer.x) / box.w
  const dy = (y - cropGesture.pointer.y) / box.h
  const start = cropGesture.start
  let next = { ...start }
  if (cropGesture.kind === 'move') {
    next.x = clamp(start.x + dx, 0, 1 - start.w)
    next.y = clamp(start.y + dy, 0, 1 - start.h)
  } else {
    if (cropGesture.handle.includes('e')) next.w = clamp(start.w + dx, 0.05, 1 - start.x)
    if (cropGesture.handle.includes('s')) next.h = clamp(start.h + dy, 0.05, 1 - start.y)
    if (cropGesture.handle.includes('w')) {
      next.x = clamp(start.x + dx, 0, start.x + start.w - 0.05)
      next.w = start.w + (start.x - next.x)
    }
    if (cropGesture.handle.includes('n')) {
      next.y = clamp(start.y + dy, 0, start.y + start.h - 0.05)
      next.h = start.h + (start.y - next.y)
    }
    next = lockCrop(next)
  }
  store.replaceComposition({ ...store.composition, crop: next })
  draw()
}

function lockCrop(crop: { x: number; y: number; w: number; h: number }) {
  const ratio = store.cropRatio(mediaWidth.value, mediaHeight.value)
  if (!ratio) return crop
  const pixelRatio = ratio * (mediaHeight.value / Math.max(1, mediaWidth.value))
  let w = crop.w
  let h = w / pixelRatio
  if (h > 1) {
    h = 1
    w = h * pixelRatio
  }
  if (w > 1) {
    w = 1
    h = w / pixelRatio
  }
  return {
    x: clamp(crop.x, 0, 1 - w),
    y: clamp(crop.y, 0, 1 - h),
    w,
    h,
  }
}

function pointerDistance(): number {
  const points = [...pointers.values()]
  if (points.length < 2) return 0
  return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
}

function onWheel(event: WheelEvent) {
  event.preventDefault()
  const next = zoom.value * (event.deltaY > 0 ? 0.9 : 1.1)
  zoom.value = clamp(next, 0.25, 4)
  draw()
}

function nudge(event: KeyboardEvent) {
  if (document.activeElement !== shell.value) return
  if (!event.key.startsWith('Arrow')) return
  event.preventDefault()
  const step = (event.shiftKey ? 10 : 1) / store.outputWidth
  const composition = { ...store.composition }
  if (event.key === 'ArrowLeft') composition.x -= step
  if (event.key === 'ArrowRight') composition.x += step
  if (event.key === 'ArrowUp') composition.y -= step
  if (event.key === 'ArrowDown') composition.y += step
  store.replaceComposition(composition)
  store.commitComposition()
  draw()
}

function resetView() {
  zoom.value = 1
  panX.value = 0
  panY.value = 0
  draw()
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

const VIEW_ZOOM_MIN = 0.25
const VIEW_ZOOM_MAX = 4
const VIEW_ZOOM_STEP = 0.05

function onZoomSliderChange(value: number[] | undefined): void {
  const next = value?.[0]
  if (next === undefined || Number.isNaN(next)) return
  zoom.value = clamp(next, VIEW_ZOOM_MIN, VIEW_ZOOM_MAX)
  draw()
}

watch(
  () => [store.objectUrl, store.mediaKind] as const,
  ([url, kind]) => loadMedia(url, kind),
  { immediate: true },
)
watch(
  () => [store.composition, store.compareAdjustments, store.cropEditing, store.outputWidth, store.outputHeight, store.frameImage],
  () => draw(),
  { deep: true },
)
watch(previewRenderer, () => {
  void remountPreviewRenderer()
})
watch(desktopPreview, () => {
  resize()
})
watch([zoom, panX, panY], () => {
  draw()
})
watch(
  () =>
    [
      store.subscribeAnimation.enabled,
      store.subscribeAnimation.previewOnCanvas,
      store.subscribeAnimation.position,
      store.subscribeAnimation.sizePercent,
      store.subscribeAnimation.edgeDistance,
      store.subscribeAnimation.style,
      store.subscribeAnimation.channelName,
      store.subscribeAnimation.channelSubscriberCount,
      store.mediaKind,
      store.objectUrl,
      store.cropEditing,
      store.outputWidth,
      store.outputHeight,
    ] as const,
  () => {
    syncSubscribePreviewLoop()
    draw()
  },
  { deep: true },
)

let observer: ResizeObserver | null = null
onMounted(() => {
  desktopPreviewMq = window.matchMedia('(min-width: 1024px)')
  syncDesktopPreview()
  desktopPreviewMq.addEventListener('change', syncDesktopPreview)
  void remountPreviewRenderer()
  syncSubscribePreviewLoop()
  observer = new ResizeObserver(() => resize())
  if (shell.value) observer.observe(shell.value)
  shell.value?.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('keydown', nudge)
  document.addEventListener('fullscreenchange', onFullscreenChange)
  document.addEventListener('webkitfullscreenchange', onFullscreenChange)
  window.addEventListener('keydown', onImmersiveKey)
})
onBeforeUnmount(() => {
  stopVideoPreviewLoop()
  stopSubscribePreviewLoop()
  desktopPreviewMq?.removeEventListener('change', syncDesktopPreview)
  desktopPreviewMq = null
  scheduler.cancel()
  renderer?.dispose()
  renderer = null
  observer?.disconnect()
  shell.value?.removeEventListener('wheel', onWheel)
  window.removeEventListener('keydown', nudge)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  document.removeEventListener('webkitfullscreenchange', onFullscreenChange)
  window.removeEventListener('keydown', onImmersiveKey)
  exitPreviewFullscreen()
})

function onImmersiveKey(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !immersiveFullscreen.value) return
  if (documentFullscreenElement()) return
  event.preventDefault()
  exitPreviewFullscreen()
}
</script>

<template>
  <div class="flex min-h-0 w-full flex-1 flex-col">
    <div class="mb-3 flex max-w-full flex-wrap items-center gap-1">
      <span class="text-xs text-zinc-500">{{ viewLabel }}</span>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.zoomOut'))" :title="t(S('canvas.zoomOut'))" @click="zoom = clamp(zoom - 0.1, 0.25, 4); draw()">
        <ZoomOut :size="16" />
      </Button>
      <Slider
        class="w-24 min-w-24 flex-1 sm:w-28 sm:flex-none"
        :model-value="[zoom]"
        :min="VIEW_ZOOM_MIN"
        :max="VIEW_ZOOM_MAX"
        :step="VIEW_ZOOM_STEP"
        :aria-label="t(S('canvas.viewZoom'))"
        @update:model-value="onZoomSliderChange"
      />
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.zoomIn'))" :title="t(S('canvas.zoomIn'))" @click="zoom = clamp(zoom + 0.1, 0.25, 4); draw()">
        <ZoomIn :size="16" />
      </Button>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.fitView'))" :title="t(S('canvas.fitView'))" @click="resetView">
        <Scan :size="16" />
      </Button>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.resetZoom'))" :title="t(S('canvas.resetZoom'))" @click="resetView">
        <RotateCcw :size="16" />
      </Button>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.fitImage'))" :title="t(S('canvas.fitImage'))" @click="store.fitContain(); selected = true">
        <Shrink :size="16" />
      </Button>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.fillCanvas'))" :title="t(S('canvas.fillCanvas'))" @click="store.fitCover(); selected = true">
        <Expand :size="16" />
      </Button>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.centerHorizontal'))" :title="t(S('canvas.centerHorizontal'))" @click="store.centerHorizontal()">
        <AlignHorizontalJustifyCenter :size="16" />
      </Button>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.centerVertical'))" :title="t(S('canvas.centerVertical'))" @click="store.centerVertical()">
        <AlignVerticalJustifyCenter :size="16" />
      </Button>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.reset'))" :title="t(S('canvas.reset'))" @click="store.resetTransform()">
        <RefreshCw :size="16" />
      </Button>
      <Button
        class="px-2 py-1"
        :variant="store.cropEditing ? 'default' : 'ghost'"
        type="button"
        :aria-label="store.cropEditing ? t(S('canvas.doneCropping')) : t(S('canvas.cropToggle'))"
        :title="store.cropEditing ? t(S('canvas.doneCropping')) : t(S('canvas.cropToggle'))"
        @click="store.cropEditing = !store.cropEditing"
      >
        <Check v-if="store.cropEditing" :size="16" />
        <Crop v-else :size="16" />
      </Button>
      <Button
        v-if="store.mediaKind === 'video'"
        class="px-2 py-1"
        type="button"
        :aria-label="playing ? t('common.pause') : t('common.play')"
        :title="playing ? t('common.pause') : t('common.play')"
        @click="togglePlay"
      >
        <Pause v-if="playing" :size="16" />
        <Play v-else :size="16" />
      </Button>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.undo'))" :title="t(S('canvas.undo'))" @click="store.undo()">
        <Undo2 :size="16" />
      </Button>
      <Button variant="ghost" class="px-2 py-1" type="button" :aria-label="t(S('canvas.redo'))" :title="t(S('canvas.redo'))" @click="store.redo()">
        <Redo2 :size="16" />
      </Button>
    </div>
    <div
      v-if="store.cropEditing"
      class="mb-2 flex flex-wrap items-center gap-2"
    >
      <Button
        v-for="item in cropAspects"
        :key="item[0]"
        class="text-xs"
        :variant="store.composition.cropAspect === item[0] ? 'default' : 'ghost'"
        type="button"
        @click="store.setCropAspect(item[0], mediaWidth, mediaHeight)"
      >
        {{ item[1] }}
      </Button>
      <template v-if="store.composition.cropAspect === 'custom'">
        <StudioNumberField
          v-model="store.composition.customAspectW"
          class="w-24"
          :min="1"
          :max="100"
          :aria-label="t(S('canvas.cropAspects.customWidth'))"
          @update:model-value="store.setCropAspect('custom', mediaWidth, mediaHeight)"
        />
        <StudioNumberField
          v-model="store.composition.customAspectH"
          class="w-24"
          :min="1"
          :max="100"
          :aria-label="t(S('canvas.cropAspects.customHeight'))"
          @update:model-value="store.setCropAspect('custom', mediaWidth, mediaHeight)"
        />
      </template>
      <Button variant="ghost" size="xs" type="button" @click="store.resetCrop()">{{ t(S('canvas.cropAspects.reset')) }}</Button>
    </div>
    <Teleport to="body" :disabled="!immersiveFullscreen">
      <div
        ref="shell"
        class="preview-well relative flex w-full max-w-full min-w-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-700 shadow-2xl shadow-[0_18px_55px_color-mix(in_oklch,var(--background)_75%,transparent),0_0_0_1px_color-mix(in_oklch,var(--foreground)_8%,transparent)] max-lg:aspect-video max-lg:max-h-[min(52vh,56vw)] max-lg:shrink-0 max-lg:min-h-[160px] lg:min-h-[180px] lg:min-h-0 lg:flex-1"
        :class="
          immersiveFullscreen
            ? 'fixed inset-0 z-[300] h-[100dvh] w-[100vw] max-h-none max-w-none border-0'
            : fullscreen
              ? 'max-lg:aspect-auto max-lg:max-h-none max-lg:min-h-0 lg:min-h-0 rounded-none border-0'
              : ''
        "
        style="touch-action: none"
        tabindex="0"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
      <div class="preview-well-container absolute inset-0 opacity-40 pointer-events-none bg-size-[32px_32px] bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,transparent_25%,var(--background)_100%)]"></div>
      <canvas
        :key="previewCanvasKey"
        ref="previewCanvas"
        class="absolute top-1/2 left-1/2 block max-h-full max-w-full -translate-x-1/2 -translate-y-1/2"
      />
      <canvas ref="overlayCanvas" class="absolute top-1/2 left-1/2 block max-h-full max-w-full -translate-x-1/2 -translate-y-1/2 touch-none" />
      <p v-if="!store.objectUrl" class="pointer-events-none absolute inset-0 grid place-items-center text-sm text-zinc-500">{{ t(S('canvas.uploadMedia')) }}</p>
      <Button
        type="button"
        variant="ghost"
        class="absolute right-3 bottom-3 z-10 h-auto min-h-0 border border-line bg-elevated/80 px-2 py-1 backdrop-blur-sm"
        :aria-label="fullscreen ? t('common.exitFullscreen') : t('common.fullscreen')"
        :title="fullscreen ? t('common.exitFullscreen') : t('common.fullscreen')"
        @pointerdown.stop
        @click.stop="toggleFullscreen"
      >
        <Minimize v-if="fullscreen" :size="16" />
        <Maximize v-else :size="16" />
      </Button>
      </div>
    </Teleport>
    <p class="mt-2 text-xs text-zinc-500">
      {{ t(S('canvas.help')) }}
      <span v-if="store.subscribeAnimation.enabled && store.subscribeAnimation.previewOnCanvas && (store.mediaKind === 'image' || store.mediaKind === 'video')">
        {{ t(S('canvas.subscribeHelp')) }}
      </span>
    </p>
  </div>
</template>
