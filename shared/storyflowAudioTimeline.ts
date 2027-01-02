import {
  effectiveTrimDurationSec,
  type StoryflowContinuousVoiceover,
  type StoryflowVoiceoverBinding,
} from './storyflowVoiceover'
import { elementVisualStateAt } from './storyflowAnimationTimeline'
import { storyflowSceneSegments } from './storyflowTimeline'
import type { StoryflowBackgroundMusic, StoryflowDocument, StoryflowElement, StoryflowScene } from './storyflowProject'
import type { StoryflowSoundFxClip } from './storyflowSoundFx'

export interface StoryflowAudioAssetMeta {
  id: string
  durationSec: number
}

export interface StoryflowTimelineAudioClip {
  id: string
  kind: 'narration' | 'scene-voiceover' | 'continuous' | 'background'
  label: string
  assetId: string
  globalStartSec: number
  globalEndSec: number
  binding: StoryflowVoiceoverBinding | StoryflowContinuousVoiceover | StoryflowBackgroundMusic
  sceneId?: string
  voiceoverId?: string
}

function clipFromBinding(
  id: string,
  kind: StoryflowTimelineAudioClip['kind'],
  label: string,
  binding: StoryflowVoiceoverBinding,
  assetDurationSec: number,
  globalStartSec: number,
  sceneId?: string,
  voiceoverId?: string,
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
    voiceoverId,
  }
}

export function storyflowTimelineAudioClips(
  doc: StoryflowDocument,
  assets: StoryflowAudioAssetMeta[],
): StoryflowTimelineAudioClip[] {
  const durationById = new Map(assets.map((item) => [item.id, item.durationSec]))
  const clips: StoryflowTimelineAudioClip[] = []

  const narrationList = Array.isArray(doc.narrationClips) ? doc.narrationClips : []
  narrationList.forEach((track, index) => {
    const assetDur = durationById.get(track.assetId) ?? 0
    const label = `Narration ${index + 1}`
    const clip = clipFromBinding(
      `narration-${track.id}`,
      'narration',
      label,
      track,
      assetDur,
      0,
      undefined,
      track.id,
    )
    if (clip) clips.push(clip)
  })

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

function findElementInScenes(
  scenes: StoryflowScene[],
  elementId: string,
): { scene: StoryflowScene; element: StoryflowElement } | null {
  for (const scene of scenes) {
    const element = scene.elements.find((el) => el.id === elementId)
    if (element) return { scene, element }
  }
  return null
}

/** Global timeline start (seconds) for a sound FX clip, honoring optional element link. */
export function resolveStoryflowSoundFxGlobalStartSec(doc: StoryflowDocument, clip: StoryflowSoundFxClip): number {
  const base = Math.max(0, clip.startOffsetSec)
  if (!clip.linkedElementId) return base
  const found = findElementInScenes(doc.scenes, clip.linkedElementId)
  if (!found) return base
  const { scene, element } = found
  const segment = storyflowSceneSegments(doc.scenes).find((row) => row.sceneId === scene.id)
  const sceneStart = segment?.startSec ?? 0
  const sceneDuration = scene.durationSec
  const trigger = clip.linkedTrigger ?? 'entrance'
  if (trigger === 'exit') {
    const state = elementVisualStateAt(sceneDuration, sceneDuration, element)
    if (state.lifecycle === 'exit' || element.animation.exit.enabled) {
      const exitBegin = element.animation.exit.enabled ? element.animation.exit.startSec : element.endTime
      return sceneStart + exitBegin + base
    }
    return sceneStart + element.endTime + base
  }
  const entrance = element.animation.entrance
  const entranceBegin = entrance.enabled ? entrance.startSec + entrance.delaySec : element.startTime
  return sceneStart + entranceBegin + base
}