import {
  effectiveTrimDurationSec,
  type StoryflowContinuousVoiceover,
  type StoryflowVoiceoverBinding,
} from './storyflowVoiceover'
import type { StoryflowBackgroundMusic, StoryflowDocument, StoryflowScene } from './storyflowProject'
import { storyflowSceneSegments } from './storyflowTimeline'

export interface StoryflowAudioAssetMeta {
  id: string
  durationSec: number
}

export interface StoryflowTimelineAudioClip {
  id: string
  kind: 'scene-voiceover' | 'continuous' | 'background'
  label: string
  assetId: string
  globalStartSec: number
  globalEndSec: number
  binding: StoryflowVoiceoverBinding | StoryflowContinuousVoiceover | StoryflowBackgroundMusic
  sceneId?: string
}

function clipFromBinding(
  id: string,
  kind: StoryflowTimelineAudioClip['kind'],
  label: string,
  binding: StoryflowVoiceoverBinding,
  assetDurationSec: number,
  globalStartSec: number,
  sceneId?: string,
): StoryflowTimelineAudioClip | null {
  const trimmed = effectiveTrimDurationSec(binding.trim, assetDurationSec)
  if (trimmed <= 0) return null
  const start = globalStartSec + binding.startOffsetSec
  return {
    id,
    kind,
    label,
    assetId: binding.assetId,
    globalStartSec: start,
    globalEndSec: start + trimmed,
    binding,
    sceneId,
  }
}

export function storyflowTimelineAudioClips(
  doc: StoryflowDocument,
  assets: StoryflowAudioAssetMeta[],
): StoryflowTimelineAudioClip[] {
  const durationById = new Map(assets.map((item) => [item.id, item.durationSec]))
  const segments = storyflowSceneSegments(doc.scenes)
  const clips: StoryflowTimelineAudioClip[] = []

  for (const scene of doc.scenes) {
    const binding = scene.voiceover
    if (!binding) continue
    const assetDur = durationById.get(binding.assetId) ?? 0
    const segment = segments.find((item) => item.sceneId === scene.id)
    if (!segment) continue
    const clip = clipFromBinding(
      `scene-vo-${scene.id}`,
      'scene-voiceover',
      scene.name,
      binding,
      assetDur,
      segment.startSec,
      scene.id,
    )
    if (clip) clips.push(clip)
  }

  const continuous = doc.continuousVoiceover
  if (continuous?.enabled && continuous.assetId) {
    const assetDur = durationById.get(continuous.assetId) ?? 0
    const clip = clipFromBinding('continuous-vo', 'continuous', 'Continuous narration', continuous, assetDur, 0)
    if (clip) clips.push(clip)
  }

  const music = doc.backgroundMusic
  if (music?.assetId) {
    const assetDur = durationById.get(music.assetId) ?? 0
    const trimmed = effectiveTrimDurationSec(music.trim, assetDur)
    if (trimmed > 0) {
      const start = music.startSec
      const end = music.endSec === null ? start + trimmed : Math.min(start + trimmed, music.endSec)
      clips.push({
        id: 'bg-music',
        kind: 'background',
        label: music.label || 'Background music',
        assetId: music.assetId,
        globalStartSec: start,
        globalEndSec: end,
        binding: music,
      })
    }
  }

  return clips.sort((a, b) => a.globalStartSec - b.globalStartSec)
}

export function sceneForAudioClip(
  scenes: StoryflowScene[],
  clip: StoryflowTimelineAudioClip,
): StoryflowScene | null {
  if (!clip.sceneId) return null
  return scenes.find((item) => item.id === clip.sceneId) ?? null
}