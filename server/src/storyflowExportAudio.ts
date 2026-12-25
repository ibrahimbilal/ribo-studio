import type { StoryflowAudioMixSegment } from '../../shared/storyflowAudioMix'

function n(value: number): string {
  return (Math.round(value * 1000) / 1000).toFixed(3)
}

export function storyflowAudioSegmentFilter(segment: StoryflowAudioMixSegment, inputIndex: number): string[] {
  const label = `a${inputIndex}`
  const trimEndSec = segment.trimStartSec + segment.durationSec
  const fadeIn = segment.fadeInSec > 0 ? `,afade=t=in:st=0:d=${segment.fadeInSec}` : ''
  const fadeOut =
    segment.fadeOutSec > 0
      ? `,afade=t=out:st=${Math.max(0, segment.durationSec - segment.fadeOutSec)}:d=${segment.fadeOutSec}`
      : ''
  const tempo =
    Number.isFinite(segment.playbackRate) && Math.abs(segment.playbackRate - 1) > 0.001
      ? `,atempo=${n(segment.playbackRate)}`
      : ''
  return [
    `[${inputIndex}:a]atrim=start=${n(segment.trimStartSec)}:end=${n(trimEndSec)},asetpts=PTS-STARTPTS${tempo},volume=${segment.volume}${fadeIn}${fadeOut}[${label}]`,
    `[${label}]adelay=${Math.round(segment.startSec * 1000)}|${Math.round(segment.startSec * 1000)}[${label}d]`,
  ]
}

export function storyflowAudioMixFilter(segments: StoryflowAudioMixSegment[]): { filterParts: string[]; mixLabels: string[] } {
  const filterParts: string[] = []
  const mixLabels: string[] = []
  segments.forEach((segment, index) => {
    const inputIndex = index + 1
    const parts = storyflowAudioSegmentFilter(segment, inputIndex)
    filterParts.push(...parts)
    mixLabels.push(`[a${inputIndex}d]`)
  })
  return { filterParts, mixLabels }
}

export function storyflowAudioMixGraph(segments: StoryflowAudioMixSegment[]): string {
  const { filterParts, mixLabels } = storyflowAudioMixFilter(segments)
  if (mixLabels.length === 0) return ''
  if (mixLabels.length === 1) {
    return `${filterParts.join(';')};${mixLabels[0]}apad[aout]`
  }
  return `${filterParts.join(';')};${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.95:level=0:latency=0[aout]`
}