import type { StoryflowScene } from './storyflowProject'
import type { StoryflowSceneSegment } from './storyflowTimeline'

export const STORYFLOW_TRANSITION_KINDS = ['cut', 'fade', 'fadeWhite'] as const
export type StoryflowSceneTransition = (typeof STORYFLOW_TRANSITION_KINDS)[number]
export const DEFAULT_TRANSITION_DURATION_SEC = 0.5
export const MAX_TRANSITION_DURATION_SEC = 3

export function parseSceneTransition(value: unknown): StoryflowSceneTransition {
  if (typeof value === 'string' && (STORYFLOW_TRANSITION_KINDS as readonly string[]).includes(value)) {
    return value as StoryflowSceneTransition
  }
  return 'cut'
}

export function clampTransitionDuration(value: number, sceneDurationSec: number): number {
  if (!Number.isFinite(value)) return DEFAULT_TRANSITION_DURATION_SEC
  const max = Math.min(MAX_TRANSITION_DURATION_SEC, Math.max(0, sceneDurationSec * 0.5))
  return Math.min(max, Math.max(0, value))
}

export interface SceneTransitionBlend {
  /** Primary scene (outgoing during crossfade) */
  primarySceneId: string
  primaryLocalTimeSec: number
  /** Incoming scene when crossfading */
  blendSceneId: string | null
  blendLocalTimeSec: number
  /** 0 = primary only, 1 = blend only */
  blendMix: number
  /** Overlay color for fade / fadeWhite between cuts */
  overlayColor: '#000000' | '#ffffff' | null
  overlayOpacity: number
}

export function sceneTransitionAt(
  globalTimeSec: number,
  segments: StoryflowSceneSegment[],
  scenes: StoryflowScene[],
): SceneTransitionBlend | null {
  if (!segments.length) return null
  const located = locateWithNext(globalTimeSec, segments, scenes)
  if (!located) return null
  const scene = scenes.find((item) => item.id === located.segment.sceneId)
  const nextScene = located.next ? scenes.find((item) => item.id === located.next!.sceneId) : null
  const transition = scene?.transition ?? 'cut'
  const duration = clampTransitionDuration(scene?.transitionDurationSec ?? DEFAULT_TRANSITION_DURATION_SEC, located.segment.durationSec)

  const base: SceneTransitionBlend = {
    primarySceneId: located.segment.sceneId,
    primaryLocalTimeSec: located.localTimeSec,
    blendSceneId: null,
    blendLocalTimeSec: 0,
    blendMix: 0,
    overlayColor: null,
    overlayOpacity: 0,
  }

  if (!located.next || transition === 'cut' || duration <= 0) return base

  const windowStart = located.segment.endSec - duration
  if (globalTimeSec < windowStart) return base

  const mix = Math.min(1, Math.max(0, (globalTimeSec - windowStart) / duration))
  const elapsedInTransitionSec = globalTimeSec - windowStart
  const blendLocal = Math.min(located.next.durationSec, elapsedInTransitionSec)

  if (transition === 'fade' || transition === 'fadeWhite') {
    return {
      ...base,
      blendSceneId: located.next.sceneId,
      blendLocalTimeSec: blendLocal,
      blendMix: mix,
      overlayColor: transition === 'fadeWhite' ? '#ffffff' : '#000000',
      overlayOpacity: mix < 0.5 ? mix * 2 : (1 - mix) * 2,
    }
  }

  return {
    ...base,
    blendSceneId: located.next.sceneId,
    blendLocalTimeSec: blendLocal,
    blendMix: mix,
    overlayColor: null,
    overlayOpacity: 0,
  }
}

const SEGMENT_BOUNDARY_EPSILON_SEC = 1e-4

function locateWithNext(
  globalTimeSec: number,
  segments: StoryflowSceneSegment[],
  scenes: StoryflowScene[],
): { segment: StoryflowSceneSegment; next: StoryflowSceneSegment | null; localTimeSec: number } | null {
  const clamped = Math.max(0, globalTimeSec)
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index]!
    const isLast = index === segments.length - 1
    const scene = scenes.find((item) => item.id === segment.sceneId)
    const transition = scene?.transition ?? 'cut'
    const transitionDuration =
      transition === 'cut'
        ? 0
        : clampTransitionDuration(scene?.transitionDurationSec ?? DEFAULT_TRANSITION_DURATION_SEC, segment.durationSec)
    const onOutgoingTransitionBoundary =
      !isLast &&
      transitionDuration > 0 &&
      clamped >= segment.endSec - SEGMENT_BOUNDARY_EPSILON_SEC &&
      clamped <= segment.endSec + SEGMENT_BOUNDARY_EPSILON_SEC
    if (clamped < segment.endSec || isLast || onOutgoingTransitionBoundary) {
      const localTimeSec = Math.min(segment.durationSec, Math.max(0, clamped - segment.startSec))
      const next = isLast ? null : segments[index + 1]!
      return { segment, next, localTimeSec }
    }
  }
  return null
}