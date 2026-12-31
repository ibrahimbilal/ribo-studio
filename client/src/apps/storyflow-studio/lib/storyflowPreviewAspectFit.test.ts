import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fitStoryflowPreviewFrame } from './storyflowPreviewAspectFit'

describe('fitStoryflowPreviewFrame', () => {
  it('fits 16:9 in a wide box by width', () => {
    const fit = fitStoryflowPreviewFrame(691, 500, 1920, 1080)
    assert.ok(fit)
    assert.equal(fit.width, 691)
    assert.equal(fit.height, 389)
    assert.ok(Math.abs(fit.width / fit.height - 16 / 9) < 0.02)
  })

  it('fits 16:9 in a short box by height', () => {
    const fit = fitStoryflowPreviewFrame(800, 360, 1920, 1080)
    assert.ok(fit)
    assert.equal(fit.height, 360)
    assert.equal(fit.width, 640)
  })

  it('fits 9:16 in a tall narrow box', () => {
    const fit = fitStoryflowPreviewFrame(300, 700, 1080, 1920)
    assert.ok(fit)
    assert.equal(fit.width, 300)
    assert.equal(fit.height, 533)
    assert.ok(Math.abs(fit.width / fit.height - 9 / 16) < 0.02)
  })

  it('fits 1:1 square', () => {
    const fit = fitStoryflowPreviewFrame(400, 300, 1080, 1080)
    assert.ok(fit)
    assert.equal(fit.width, 300)
    assert.equal(fit.height, 300)
  })

  it('returns null when the box is too small', () => {
    assert.equal(fitStoryflowPreviewFrame(4, 400, 1920, 1080), null)
  })
})