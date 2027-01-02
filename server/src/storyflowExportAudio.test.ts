import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'
import type { StoryflowAudioMixSegment } from '../../shared/storyflowAudioMix'
import { checkFfmpeg, execFileAsync, ffmpegBinary, ffprobeBinary } from './binaries'
import {
  clampStoryflowAudioMixDurationSec,
  storyflowAudioMixGraph,
  storyflowAudioSegmentFilter,
} from './storyflowExportAudio'

function segment(overrides: Partial<StoryflowAudioMixSegment> = {}): StoryflowAudioMixSegment {
  return {
    path: '/tmp/a.mp3',
    startSec: 0,
    trimStartSec: 0,
    durationSec: 10,
    volume: 1,
    fadeInSec: 0,
    fadeOutSec: 0,
    playbackRate: 1,
    label: 'test',
    ...overrides,
  }
}

const EXPORT_DUR_SEC = 12.5

function assertBoundedApad(graph: string, totalDurationSec: number): void {
  const dur = clampStoryflowAudioMixDurationSec(totalDurationSec).toFixed(3)
  assert.match(graph, new RegExp(`apad=whole_dur=${dur.replace('.', '\\.')}`))
  assert.doesNotMatch(graph, /\bapad\[aout\]/)
  assert.doesNotMatch(graph, /\bapad(?!=whole_dur=)/)
}

describe('storyflow export audio filters', () => {
  it('trims from non-zero start in the source file', () => {
    const parts = storyflowAudioSegmentFilter(segment({ trimStartSec: 3, durationSec: 5 }), 1)
    assert.match(parts[0]!, /atrim=start=3(\.0+)?(:end=8(\.0+)?)?/)
  })

  it('applies playback rate when exporting', () => {
    const parts = storyflowAudioSegmentFilter(segment({ playbackRate: 0.9, durationSec: 4 }), 1)
    assert.match(parts[0]!, /atempo=0\.9/)
  })

  it('disables amix normalization and adds a limiter for multi-track', () => {
    const graph = storyflowAudioMixGraph(
      [segment({ label: 'a' }), segment({ label: 'b', startSec: 1 })],
      EXPORT_DUR_SEC,
    )
    assert.match(graph, /normalize=0/)
    assert.match(graph, /alimiter=/)
    assert.match(graph, /amix=inputs=2/)
    assertBoundedApad(graph, EXPORT_DUR_SEC)
  })

  it('uses bounded apad for sfx-only, voiceover+sfx, and music+sfx graphs', () => {
    const sfxOnly = storyflowAudioMixGraph(
      [
        segment({
          label: 'SFX',
          startSec: 2,
          durationSec: 0.4,
          volume: 0.9,
          playbackRate: 0.95,
        }),
      ],
      EXPORT_DUR_SEC,
    )
    assertBoundedApad(sfxOnly, EXPORT_DUR_SEC)

    const voAndSfx = storyflowAudioMixGraph(
      [
        segment({ label: 'VO', startSec: 0, durationSec: 8, volume: 1 }),
        segment({ label: 'SFX', startSec: 1.5, durationSec: 0.3, volume: 0.8 }),
      ],
      EXPORT_DUR_SEC,
    )
    assertBoundedApad(voAndSfx, EXPORT_DUR_SEC)

    const musicAndSfx = storyflowAudioMixGraph(
      [
        segment({
          label: 'Music',
          startSec: 0,
          durationSec: EXPORT_DUR_SEC,
          fadeInSec: 0.5,
          fadeOutSec: 1,
        }),
        segment({ label: 'SFX', startSec: 4, durationSec: 0.25, volume: 1.1 }),
      ],
      EXPORT_DUR_SEC,
    )
    assertBoundedApad(musicAndSfx, EXPORT_DUR_SEC)
  })

  it('runs ffmpeg mix graph with synthetic wav and finishes near export duration', async () => {
    if (!(await checkFfmpeg())) return
    const tmp = await mkdtemp(path.join(os.tmpdir(), 'storyflow-audio-mix-'))
    try {
      const wavIn = path.join(tmp, 'clip.wav')
      const audioOut = path.join(tmp, 'mix.m4a')
      await execFileAsync(
        ffmpegBinary(),
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-y',
          '-f',
          'lavfi',
          '-i',
          'sine=frequency=880:duration=0.25',
          '-ar',
          '48000',
          '-ac',
          '2',
          wavIn,
        ],
        { windowsHide: true },
      )
      const graph = storyflowAudioMixGraph(
        [
          segment({
            path: wavIn,
            label: 'SFX',
            startSec: 0.5,
            durationSec: 0.25,
            volume: 0.75,
          }),
        ],
        EXPORT_DUR_SEC,
        0,
      )
      await execFileAsync(
        ffmpegBinary(),
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-y',
          '-i',
          wavIn,
          '-filter_complex',
          graph,
          '-map',
          '[aout]',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          audioOut,
        ],
        { windowsHide: true, timeout: 30_000 },
      )
      const { stdout } = await execFileAsync(
        ffprobeBinary(),
        [
          '-v',
          'error',
          '-show_entries',
          'format=duration',
          '-of',
          'default=noprint_wrappers=1:nokey=1',
          audioOut,
        ],
        { windowsHide: true },
      )
      const probed = Number(stdout.trim())
      assert.ok(Number.isFinite(probed))
      assert.ok(Math.abs(probed - EXPORT_DUR_SEC) < 0.15, `expected ~${EXPORT_DUR_SEC}s, got ${probed}`)
    } finally {
      await rm(tmp, { recursive: true, force: true })
    }
  })
})