import type { StoryflowScene } from './storyflowProject'

export interface StoryflowSceneSegment {
  sceneId: string
  startSec: number
  durationSec: number
  endSec: number
}

export function storyflowSceneSegments(scenes: StoryflowScene[]): StoryflowSceneSegment[] {
  let startSec = 0
  return scenes.map((scene) => {
    const durationSec = Math.max(0, scene.durationSec)
    const segment: StoryflowSceneSegment = {
      sceneId: scene.id,
      startSec,
      durationSec,
      endSec: startSec + durationSec,
    }
    startSec += durationSec
    return segment
  })
}

export function storyflowTotalDurationSec(scenes: StoryflowScene[]): number {
  return scenes.reduce((sum, scene) => sum + Math.max(0, scene.durationSec), 0)
}

export function storyflowLocateSceneAtTime(
  segments: StoryflowSceneSegment[],
  timeSec: number,
): { sceneId: string; localTimeSec: number } | null {
  if (!segments.length) return null
  const clamped = Math.max(0, timeSec)
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index]!
    const isLast = index === segments.length - 1
    if (clamped < segment.endSec || isLast) {
      const localTimeSec = Math.min(segment.durationSec, Math.max(0, clamped - segment.startSec))
      return { sceneId: segment.sceneId, localTimeSec }
    }
  }
  return null
}

export function seekStoryflowGlobalTime(timeSec: number, totalDurationSec: number): number {
  if (totalDurationSec <= 0) return 0
  return Math.min(totalDurationSec, Math.max(0, timeSec))
}