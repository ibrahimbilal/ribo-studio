<script setup lang="ts">
import type { StoryflowElement } from '@shared/storyflowProject'
import { Button } from '@/components/shadcn/button'
import {
  AudioWaveform,
  ChartAnalysis,
  Clapperboard,
  Crown03,
  Image as ImageIcon,
  Mic,
  Music2,
  ShapeCollection,
  Sparkles,
  PawPrint,
  Type,
  Users,
  Video,
} from '@/lib/riboIcons'
import type { Component } from 'vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { MessageKey } from '../../../i18n'
import { useI18n } from '../../../i18n'
import { useStoryflowContextMenuCoordinator } from '../lib/storyflowContextMenuDismiss'
import { storyflowEffectPaintKind } from '../lib/storyflowEffectKinds'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowElementContextMenu from './StoryflowElementContextMenu.vue'
import StoryflowPreviewControls from './StoryflowPreviewControls.vue'
import StoryflowSceneContextMenu from './StoryflowSceneContextMenu.vue'
import type { StoryflowTimelineAudioClip as AudioTimelineClip } from '@shared/storyflowAudioTimeline'
import type { StoryflowBackgroundMusic } from '@shared/storyflowProject'
import type { StoryflowVoiceoverBinding } from '@shared/storyflowVoiceover'
import StoryflowTimelineClip, {
  type TimelineClipGestureMode,
  type TimelineElementClip,
} from './StoryflowTimelineClip.vue'
import StoryflowTimelineAudioClip from './StoryflowTimelineAudioClip.vue'
import StoryflowTimelineAudioContextMenu from './StoryflowTimelineAudioContextMenu.vue'
import StoryflowTimelineSoundFxClip from './StoryflowTimelineSoundFxClip.vue'
import StoryflowTimelineSoundFxContextMenu from './StoryflowTimelineSoundFxContextMenu.vue'

const store = useStoryflowStore()
const { t } = useI18n()
const storyflowContextMenus = useStoryflowContextMenuCoordinator()

const LANE_HEIGHT_CLASS = 'h-8'
const LANE_HEIGHT_PX = 32
/** Space below the last lane; includes reserve for the horizontal scrollbar on the tracks pane. */
const TIMELINE_TRACKS_BOTTOM_SPACER_PX = 28

type ElementKindGroupId = 'text' | 'image' | 'video' | 'shape' | 'icon' | 'chart' | 'effect' | 'character' | 'animal'

const ELEMENT_KIND_GROUP_ORDER: ElementKindGroupId[] = [
  'text',
  'image',
  'video',
  'shape',
  'icon',
  'chart',
  'effect',
  'character',
  'animal',
]

interface ElementKindGroup {
  id: ElementKindGroupId
  icon: Component
  labelKey: MessageKey
  emptyKey: MessageKey
  clips: TimelineElementClip[]
  lanes: TimelineElementClip[][]
}

function groupBlockHeightPx(laneCount: number): number {
  return Math.max(1, laneCount) * LANE_HEIGHT_PX
}

function clipsOverlapOnTimeline(a: TimelineElementClip, b: TimelineElementClip): boolean {
  return a.globalStart < b.globalEnd && b.globalStart < a.globalEnd
}

/** Pack clips into the fewest rows; overlapping global ranges get separate rows. */
function packClipsIntoLanes(clips: TimelineElementClip[]): TimelineElementClip[][] {
  if (clips.length === 0) return []
  const sorted = [...clips].sort(
    (a, b) =>
      a.globalStart - b.globalStart ||
      a.globalEnd - b.globalEnd ||
      a.element.id.localeCompare(b.element.id),
  )
  const lanes: TimelineElementClip[][] = []
  for (const clip of sorted) {
    let placed = false
    for (const lane of lanes) {
      if (!lane.some((existing) => clipsOverlapOnTimeline(existing, clip))) {
        lane.push(clip)
        placed = true
        break
      }
    }
    if (!placed) lanes.push([clip])
  }
  return lanes
}

const timelineVerticalScrollRef = ref<HTMLElement | null>(null)
const timelineHorizontalScrollRef = ref<HTMLElement | null>(null)
const leftRailRef = ref<HTMLElement | null>(null)
const soundFxLaneRef = ref<HTMLElement | null>(null)
const draggingPlayhead = ref(false)
let syncingVerticalScroll = false

const DEFAULT_PIXELS_PER_SEC = 72
const MIN_PIXELS_PER_SEC = 20
const MAX_PIXELS_PER_SEC = 320
const pixelsPerSec = ref(DEFAULT_PIXELS_PER_SEC)

const durationSec = computed(() => store.totalDurationSec)
const timeSec = computed(() => store.playback.timeSec)

const timelineWidthPx = computed(() => {
  const duration = durationSec.value
  if (duration <= 0) return 480
  return Math.max(480, Math.ceil(duration * pixelsPerSec.value))
})

const playheadLeftPx = computed(() => timeSec.value * pixelsPerSec.value)

function clampPixelsPerSec(value: number): number {
  return Math.min(MAX_PIXELS_PER_SEC, Math.max(MIN_PIXELS_PER_SEC, value))
}

const sceneBoundaryMarksPx = computed(() => {
  if (durationSec.value <= 0 || store.sceneSegments.length < 2) return []
  const pps = pixelsPerSec.value
  return store.sceneSegments.slice(1).map((segment) => segment.startSec * pps)
})

const tickStep = computed(() => {
  const duration = durationSec.value
  if (duration <= 0) return 1
  const minLabelPx = 52
  const preferred = minLabelPx / pixelsPerSec.value
  const steps = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300]
  let step = steps.find((candidate) => candidate >= preferred) ?? steps[steps.length - 1]!
  if (step > duration) step = duration <= 0.25 ? 0.1 : duration
  return step
})

const rulerTicks = computed(() => {
  const step = tickStep.value
  const d = durationSec.value
  const ticks: number[] = []
  for (let tick = 0; tick <= d + 0.001; tick += step) ticks.push(Number(tick.toFixed(4)))
  if (ticks.length === 0 || ticks[ticks.length - 1] !== d) ticks.push(d)
  return ticks
})

const elementLanes = computed((): TimelineElementClip[] => {
  const lanes: TimelineElementClip[] = []
  for (const scene of store.doc.scenes) {
    const segment = store.sceneSegments.find((item) => item.sceneId === scene.id)
    if (!segment) continue
    const sorted = [...scene.elements].sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id))
    for (const element of sorted) {
      lanes.push({
        sceneId: scene.id,
        sceneName: scene.name,
        element,
        globalStart: segment.startSec + element.startTime,
        globalEnd: segment.startSec + element.endTime,
      })
    }
  }
  return lanes
})

const voiceoverClips = computed(() =>
  store.timelineAudioClips.filter(
    (clip) => clip.kind === 'narration' || clip.kind === 'scene-voiceover' || clip.kind === 'continuous',
  ),
)

const musicClips = computed(() => store.timelineAudioClips.filter((clip) => clip.kind === 'background'))

const soundFxClips = computed(() => store.soundFxTimelineClips)

const SNAP_THRESHOLD_SEC = 0.12

function snapTime(sec: number, ignoreSceneId?: string): number {
  const candidates: number[] = [0, durationSec.value]
  for (const segment of store.sceneSegments) {
    candidates.push(segment.startSec, segment.endSec)
  }
  for (const clip of elementLanes.value) {
    if (clip.sceneId === ignoreSceneId) continue
    candidates.push(clip.globalStart, clip.globalEnd)
  }
  let best = sec
  let bestDist = SNAP_THRESHOLD_SEC
  for (const candidate of candidates) {
    const dist = Math.abs(candidate - sec)
    if (dist < bestDist) {
      bestDist = dist
      best = candidate
    }
  }
  return best
}

const elementKindGroups = computed((): ElementKindGroup[] => {
  const byKind = (kind: StoryflowElement['kind']) =>
    elementLanes.value.filter((clip) => clip.element.kind === kind)
  const group = (
    id: ElementKindGroupId,
    icon: Component,
    labelKey: MessageKey,
    emptyKey: MessageKey,
    kind: StoryflowElement['kind'],
  ): ElementKindGroup => {
    const clips = byKind(kind)
    return { id, icon, labelKey, emptyKey, clips, lanes: packClipsIntoLanes(clips) }
  }
  const groups = [
    group('text', Type, 'storyflow.timeline.track.text', 'storyflow.timeline.noText', 'text'),
    group('image', ImageIcon, 'storyflow.timeline.track.images', 'storyflow.timeline.noImages', 'image'),
    group('video', Video, 'storyflow.timeline.track.videos', 'storyflow.timeline.noVideos', 'video'),
    group('shape', ShapeCollection, 'storyflow.timeline.track.shapes', 'storyflow.timeline.noShapes', 'shape'),
    group('icon', Crown03, 'storyflow.timeline.track.icons', 'storyflow.timeline.noIcons', 'icon'),
    group('chart', ChartAnalysis, 'storyflow.timeline.track.charts', 'storyflow.timeline.noCharts', 'chart'),
    group('effect', Sparkles, 'storyflow.timeline.track.effects', 'storyflow.timeline.noEffects', 'effect'),
    group('character', Users, 'storyflow.timeline.track.characters', 'storyflow.timeline.noCharacters', 'character'),
    group('animal', PawPrint, 'storyflow.timeline.track.animals', 'storyflow.timeline.noAnimals', 'animal'),
  ]
  return [...groups].sort((a, b) => {
    const aEmpty = a.clips.length === 0
    const bEmpty = b.clips.length === 0
    if (aEmpty !== bEmpty) return aEmpty ? 1 : -1
    return ELEMENT_KIND_GROUP_ORDER.indexOf(a.id) - ELEMENT_KIND_GROUP_ORDER.indexOf(b.id)
  })
})

function barStylePx(globalStart: number, globalEnd: number): Record<string, string> {
  const pps = pixelsPerSec.value
  return {
    left: `${globalStart * pps}px`,
    width: `${Math.max(8, (globalEnd - globalStart) * pps)}px`,
  }
}

function sceneBlockStyle(sceneId: string): Record<string, string> {
  const segment = store.sceneSegments.find((item) => item.sceneId === sceneId)
  if (!segment) return { left: '0px', width: '0px' }
  return barStylePx(segment.startSec, segment.endSec)
}

function timelineContentXFromClient(clientX: number): number | null {
  const scrollEl = timelineHorizontalScrollRef.value
  if (!scrollEl) return null
  const rect = scrollEl.getBoundingClientRect()
  return clientX - rect.left + scrollEl.scrollLeft
}

function seekFromClientX(clientX: number): void {
  const duration = durationSec.value
  if (duration <= 0) return
  const x = timelineContentXFromClient(clientX)
  if (x == null) return
  const pps = pixelsPerSec.value
  const sec = Math.min(duration, Math.max(0, x / pps))
  store.playback.seek(sec)
}

function onRulerPointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  seekFromClientX(event.clientX)
}

function wheelScrollDelta(event: WheelEvent): number {
  if (event.deltaX !== 0) return event.deltaX
  return event.deltaY
}

function onTimelineWheel(event: WheelEvent): void {
  if (event.target instanceof Element && event.target.closest('[data-timeline-ruler]')) return
  const scrollEl = timelineHorizontalScrollRef.value
  if (!scrollEl) return
  const delta = wheelScrollDelta(event)
  if (delta === 0) return
  const maxScroll = scrollEl.scrollWidth - scrollEl.clientWidth
  if (maxScroll <= 0) return
  event.preventDefault()
  scrollEl.scrollLeft = Math.min(maxScroll, Math.max(0, scrollEl.scrollLeft + delta))
}

function onRulerWheel(event: WheelEvent): void {
  event.stopPropagation()
  const scrollEl = timelineHorizontalScrollRef.value
  if (!scrollEl || durationSec.value <= 0) return
  const content = scrollEl.querySelector('[data-timeline-content]') as HTMLElement | null
  if (!content) return

  const factor = event.deltaY > 0 ? 0.9 : 1.1
  const previousPps = pixelsPerSec.value
  const nextPps = clampPixelsPerSec(previousPps * factor)
  if (nextPps === previousPps) return

  const pointerXContent = timelineContentXFromClient(event.clientX)
  if (pointerXContent == null) return
  const timeAtPointer = Math.min(
    durationSec.value,
    Math.max(0, pointerXContent / previousPps),
  )

  pixelsPerSec.value = nextPps

  requestAnimationFrame(() => {
    const anchoredX = timeAtPointer * nextPps
    scrollEl.scrollLeft += anchoredX - pointerXContent
  })
}

function onPlayheadPointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  event.preventDefault()
  event.stopPropagation()
  draggingPlayhead.value = true
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  seekFromClientX(event.clientX)
}

interface ClipGesture {
  mode: TimelineClipGestureMode
  sceneId: string
  elementId: string
  sceneDuration: number
  pointerStartX: number
  originStart: number
  originEnd: number
}

let clipGesture: ClipGesture | null = null

interface SceneDurationGesture {
  sceneId: string
  pointerStartX: number
  originDurationSec: number
}

let sceneDurationGesture: SceneDurationGesture | null = null

function onSceneDurationResizeStart(sceneId: string, event: PointerEvent): void {
  if (event.button !== 0) return
  event.preventDefault()
  event.stopPropagation()
  const scene = store.doc.scenes.find((item) => item.id === sceneId)
  if (!scene) return
  store.setActiveScene(sceneId, { seek: 'keep' })
  sceneDurationGesture = {
    sceneId,
    pointerStartX: event.clientX,
    originDurationSec: scene.durationSec,
  }
  const target = event.currentTarget
  if (target instanceof HTMLElement) target.setPointerCapture(event.pointerId)
}

function applySceneDurationGesture(event: PointerEvent): void {
  if (!sceneDurationGesture) return
  const deltaSec = (event.clientX - sceneDurationGesture.pointerStartX) / pixelsPerSec.value
  const durationSec = sceneDurationGesture.originDurationSec + deltaSec
  store.setSceneDurationById(sceneDurationGesture.sceneId, durationSec, { confirmTrim: false })
}

function onClipGestureStart(clip: TimelineElementClip, mode: TimelineClipGestureMode, event: PointerEvent): void {
  const scene = store.doc.scenes.find((item) => item.id === clip.sceneId)
  if (!scene) return
  store.selectElement(clip.element.id, { sceneId: clip.sceneId })
  clipGesture = {
    mode,
    sceneId: clip.sceneId,
    elementId: clip.element.id,
    sceneDuration: scene.durationSec,
    pointerStartX: event.clientX,
    originStart: clip.element.startTime,
    originEnd: clip.element.endTime,
  }
  const target = event.currentTarget
  if (target instanceof HTMLElement) target.setPointerCapture(event.pointerId)
}

function applyClipGesture(event: PointerEvent): void {
  if (!clipGesture) return
  const deltaSec = (event.clientX - clipGesture.pointerStartX) / pixelsPerSec.value
  const { mode, sceneId, elementId, originStart, originEnd, sceneDuration } = clipGesture
  if (mode === 'move') {
    const span = originEnd - originStart
    let start = Math.max(0, Math.min(originStart + deltaSec, sceneDuration - span))
    const segment = store.sceneSegments.find((item) => item.sceneId === sceneId)
    if (segment) start = snapTime(segment.startSec + start, sceneId) - segment.startSec
    store.updateElementTiming(sceneId, elementId, { startTime: start, endTime: start + span })
    return
  }
  if (mode === 'resize-start') {
    let start = originStart + deltaSec
    const segment = store.sceneSegments.find((item) => item.sceneId === sceneId)
    if (segment) start = snapTime(segment.startSec + start, sceneId) - segment.startSec
    store.updateElementTiming(sceneId, elementId, { startTime: start })
    return
  }
  let end = originEnd + deltaSec
  const segment = store.sceneSegments.find((item) => item.sceneId === sceneId)
  if (segment) end = snapTime(segment.startSec + end, sceneId) - segment.startSec
  store.updateElementTiming(sceneId, elementId, { endTime: end })
}

const MIN_AUDIO_CLIP_DURATION_SEC = 0.1

function roundTimelineSec(value: number): number {
  return Math.round(value * 100) / 100
}

function audioAssetDurationSec(clip: AudioTimelineClip): number {
  return store.projectAudioAssets.find((item) => item.id === clip.assetId)?.durationSec ?? 0
}

function voiceoverBindingFromClip(clip: AudioTimelineClip): StoryflowVoiceoverBinding {
  return clip.binding as StoryflowVoiceoverBinding
}

function resolvedTrimEnd(trimEnd: number | null, assetDur: number): number {
  return trimEnd === null ? assetDur : trimEnd
}

interface AudioGesture {
  mode: TimelineClipGestureMode
  clip: AudioTimelineClip
  pointerStartX: number
  segmentStartSec: number
  originTimelineStart: number
  originTrimStart: number
  originTrimEnd: number | null
  assetDurationSec: number
}

let audioGesture: AudioGesture | null = null

interface SoundFxGesture {
  mode: TimelineClipGestureMode
  clipId: string
  pointerStartX: number
  originStartOffset: number
  originTrimStart: number
  originTrimEnd: number | null
  assetDurationSec: number
}

let soundFxGesture: SoundFxGesture | null = null

function soundFxAssetDurationSec(clip: (typeof soundFxClips.value)[number]['clip']): number {
  if (clip.source === 'upload' && clip.assetId) {
    return store.projectAudioAssets.find((item) => item.id === clip.assetId)?.durationSec ?? 0
  }
  if (clip.source === 'catalog' && clip.catalogId) {
    return store.catalogSfxDurationById[clip.catalogId] ?? 0
  }
  return 0
}

function onSoundFxGestureStart(
  row: (typeof soundFxClips.value)[number],
  mode: TimelineClipGestureMode,
  event: PointerEvent,
): void {
  const assetDur = soundFxAssetDurationSec(row.clip)
  if (assetDur <= 0) return
  store.selectSoundFxClip(row.clip.id)
  soundFxGesture = {
    mode,
    clipId: row.clip.id,
    pointerStartX: event.clientX,
    originStartOffset: row.clip.startOffsetSec,
    originTrimStart: row.clip.trim.startSec,
    originTrimEnd: row.clip.trim.endSec,
    assetDurationSec: assetDur,
  }
  const target = event.currentTarget
  if (target instanceof HTMLElement) target.setPointerCapture(event.pointerId)
}

function applySoundFxGesture(event: PointerEvent): void {
  if (!soundFxGesture) return
  const deltaSec = (event.clientX - soundFxGesture.pointerStartX) / pixelsPerSec.value
  const minDur = MIN_AUDIO_CLIP_DURATION_SEC
  const { mode, originStartOffset, originTrimStart, originTrimEnd, assetDurationSec: assetDur } = soundFxGesture
  const trimEndResolved = resolvedTrimEnd(originTrimEnd, assetDur)
  let startOffset = originStartOffset
  let trimStart = originTrimStart
  let trimEnd: number | null = originTrimEnd

  if (mode === 'move') {
    startOffset = Math.max(0, originStartOffset + deltaSec)
    const row = soundFxClips.value.find((item) => item.clip.id === soundFxGesture!.clipId)
    if (row) {
      const globalStart = row.globalStartSec + (startOffset - originStartOffset)
      const snappedGlobal = snapTime(globalStart)
      startOffset = Math.max(0, originStartOffset + (snappedGlobal - row.globalStartSec))
    }
  } else if (mode === 'resize-start') {
    const applied = Math.min(deltaSec, trimEndResolved - originTrimStart - minDur)
    trimStart = Math.max(0, originTrimStart + applied)
    startOffset = Math.max(0, originStartOffset + applied)
  } else {
    trimStart = originTrimStart
    let endSec = trimEndResolved + deltaSec
    endSec = Math.max(trimStart + minDur, Math.min(endSec, assetDur))
    trimEnd = endSec >= assetDur - 0.001 ? null : endSec
  }

  store.updateSoundFxClipSettings(soundFxGesture.clipId, {
    startOffsetSec: roundTimelineSec(startOffset),
    trim: {
      startSec: roundTimelineSec(trimStart),
      endSec: trimEnd === null ? null : roundTimelineSec(trimEnd),
    },
  })
}

function onAudioGestureStart(clip: AudioTimelineClip, mode: TimelineClipGestureMode, event: PointerEvent): void {
  const assetDur = audioAssetDurationSec(clip)
  if (assetDur <= 0) return
  const binding = voiceoverBindingFromClip(clip)
  const segment =
    clip.kind === 'scene-voiceover' && clip.sceneId
      ? store.sceneSegments.find((item) => item.sceneId === clip.sceneId)
      : null
  const segmentStartSec = segment?.startSec ?? 0
  const originTimelineStart =
    clip.kind === 'background'
      ? (clip.binding as StoryflowBackgroundMusic).startSec
      : clip.kind === 'narration' || clip.kind === 'continuous'
        ? binding.startOffsetSec
        : binding.startOffsetSec

  audioGesture = {
    mode,
    clip,
    pointerStartX: event.clientX,
    segmentStartSec,
    originTimelineStart,
    originTrimStart: binding.trim.startSec,
    originTrimEnd: binding.trim.endSec,
    assetDurationSec: assetDur,
  }
  const target = event.currentTarget
  if (target instanceof HTMLElement) target.setPointerCapture(event.pointerId)
}

function applyVoiceoverLikeGesture(gesture: AudioGesture, deltaSec: number): void {
  const {
    mode,
    segmentStartSec,
    originTimelineStart,
    originTrimStart,
    originTrimEnd,
    assetDurationSec: assetDur,
  } = gesture
  const minDur = MIN_AUDIO_CLIP_DURATION_SEC
  const trimEndResolved = resolvedTrimEnd(originTrimEnd, assetDur)

  let timelineStart = originTimelineStart
  let trimStart = originTrimStart
  let trimEnd: number | null = originTrimEnd

  if (mode === 'move') {
    timelineStart = Math.max(0, originTimelineStart + deltaSec)
    const snappedGlobal = snapTime(
      gesture.clip.kind === 'narration' || gesture.clip.kind === 'continuous'
        ? timelineStart
        : segmentStartSec + timelineStart,
    )
    timelineStart =
      gesture.clip.kind === 'narration' || gesture.clip.kind === 'continuous'
        ? Math.max(0, snappedGlobal)
        : Math.max(0, snappedGlobal - segmentStartSec)
  } else if (mode === 'resize-start') {
    const applied = Math.max(-originTimelineStart, Math.min(deltaSec, trimEndResolved - originTrimStart - minDur))
    timelineStart = originTimelineStart + applied
    trimStart = originTrimStart + applied
    const globalStart =
      gesture.clip.kind === 'narration' || gesture.clip.kind === 'continuous'
        ? timelineStart
        : segmentStartSec + timelineStart
    const snapped = snapTime(globalStart)
    const snapShift = snapped - globalStart
    if (Math.abs(snapShift) > 0.0001) {
      const snappedApplied = Math.max(
        -originTimelineStart,
        Math.min(applied + snapShift, trimEndResolved - originTrimStart - minDur),
      )
      timelineStart = originTimelineStart + snappedApplied
      trimStart = originTrimStart + snappedApplied
    }
    timelineStart = Math.max(0, timelineStart)
    trimStart = Math.max(0, trimStart)
  } else {
    trimStart = originTrimStart
    let endSec = trimEndResolved + deltaSec
    endSec = Math.max(trimStart + minDur, Math.min(endSec, assetDur))
    const globalStart =
      gesture.clip.kind === 'narration' || gesture.clip.kind === 'continuous'
        ? originTimelineStart
        : segmentStartSec + originTimelineStart
    const globalEnd = globalStart + (endSec - trimStart)
    const snappedEnd = snapTime(globalEnd)
    const duration = Math.max(minDur, snappedEnd - globalStart)
    endSec = Math.min(assetDur, trimStart + duration)
    trimEnd = endSec >= assetDur - 0.001 ? null : endSec
  }

  const patch = {
    startOffsetSec: roundTimelineSec(timelineStart),
    trim: {
      startSec: roundTimelineSec(trimStart),
      endSec: trimEnd === null ? null : roundTimelineSec(trimEnd),
    },
  }

  const { clip } = gesture
  if (clip.kind === 'narration' && clip.voiceoverId) {
    store.updateNarrationClipSettings(clip.voiceoverId, patch)
  } else if (clip.kind === 'scene-voiceover' && clip.sceneId && clip.voiceoverId) {
    store.updateNarrationClipSettings(clip.voiceoverId, patch)
  } else if (clip.kind === 'continuous') {
    store.updateContinuousVoiceoverSettings(patch)
  }
}

function applyBackgroundMusicGesture(gesture: AudioGesture, deltaSec: number): void {
  const { mode, originTimelineStart, originTrimStart, originTrimEnd, assetDurationSec: assetDur } = gesture
  const minDur = MIN_AUDIO_CLIP_DURATION_SEC
  const trimEndResolved = resolvedTrimEnd(originTrimEnd, assetDur)

  let startSec = originTimelineStart
  let trimStart = originTrimStart
  let trimEnd: number | null = originTrimEnd

  if (mode === 'move') {
    startSec = Math.max(0, originTimelineStart + deltaSec)
    startSec = snapTime(startSec)
  } else if (mode === 'resize-start') {
    const applied = Math.max(-originTimelineStart, Math.min(deltaSec, trimEndResolved - originTrimStart - minDur))
    startSec = Math.max(0, originTimelineStart + applied)
    trimStart = originTrimStart + applied
    const snapped = snapTime(startSec)
    const snapShift = snapped - startSec
    if (Math.abs(snapShift) > 0.0001) {
      const snappedApplied = Math.max(
        -originTimelineStart,
        Math.min(applied + snapShift, trimEndResolved - originTrimStart - minDur),
      )
      startSec = Math.max(0, originTimelineStart + snappedApplied)
      trimStart = originTrimStart + snappedApplied
    }
    trimStart = Math.max(0, trimStart)
  } else {
    trimStart = originTrimStart
    let endSec = trimEndResolved + deltaSec
    endSec = Math.max(trimStart + minDur, Math.min(endSec, assetDur))
    const globalEnd = originTimelineStart + (endSec - trimStart)
    const snappedEnd = snapTime(globalEnd)
    const duration = Math.max(minDur, snappedEnd - originTimelineStart)
    endSec = Math.min(assetDur, trimStart + duration)
    trimEnd = endSec >= assetDur - 0.001 ? null : endSec
  }

  store.updateBackgroundMusicSettings({
    startSec: roundTimelineSec(startSec),
    trim: {
      startSec: roundTimelineSec(trimStart),
      endSec: trimEnd === null ? null : roundTimelineSec(trimEnd),
    },
  })
}

function applyAudioGesture(event: PointerEvent): void {
  if (!audioGesture) return
  const deltaSec = (event.clientX - audioGesture.pointerStartX) / pixelsPerSec.value
  if (Math.abs(deltaSec) < 0.0001) return

  const { clip } = audioGesture
  if (clip.kind === 'background') {
    applyBackgroundMusicGesture(audioGesture, deltaSec)
  } else {
    applyVoiceoverLikeGesture(audioGesture, deltaSec)
  }
}

function onWindowPointerUpWithAudio(): void {
  onWindowPointerUp()
  audioGesture = null
  soundFxGesture = null
  sceneDurationGesture = null
}

function onWindowPointerMove(event: PointerEvent): void {
  if (draggingPlayhead.value) seekFromClientX(event.clientX)
  if (clipGesture) applyClipGesture(event)
  if (sceneDurationGesture) applySceneDurationGesture(event)
}

function onWindowPointerUp(): void {
  draggingPlayhead.value = false
  clipGesture = null
  sceneDurationGesture = null
}

function onTimelineScroll(): void {
  if (syncingVerticalScroll || !leftRailRef.value || !timelineVerticalScrollRef.value) return
  syncingVerticalScroll = true
  leftRailRef.value.scrollTop = timelineVerticalScrollRef.value.scrollTop
  syncingVerticalScroll = false
}

function onLeftRailScroll(): void {
  if (syncingVerticalScroll || !leftRailRef.value || !timelineVerticalScrollRef.value) return
  syncingVerticalScroll = true
  timelineVerticalScrollRef.value.scrollTop = leftRailRef.value.scrollTop
  syncingVerticalScroll = false
}

function laneBottomInVerticalContent(lane: HTMLElement, content: HTMLElement): number {
  const contentTop = content.getBoundingClientRect().top
  return lane.getBoundingClientRect().bottom - contentTop
}

function setTimelineVerticalScrollTop(nextTop: number): void {
  const scrollEl = timelineVerticalScrollRef.value
  if (!scrollEl) return
  const maxTop = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight)
  const clamped = Math.min(maxTop, Math.max(0, nextTop))
  syncingVerticalScroll = true
  scrollEl.scrollTop = clamped
  if (leftRailRef.value) leftRailRef.value.scrollTop = clamped
  syncingVerticalScroll = false
}

function scrollSoundFxLaneIntoView(): void {
  const lane = soundFxLaneRef.value
  const vScroll = timelineVerticalScrollRef.value
  const content = timelineHorizontalScrollRef.value?.querySelector(
    '[data-timeline-content]',
  ) as HTMLElement | null
  if (!lane || !vScroll || !content) return
  const laneBottom = laneBottomInVerticalContent(lane, content)
  const visibleBottom = vScroll.scrollTop + vScroll.clientHeight
  if (laneBottom > visibleBottom - TIMELINE_TRACKS_BOTTOM_SPACER_PX) {
    setTimelineVerticalScrollTop(laneBottom - vScroll.clientHeight + TIMELINE_TRACKS_BOTTOM_SPACER_PX)
  }
}

function scrollTimelineTracksToBottom(): void {
  const vScroll = timelineVerticalScrollRef.value
  if (!vScroll) return
  setTimelineVerticalScrollTop(vScroll.scrollHeight - vScroll.clientHeight)
}

watch(
  () => soundFxClips.value.length,
  (next, prev) => {
    if (next > prev) {
      void nextTick(() => {
        scrollSoundFxLaneIntoView()
        scrollTimelineTracksToBottom()
      })
    }
  },
)

const elementContextMenu = ref({
  open: false,
  x: 0,
  y: 0,
  sceneId: null as string | null,
  globalStart: null as number | null,
  elementId: null as string | null,
})

let keepTimelineElementContextMenu = false
const sceneContextMenu = ref({ open: false, x: 0, y: 0, sceneId: null as string | null })
const audioContextMenu = ref({ open: false, x: 0, y: 0, clipId: null as string | null })
const soundFxContextMenu = ref({ open: false, x: 0, y: 0, clipId: null as string | null })

const audioContextClip = computed(() =>
  store.timelineAudioClips.find((clip) => clip.id === audioContextMenu.value.clipId) ?? null,
)

function closeOtherContextMenus(except: 'element' | 'scene' | 'audio' | 'soundFx' | 'none'): void {
  if (except !== 'element') elementContextMenu.value.open = false
  if (except !== 'scene') sceneContextMenu.value.open = false
  if (except !== 'audio') audioContextMenu.value.open = false
  if (except !== 'soundFx') soundFxContextMenu.value.open = false
}

function closeAllContextMenus(): void {
  elementContextMenu.value.open = false
  sceneContextMenu.value.open = false
  audioContextMenu.value.open = false
  soundFxContextMenu.value.open = false
}

storyflowContextMenus.onGlobalDismiss(closeAllContextMenus)

watch(
  () => store.selectedElementId,
  () => {
    if (keepTimelineElementContextMenu) return
    elementContextMenu.value.open = false
  },
)

function onWindowPointerMoveWrapped(event: PointerEvent): void {
  onWindowPointerMove(event)
  if (audioGesture) applyAudioGesture(event)
  if (soundFxGesture) applySoundFxGesture(event)
}

onMounted(() => {
  window.addEventListener('pointermove', onWindowPointerMoveWrapped)
  window.addEventListener('pointerup', onWindowPointerUpWithAudio)
  window.addEventListener('pointercancel', onWindowPointerUpWithAudio)
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onWindowPointerMoveWrapped)
  window.removeEventListener('pointerup', onWindowPointerUpWithAudio)
  window.removeEventListener('pointercancel', onWindowPointerUpWithAudio)
})

function elementLabel(el: StoryflowElement): string {
  if (el.kind === 'text') return el.content.trim().slice(0, 24) || t('storyflow.timeline.unnamedText')
  if (el.kind === 'image') return t('storyflow.timeline.imageClip')
  if (el.kind === 'video') return t('storyflow.timeline.videoClip')
  if (el.kind === 'shape') return t(`storyflow.assets.shape.${el.shapeKind}`)
  if (el.kind === 'icon') return t('storyflow.timeline.iconClip')
  if (el.kind === 'chart') return t('storyflow.timeline.chartClip')
  if (el.kind === 'effect') return t(`storyflow.effects.kind.${storyflowEffectPaintKind(el.effectKind)}`)
  if (el.kind === 'character') return t('storyflow.timeline.characterClip')
  if (el.kind === 'animal') return t('storyflow.timeline.animalClip')
  return t('storyflow.timeline.imageClip')
}

function onSoundFxClipContextMenu(row: (typeof soundFxClips.value)[number], event: MouseEvent): void {
  event.preventDefault()
  event.stopPropagation()
  storyflowContextMenus.markOpening()
  storyflowContextMenus.dismissAll()
  closeOtherContextMenus('soundFx')
  store.selectSoundFxClip(row.clip.id)
  soundFxContextMenu.value = { open: true, x: event.clientX, y: event.clientY, clipId: row.clip.id }
}

function elementClipTitle(clip: TimelineElementClip): string {
  return `${clip.sceneName} · ${elementLabel(clip.element)}`
}

function clipIsSelected(clip: TimelineElementClip): boolean {
  return clip.element.id === store.selectedElementId && clip.sceneId === store.doc.activeSceneId
}

function clipIsActiveScene(clip: TimelineElementClip): boolean {
  return clip.sceneId === store.doc.activeSceneId
}

function onSceneClick(sceneId: string): void {
  const segment = store.sceneSegments.find((item) => item.sceneId === sceneId)
  const global = store.playback.timeSec
  const keepPlayhead =
    Boolean(segment) && global >= segment!.startSec && global <= segment!.endSec
  store.setActiveScene(sceneId, { seek: keepPlayhead ? 'keep' : 'start' })
}

function onSceneContextMenu(sceneId: string, event: MouseEvent): void {
  event.preventDefault()
  event.stopPropagation()
  storyflowContextMenus.markOpening()
  storyflowContextMenus.dismissAll()
  closeOtherContextMenus('scene')
  sceneContextMenu.value = { open: true, x: event.clientX, y: event.clientY, sceneId }
  const segment = store.sceneSegments.find((item) => item.sceneId === sceneId)
  const global = store.playback.timeSec
  const keepPlayhead =
    Boolean(segment) && global >= segment!.startSec && global <= segment!.endSec
  store.setActiveScene(sceneId, { seek: keepPlayhead ? 'keep' : 'start' })
}

function onClipContextMenu(clip: TimelineElementClip, event: MouseEvent): void {
  event.preventDefault()
  event.stopPropagation()
  storyflowContextMenus.markOpening()
  storyflowContextMenus.dismissAll()
  closeOtherContextMenus('element')
  keepTimelineElementContextMenu = true
  store.selectElement(clip.element.id, { sceneId: clip.sceneId })
  keepTimelineElementContextMenu = false
  elementContextMenu.value = {
    open: true,
    x: event.clientX,
    y: event.clientY,
    sceneId: clip.sceneId,
    globalStart: clip.globalStart,
    elementId: clip.element.id,
  }
}

function onAudioClipContextMenu(clip: AudioTimelineClip, event: MouseEvent): void {
  event.preventDefault()
  event.stopPropagation()
  storyflowContextMenus.markOpening()
  storyflowContextMenus.dismissAll()
  closeOtherContextMenus('audio')
  audioContextMenu.value = { open: true, x: event.clientX, y: event.clientY, clipId: clip.id }
}
</script>

<template>
  <div
    class="flex h-[clamp(200px,26vh,260px)] shrink-0 flex-col overflow-hidden border-t border-line bg-elevated"
  >
    <div class="shrink-0 border-b border-line px-4 py-2">
      <StoryflowPreviewControls />
    </div>

    <div class="flex min-h-0 flex-1 overflow-hidden">
      <div
        ref="leftRailRef"
        class="flex w-11 shrink-0 flex-col overflow-x-hidden overflow-y-auto !scrollbar-none border-e border-line/80 bg-elevated"
        @scroll="onLeftRailScroll"
      >
        <div class="h-7 shrink-0 border-b border-line/40" aria-hidden="true" />
        <div
          class="flex shrink-0 items-center justify-center border-b border-line/40 text-zinc-500"
          :class="LANE_HEIGHT_CLASS"
          :title="t('storyflow.timeline.track.scenes')"
        >
          <Clapperboard class="size-4" aria-hidden="true" />
        </div>
        <div
          v-for="group in elementKindGroups"
          :key="`rail-${group.id}`"
          class="flex shrink-0 flex-col items-center justify-center gap-1 border-b border-zinc-700/60 bg-zinc-900/35 px-0.5 text-zinc-500"
          :style="{ height: `${groupBlockHeightPx(group.lanes.length)}px` }"
          :title="t(group.labelKey)"
        >
          <component :is="group.icon" class="size-4 shrink-0" aria-hidden="true" />
        </div>
        <div
          class="flex shrink-0 items-center justify-center border-b border-line/40 text-zinc-500"
          :class="LANE_HEIGHT_CLASS"
          :title="t('storyflow.timeline.track.voiceover')"
        >
          <Mic class="size-4" aria-hidden="true" />
        </div>
        <div
          class="flex shrink-0 items-center justify-center border-b border-line/40 text-zinc-500"
          :class="LANE_HEIGHT_CLASS"
          :title="t('storyflow.timeline.track.music')"
        >
          <Music2 class="size-4" aria-hidden="true" />
        </div>
        <div
          class="flex shrink-0 items-center justify-center border-b border-line/40 text-zinc-500"
          :class="LANE_HEIGHT_CLASS"
          :title="t('storyflow.timeline.track.soundFx')"
        >
          <AudioWaveform class="size-4" aria-hidden="true" />
        </div>
        <div class="shrink-0" :style="{ height: `${TIMELINE_TRACKS_BOTTOM_SPACER_PX}px` }" aria-hidden="true" />
      </div>

      <div
        ref="timelineVerticalScrollRef"
        class="relative min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto"
        @scroll="onTimelineScroll"
      >
        <div ref="timelineHorizontalScrollRef" class="min-h-0 overflow-x-auto overflow-y-visible" @wheel="onTimelineWheel">
          <div
            data-timeline-content
            class="relative flex flex-col"
            :style="{ width: `${timelineWidthPx}px`, minWidth: '100%' }"
          >
          <Button
            type="button"
            variant="ghost"
            data-timeline-ruler
            class="relative h-7 min-h-0 w-full cursor-pointer items-end rounded-none border-0 border-b border-line/80 px-1"
            :class="pixelsPerSec !== DEFAULT_PIXELS_PER_SEC ? 'bg-zinc-900/40' : ''"
            :aria-label="t('storyflow.timeline.rulerSeek')"
            :title="t('storyflow.timeline.rulerZoom')"
            @pointerdown="onRulerPointerDown"
            @wheel.prevent.stop="onRulerWheel"
          >
            <span
              v-for="(leftPx, index) in sceneBoundaryMarksPx"
              :key="`boundary-${index}`"
              class="pointer-events-none absolute bottom-0 top-0 z-[1] w-px bg-zinc-600/80"
              :style="{ left: `${leftPx}px` }"
              aria-hidden="true"
            />
            <span
              v-for="tick in rulerTicks"
              :key="tick"
              class="absolute bottom-0 flex flex-col items-center text-[10px] text-zinc-500"
              :style="{ left: `${tick * pixelsPerSec}px`, transform: 'translateX(-50%)' }"
            >
              <span class="mb-0.5 tabular-nums">{{ tick }}s</span>
              <span class="h-2 w-px bg-zinc-600" />
            </span>
          </Button>

          <div class="relative">
            <div class="relative bg-zinc-900/20" :class="LANE_HEIGHT_CLASS">
              <div
                v-for="sc in store.doc.scenes"
                :key="sc.id"
                class="absolute top-1 bottom-1 flex overflow-hidden rounded border text-[10px] transition-colors"
                :class="
                  sc.id === store.doc.activeSceneId
                    ? 'border-amber-500/70 bg-amber-400/25 text-amber-950 dark:border-amber-400/80 dark:bg-amber-400/15 dark:text-amber-100'
                    : 'border-zinc-700 bg-zinc-800/80 text-zinc-300'
                "
                :style="sceneBlockStyle(sc.id)"
              >
                <Button
                  type="button"
                  variant="ghost"
                  class="h-auto min-h-0 min-w-0 flex-1 justify-between gap-1 overflow-hidden rounded-none border-0 px-1 text-left font-normal hover:opacity-90"
                  :title="sc.name"
                  @click="onSceneClick(sc.id)"
                  @contextmenu="onSceneContextMenu(sc.id, $event)"
                >
                  <span class="block truncate font-medium">{{ sc.name }}</span>
                  <span class="shrink-0 tabular-nums opacity-70">{{ sc.durationSec }}s</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  class="z-10 h-auto min-h-0 w-2 shrink-0 cursor-ew-resize rounded-none border-0 p-0 touch-none bg-black/8 hover:bg-black/15 dark:bg-white/10 dark:hover:bg-white/25"
                  :aria-label="t('storyflow.timeline.sceneResizeDuration')"
                  :title="t('storyflow.timeline.sceneResizeDuration')"
                  @pointerdown="onSceneDurationResizeStart(sc.id, $event)"
                />
              </div>
            </div>

            <div
              v-for="group in elementKindGroups"
              :key="`lanes-${group.id}`"
              class="relative bg-zinc-900/25 ring-1 ring-inset ring-zinc-800/40"
            >
              <template v-if="group.lanes.length">
                <div
                  v-for="(lane, laneIndex) in group.lanes"
                  :key="`${group.id}-lane-${laneIndex}`"
                  class="relative"
                  :class="LANE_HEIGHT_CLASS"
                >
                  <StoryflowTimelineClip
                    v-for="clip in lane"
                    :key="`${clip.sceneId}:${clip.element.id}`"
                    :clip="clip"
                    :pixels-per-sec="pixelsPerSec"
                    :selected="clipIsSelected(clip)"
                    :dimmed="!clipIsActiveScene(clip)"
                    :label="elementLabel(clip.element)"
                    :title="elementClipTitle(clip)"
                    @select="store.selectElement(clip.element.id, { sceneId: clip.sceneId })"
                    @gesture-start="(mode, event) => onClipGestureStart(clip, mode, event)"
                    @contextmenu="onClipContextMenu(clip, $event)"
                  />
                </div>
              </template>
              <div v-else class="flex items-center px-2 text-[10px] text-zinc-600" :class="LANE_HEIGHT_CLASS">
                {{ t(group.emptyKey) }}
              </div>
            </div>
            <div class="relative border-b border-line/40 bg-zinc-900/20" :class="LANE_HEIGHT_CLASS">
              <template v-if="voiceoverClips.length">
                <StoryflowTimelineAudioClip
                  v-for="clip in voiceoverClips"
                  :key="clip.id"
                  :clip="clip"
                  :pixels-per-sec="pixelsPerSec"
                  :dimmed="false"
                  :label="clip.label"
                  @gesture-start="(mode, event) => onAudioGestureStart(clip, mode, event)"
                  @contextmenu="onAudioClipContextMenu(clip, $event)"
                />
              </template>
              <div v-else class="flex h-full items-center px-2 text-[10px] text-zinc-600">
                {{ t('storyflow.timeline.noVoiceover') }}
              </div>
            </div>

            <div class="relative border-b border-line/40 bg-zinc-900/20" :class="LANE_HEIGHT_CLASS">
              <template v-if="musicClips.length">
                <StoryflowTimelineAudioClip
                  v-for="clip in musicClips"
                  :key="clip.id"
                  :clip="clip"
                  :pixels-per-sec="pixelsPerSec"
                  :label="clip.label"
                  @gesture-start="(mode, event) => onAudioGestureStart(clip, mode, event)"
                  @contextmenu="onAudioClipContextMenu(clip, $event)"
                />
              </template>
              <div v-else class="flex h-full items-center px-2 text-[10px] text-zinc-600">
                {{ t('storyflow.timeline.noMusic') }}
              </div>
            </div>
            <div
              ref="soundFxLaneRef"
              class="relative border-b border-line/40 bg-zinc-900/20"
              :class="LANE_HEIGHT_CLASS"
              :style="{ scrollMarginBottom: `${TIMELINE_TRACKS_BOTTOM_SPACER_PX}px` }"
            >
              <template v-if="soundFxClips.length">
                <StoryflowTimelineSoundFxClip
                  v-for="row in soundFxClips"
                  :key="row.id"
                  :clip="row.clip"
                  :global-start-sec="row.globalStartSec"
                  :global-end-sec="row.globalEndSec"
                  :linked="row.linked"
                  :pixels-per-sec="pixelsPerSec"
                  :selected="row.clip.id === store.selectedSoundFxClipId"
                  @select="store.selectSoundFxClip(row.clip.id)"
                  @gesture-start="(mode, event) => onSoundFxGestureStart(row, mode, event)"
                  @contextmenu="onSoundFxClipContextMenu(row, $event)"
                />
              </template>
              <div v-else class="flex h-full items-center px-2 text-[10px] text-zinc-600">
                {{ t('storyflow.timeline.noSoundFx') }}
              </div>
            </div>
            <div class="shrink-0" :style="{ height: `${TIMELINE_TRACKS_BOTTOM_SPACER_PX}px` }" aria-hidden="true" />
          </div>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          class="pointer-events-auto absolute bottom-0 top-0 z-20 h-auto min-h-0 w-3 -translate-x-1/2 cursor-ew-resize rounded-none border-0 !bg-transparent p-0 touch-none !transition-none"
          :class="draggingPlayhead ? 'bg-amber-400/10' : ''"
          :style="{ left: `${playheadLeftPx}px` }"
          :aria-label="t('storyflow.timeline.rulerSeek')"
          @pointerdown="onPlayheadPointerDown"
        >
          <span class="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-amber-400" />
          <span
            class="pointer-events-none absolute left-1/2 top-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-200 bg-amber-400 shadow"
          />
        </Button>
      </div>
    </div>

    <StoryflowElementContextMenu
      :open="elementContextMenu.open"
      :x="elementContextMenu.x"
      :y="elementContextMenu.y"
      :timeline-scene-id="elementContextMenu.sceneId"
      :timeline-global-start-sec="elementContextMenu.globalStart"
      @close="elementContextMenu.open = false"
    />
    <StoryflowTimelineAudioContextMenu
      :open="audioContextMenu.open"
      :x="audioContextMenu.x"
      :y="audioContextMenu.y"
      :clip="audioContextClip"
      @close="audioContextMenu.open = false"
    />
    <StoryflowSceneContextMenu
      :open="sceneContextMenu.open"
      :x="sceneContextMenu.x"
      :y="sceneContextMenu.y"
      :scene-id="sceneContextMenu.sceneId"
      @close="sceneContextMenu.open = false"
    />
    <StoryflowTimelineSoundFxContextMenu
      :open="soundFxContextMenu.open"
      :x="soundFxContextMenu.x"
      :y="soundFxContextMenu.y"
      :clip-id="soundFxContextMenu.clipId"
      @close="soundFxContextMenu.open = false"
    />
  </div>
</template>