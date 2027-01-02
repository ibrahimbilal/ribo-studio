import type { StoryflowEncodeSettings, StoryflowExportQuality } from '../../shared/storyflowExport'
import { encoderArgs, type EncoderId } from './encoders'
import { x264Params, x264Threads } from './ffmpegThreading'

export interface StoryflowChosenEncoder {
  id: EncoderId
  label: string
  hardware: boolean
}

export function storyflowEncodeTier(quality: StoryflowExportQuality): 'standard' | 'high' {
  return quality === 'standard' ? 'standard' : 'high'
}

/** Video encoder CLI args for StoryFlow silent-video pass (pix_fmt applied separately). */
export function storyflowVideoEncodeArgs(encoder: StoryflowChosenEncoder, encode: StoryflowEncodeSettings): string[] {
  if (encoder.id === 'libx264') {
    const threads = x264Threads()
    return [
      '-c:v',
      'libx264',
      '-preset',
      encode.preset,
      '-crf',
      String(encode.crf),
      '-profile:v',
      encode.profile,
      '-threads',
      String(threads),
      '-x264-params',
      x264Params(threads),
    ]
  }
  const tier = encode.crf <= 18 ? 'high' : 'standard'
  return encoderArgs(encoder.id, tier, false).filter((arg) => arg !== '-pix_fmt' && arg !== 'yuv420p')
}