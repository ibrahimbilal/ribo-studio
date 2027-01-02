import {
  resolveStoryflowSoundFxGlobalStartSec,
  storyflowTimelineAudioClips,
  type StoryflowTimelineAudioClip,
} from './storyflowAudioTimeline'
import type { StoryflowDocument } from './storyflowProject'
import { soundFxClipAudioKey, soundFxClipMixDurationSec } from './storyflowSoundFx'
import { effectiveTrimDurationSec, type StoryflowBackgroundMusic } from './storyflowVoiceover'

export interface StoryflowAudioMixInput {
  assetPathById: Record<string, string>
  assetDurationById: Record<string, number>
}

export interface StoryflowAudioMixSegment {
  path: string
  startSec: number
  /** Seconds to skip at the start of the source file (trim start). */
  trimStartSec: number
  durationSec: number
  volume: number
  fadeInSec: number
  fadeOutSec: number
  playbackRate: number
  label: string
}

export function storyflowAudioMixSegments(
  doc: StoryflowDocument,
  input: StoryflowAudioMixInput,
): StoryflowAudioMixSegment[] {
  const meta = Object.entries(input.assetDurationById).map(([id, durationSec]) => ({ id, durationSec }))
  const clips = storyflowTimelineAudioClips(doc, meta)
  const segments: StoryflowAudioMixSegment[] = []
  for (const clip of clips) {
    const path = input.assetPathById[clip.assetId]
    if (!path) continue
    const assetDur = input.assetDurationById[clip.assetId] ?? 0
    const binding = clip.binding
    const trimDur = effectiveTrimDurationSec(binding.trim, assetDur)
    if (trimDur <= 0) continue
    const fadeIn = clip.kind === 'background' ? (binding as StoryflowBackgroundMusic).fadeInSec : 0
    const fadeOut = clip.kind === 'background' ? (binding as StoryflowBackgroundMusic).fadeOutSec : 0
    segments.push({
      path,
      startSec: clip.globalStartSec,
      trimStartSec: binding.trim.startSec,
      durationSec: Math.min(trimDur, clip.globalEndSec - clip.globalStartSec),
      volume: binding.volume,
      fadeInSec: fadeIn,
      fadeOutSec: fadeOut,
      playbackRate: 1,
      label: clip.label,
    })
  }
  for (const sfx of doc.soundFxClips ?? []) {
    const assetKey = soundFxClipAudioKey(sfx)
    if (!assetKey) continue
    const filePath = input.assetPathById[assetKey]
    if (!filePath) continue
    const assetDur = input.assetDurationById[assetKey] ?? 0
    const durationSec = soundFxClipMixDurationSec(sfx, assetDur)
    if (durationSec <= 0) continue
    segments.push({
      path: filePath,
      startSec: resolveStoryflowSoundFxGlobalStartSec(doc, sfx),
      trimStartSec: sfx.trim.startSec,
      durationSec,
      volume: sfx.volume,
      fadeInSec: sfx.fadeInSec,
      fadeOutSec: sfx.fadeOutSec,
      playbackRate: sfx.playbackRate,
      label: sfx.label,
    })
  }
  return segments.sort((a, b) => a.startSec - b.startSec)
}

export function clipStartsInside(clip: StoryflowTimelineAudioClip, t: number): boolean {
  return t >= clip.globalStartSec && t < clip.globalEndSec
}