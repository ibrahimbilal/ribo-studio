import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { usesOptimizedCfrExport } from './screensaverExportRoute'

const still = {
  renderingMode: 'optimized-cfr' as const,
  compositionPath: 'composition.png',
  mediaKind: 'image',
  mode: 'static',
}

describe('screensaver export engine', () => {
  it('keeps Optimized CFR for a silent still, including subscribe animation', () => {
    assert.equal(usesOptimizedCfrExport(still), true)
  })

  it('keeps Optimized CFR when sound effects are mixed at the CFR mux', () => {
    assert.equal(usesOptimizedCfrExport({ ...still, renderingMode: 'optimized-cfr' }), true)
  })

  it('leaves Fast VFR stills and video loops off the CFR engine', () => {
    assert.equal(usesOptimizedCfrExport({ ...still, renderingMode: 'fast-vfr' }), false)
    assert.equal(usesOptimizedCfrExport({ ...still, compositionPath: null }), false)
    assert.equal(
      usesOptimizedCfrExport({
        renderingMode: 'optimized-cfr',
        compositionPath: 'composition.png',
        mediaKind: 'video',
        mode: 'loop',
      }),
      false,
    )
  })
})
