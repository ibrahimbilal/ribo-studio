import { storyflowTimelineAudioClips } from '@shared/storyflowAudioTimeline'
import { resolveStoryflowSoundFxGlobalStartSec } from '@shared/storyflowProject'
import {
  effectiveTrimDurationSec,
  type StoryflowBackgroundMusic,
  type StoryflowVoiceoverBinding,
} from '@shared/storyflowVoiceover'
import type { StoryflowDocument } from '@shared/storyflowProject'
import { storyflowCatalogSoundFxFilePath } from '@shared/storyflowCatalog'
import type { StoryflowSoundFxClip } from '@shared/storyflowSoundFx'
import { soundFxClipMixDurationSec } from '@shared/storyflowSoundFx'
import type { StoredStoryflowAudioAsset } from '../../../lib/idb'
import { computed, onBeforeUnmount, shallowRef, watch, type Ref } from 'vue'

function clampTime(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function audioGain(binding: StoryflowVoiceoverBinding | StoryflowBackgroundMusic, music?: boolean): number {
  const v = binding.volume
  if (!music || !('fadeInSec' in binding)) return v
  return v
}

export function useStoryflowProjectAudio(
  doc: Ref<StoryflowDocument>,
  audioAssets: Ref<StoredStoryflowAudioAsset[]>,
  audioUrls: Ref<Record<string, string>>,
  globalTimeSec: Ref<number>,
  playing: Ref<boolean>,
  soundFxClips: Ref<StoryflowSoundFxClip[]>,
  catalogSfxDurationById: Ref<Record<string, number>>,
  catalogSfxUrlById: Ref<Record<string, string>>,
) {
  const pool = shallowRef<HTMLAudioElement[]>([])

  const assetMeta = computed(() => audioAssets.value.map((item) => ({ id: item.id, durationSec: item.durationSec })))
  const clips = computed(() => storyflowTimelineAudioClips(doc.value, assetMeta.value))

  function disposePool(): void {
    for (const el of pool.value) {
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
    pool.value = []
  }

  function findUrl(assetId: string): string | null {
    return audioUrls.value[assetId] ?? null
  }

  function soundFxDurationSec(clip: StoryflowSoundFxClip): number {
    if (clip.source === 'upload' && clip.assetId) {
      return audioAssets.value.find((item) => item.id === clip.assetId)?.durationSec ?? 0
    }
    if (clip.source === 'catalog' && clip.catalogId) {
      return catalogSfxDurationById.value[clip.catalogId] ?? 0
    }
    return 0
  }

  function soundFxUrl(clip: StoryflowSoundFxClip): string | null {
    if (clip.source === 'catalog' && clip.catalogId) {
      return catalogSfxUrlById.value[clip.catalogId] ?? storyflowCatalogSoundFxFilePath(clip.catalogId)
    }
    if (clip.source === 'upload' && clip.assetId) return findUrl(clip.assetId)
    return null
  }

  function ensureElement(clipId: string, url: string): HTMLAudioElement {
    const existing = pool.value.find((item) => item.dataset.clipId === clipId)
    if (existing && existing.src.endsWith(url)) return existing
    const el = new Audio(url)
    el.preload = 'auto'
    el.dataset.clipId = clipId
    pool.value = [...pool.value.filter((item) => item.dataset.clipId !== clipId), el]
    return el
  }

  function musicGainAt(music: StoryflowBackgroundMusic, localSec: number, durationSec: number): number {
    let gain = music.volume
    if (music.fadeInSec > 0 && localSec < music.fadeInSec) {
      gain *= localSec / music.fadeInSec
    }
    const fadeOutStart = Math.max(0, durationSec - music.fadeOutSec)
    if (music.fadeOutSec > 0 && localSec > fadeOutStart) {
      gain *= Math.max(0, (durationSec - localSec) / music.fadeOutSec)
    }
    return gain
  }

  function sfxGainAt(clip: StoryflowSoundFxClip, localSec: number, playable: number): number {
    let gain = clip.volume
    if (clip.fadeInSec > 0 && localSec < clip.fadeInSec) gain *= localSec / clip.fadeInSec
    const fadeOutStart = Math.max(0, playable - clip.fadeOutSec)
    if (clip.fadeOutSec > 0 && localSec > fadeOutStart) {
      gain *= Math.max(0, (playable - localSec) / clip.fadeOutSec)
    }
    return Math.min(1, gain)
  }

  function syncElement(
    el: HTMLAudioElement,
    binding: StoryflowVoiceoverBinding,
    assetDurationSec: number,
    globalStart: number,
    t: number,
    shouldPlay: boolean,
    music?: StoryflowBackgroundMusic,
    clipDuration?: number,
  ): void {
    const trimStart = binding.trim.startSec
    const playable = effectiveTrimDurationSec(binding.trim, assetDurationSec)
    const localGlobal = t - globalStart
    if (localGlobal < 0 || localGlobal > playable + 0.02) {
      if (!el.paused) el.pause()
      return
    }
    const target = trimStart + localGlobal
    if (Math.abs(el.currentTime - target) > 0.12 && !shouldPlay) {
      el.currentTime = target
    } else if (shouldPlay && Math.abs(el.currentTime - target) > 0.35) {
      el.currentTime = target
    }
    let gain = audioGain(binding, Boolean(music))
    if (music && clipDuration !== undefined) {
      gain = musicGainAt(music, localGlobal, clipDuration)
    }
    el.volume = clampTime(gain, 0, 1)
    el.playbackRate = 1
    if (shouldPlay && el.paused) {
      void el.play().catch(() => {})
    } else if (!shouldPlay && !el.paused) {
      el.pause()
    }
  }

  function syncSoundFx(el: HTMLAudioElement, clip: StoryflowSoundFxClip, t: number, shouldPlay: boolean): void {
    const assetDur = soundFxDurationSec(clip)
    const playable = soundFxClipMixDurationSec(clip, assetDur)
    if (playable <= 0) return
    const globalStart = resolveStoryflowSoundFxGlobalStartSec(doc.value, clip)
    const localGlobal = t - globalStart
    if (localGlobal < 0 || localGlobal > playable + 0.02) {
      if (!el.paused) el.pause()
      return
    }
    const trimStart = clip.trim.startSec
    const target = trimStart + localGlobal
    if (Math.abs(el.currentTime - target) > 0.12 && !shouldPlay) {
      el.currentTime = target
    } else if (shouldPlay && Math.abs(el.currentTime - target) > 0.35) {
      el.currentTime = target
    }
    el.volume = clampTime(sfxGainAt(clip, localGlobal, playable), 0, 1)
    el.playbackRate = clip.playbackRate
    if (shouldPlay && el.paused) void el.play().catch(() => {})
    else if (!shouldPlay && !el.paused) el.pause()
  }

  function syncToClock(): void {
    const t = globalTimeSec.value
    const shouldPlay = playing.value
    for (const clip of clips.value) {
      const url = findUrl(clip.assetId)
      if (!url) continue
      const asset = audioAssets.value.find((item) => item.id === clip.assetId)
      const duration = asset?.durationSec ?? 0
      const el = ensureElement(clip.id, url)
      if (clip.kind === 'background') {
        const music = clip.binding as StoryflowBackgroundMusic
        syncElement(
          el,
          music,
          duration,
          clip.globalStartSec,
          t,
          shouldPlay,
          music,
          clip.globalEndSec - clip.globalStartSec,
        )
        continue
      }
      syncElement(el, clip.binding as StoryflowVoiceoverBinding, duration, clip.globalStartSec, t, shouldPlay)
    }
    for (const clip of soundFxClips.value) {
      const url = soundFxUrl(clip)
      if (!url) continue
      const el = ensureElement(`sfx-${clip.id}`, url)
      syncSoundFx(el, clip, t, shouldPlay)
    }
  }

  watch(
    [globalTimeSec, playing, clips, soundFxClips, audioUrls, catalogSfxDurationById, catalogSfxUrlById],
    () => syncToClock(),
    {
      immediate: true,
    },
  )

  watch(playing, (value) => {
    if (!value) {
      for (const el of pool.value) el.pause()
    }
  })

  onBeforeUnmount(() => disposePool())

  return { clips }
}