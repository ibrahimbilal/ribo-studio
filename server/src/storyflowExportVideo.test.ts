import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { resolveStoryflowEncodeSettings } from '../../shared/storyflowExport'
import { storyflowVideoEncodeArgs } from './storyflowExportVideo'

describe('storyflow video encode args', () => {
  it('uses selected hardware encoder codec instead of libx264', () => {
    const encode = resolveStoryflowEncodeSettings('high')
    const args = storyflowVideoEncodeArgs(
      { id: 'h264_nvenc', label: 'NVIDIA NVENC', hardware: true },
      encode,
    )
    assert.ok(args.includes('-c:v'))
    assert.equal(args[args.indexOf('-c:v') + 1], 'h264_nvenc')
    assert.equal(args.includes('libx264'), false)
  })

  it('keeps storyflow crf settings for libx264', () => {
    const encode = resolveStoryflowEncodeSettings('maximum')
    const args = storyflowVideoEncodeArgs({ id: 'libx264', label: 'CPU', hardware: false }, encode)
    assert.ok(args.includes('-crf'))
    assert.equal(args[args.indexOf('-crf') + 1], '16')
    assert.equal(args[args.indexOf('-preset') + 1], 'slow')
  })
})