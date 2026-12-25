import type { StoryflowAudioMixSegment } from '../../shared/storyflowAudioMix'

function n(value: number): string {
  return (Math.round(value * 1000) / 1000).toFixed(3)
}

/** Positive export timeline length for bounded `apad` / `atrim` in the mix graph. */
export function clampStoryflowAudioMixDurationSec(totalDurationSec: number): number {
  if (!Number.isFinite(totalDurationSec) || totalDurationSec <= 0) return 0.001
  return Math.max(0.001, totalDurationSec)
}

function padAndTrimToExportDuration(label: string, totalDurationSec: number): string {
  const dur = n(clampStoryflowAudioMixDurationSec(totalDurationSec))
  return `[${label}]apad=whole_dur=${dur},atrim=0:${dur},asetpts=PTS-STARTPTS[aout]`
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

export function storyflowAudioMixFilter(
  segments: StoryflowAudioMixSegment[],
  firstAudioInputIndex = 1,
): { filterParts: string[]; mixLabels: string[] } {
  const filterParts: string[] = []
  const mixLabels: string[] = []
  segments.forEach((segment, index) => {
    const inputIndex = firstAudioInputIndex + index
    const parts = storyflowAudioSegmentFilter(segment, inputIndex)
    filterParts.push(...parts)
    mixLabels.push(`[a${inputIndex}d]`)
  })
  return { filterParts, mixLabels }
}

export function storyflowAudioMixGraph(
  segments: StoryflowAudioMixSegment[],
  totalDurationSec: number,
  firstAudioInputIndex = 1,
): string {
  const { filterParts, mixLabels } = storyflowAudioMixFilter(segments, firstAudioInputIndex)
  if (mixLabels.length === 0) return ''
  const exportDur = clampStoryflowAudioMixDurationSec(totalDurationSec)
  if (mixLabels.length === 1) {
    const delayedLabel = mixLabels[0]!.slice(1, -1)
    return `${filterParts.join(';')};${padAndTrimToExportDuration(delayedLabel, exportDur)}`
  }
  const dur = n(exportDur)
  return `${filterParts.join(';')};${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.95:level=0:latency=0,apad=whole_dur=${dur},atrim=0:${dur},asetpts=PTS-STARTPTS[aout]`
}