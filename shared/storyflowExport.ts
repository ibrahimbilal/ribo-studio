import { storyflowTotalDurationSec } from './storyflowTimeline'
import type { StoryflowDocument } from './storyflowProject'

export const STORYFLOW_EXPORT_QUALITIES = ['standard', 'high', 'maximum'] as const
export type StoryflowExportQuality = (typeof STORYFLOW_EXPORT_QUALITIES)[number]

export interface StoryflowExportRequest {
  width: 1920 | 3840
  height: 1080 | 2160
  fps: 30 | 60
  quality: StoryflowExportQuality
}

export interface StoryflowEncodeSettings {
  crf: number
  preset: string
  profile: string
  pixelFormat: string
  audioBitrate: string
}

export function resolveStoryflowEncodeSettings(quality: StoryflowExportQuality): StoryflowEncodeSettings {
  switch (quality) {
    case 'maximum':
      return { crf: 16, preset: 'slow', profile: 'high', pixelFormat: 'yuv420p', audioBitrate: '320k' }
    case 'high':
      return { crf: 20, preset: 'medium', profile: 'high', pixelFormat: 'yuv420p', audioBitrate: '192k' }
    case 'standard':
    default:
      return { crf: 23, preset: 'medium', profile: 'main', pixelFormat: 'yuv420p', audioBitrate: '160k' }
  }
}

export function storyflowExportFrameCount(doc: StoryflowDocument, fps: number): number {
  const duration = storyflowTotalDurationSec(doc.scenes)
  if (duration <= 0 || fps <= 0) return 0
  return Math.max(1, Math.ceil(duration * fps))
}

export function storyflowFrameTimestampSec(frameIndex: number, fps: number): number {
  return frameIndex / fps
}

/** Sample time at the middle of each export frame for smoother scene transitions. */
export function storyflowExportFrameTimestampSec(frameIndex: number, fps: number): number {
  if (fps <= 0) return 0
  return (frameIndex + 0.5) / fps
}

export function defaultStoryflowExportRequest(doc: StoryflowDocument): StoryflowExportRequest {
  return {
    width: doc.export.width === 3840 ? 3840 : 1920,
    height: doc.export.height === 2160 ? 2160 : 1080,
    fps: doc.export.fps === 60 ? 60 : 30,
    quality: 'high',
  }
}