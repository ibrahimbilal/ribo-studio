import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  extractStoryflowIconStrokePaths,
  parseStoryflowIconViewBox,
  storyflowIconNeedsRasterPaint,
  tintStoryflowIconSvg,
} from './storyflowIconSvg'

describe('storyflow icon SVG', () => {
  it('parses arbitrary viewBox values', () => {
    const vb = parseStoryflowIconViewBox('<svg viewBox="0 0 32 16"></svg>')
    assert.deepEqual(vb, [0, 0, 32, 16])
  })

  it('tints currentColor strokes and applies stroke width on the root', () => {
    const tinted = tintStoryflowIconSvg(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/></svg>',
      { color: '#ff00aa', strokeWidth: 3.5 },
    )
    assert.match(tinted, /stroke="#ff00aa"/i)
    assert.match(tinted, /stroke-width="3\.5"/i)
  })

  it('extracts path, circle, rect, polygon, polyline, and line primitives', () => {
  const svg = `<svg viewBox="0 0 24 24">
      <path d="M1 2 L 3 4"/>
      <circle cx="12" cy="12" r="5"/>
      <rect x="2" y="3" width="4" height="6"/>
      <polygon points="0,0 10,0 5,8"/>
      <polyline points="1,1 2,2 3,1"/>
      <line x1="0" y1="0" x2="10" y2="10"/>
    </svg>`
    const paths = extractStoryflowIconStrokePaths(svg)
    assert.equal(paths.length, 6)
    assert.ok(paths.includes('M1 2 L 3 4'))
    assert.ok(paths.some((d) => /^M 7 12/.test(d)))
    assert.ok(paths.some((d) => /^M 2 3 H 6/.test(d)))
    assert.ok(paths.some((d) => /Z$/.test(d)))
    assert.ok(paths.some((d) => /^M 1 1/.test(d)))
    assert.ok(paths.includes('M 0 0 L 10 10'))
  })

  it('flags SVGs without drawable stroke geometry for raster fallback', () => {
    assert.equal(storyflowIconNeedsRasterPaint('<svg><text>Hi</text></svg>'), true)
    assert.equal(
      storyflowIconNeedsRasterPaint('<svg><path d="M0 0 L 2 2"/></svg>'),
      false,
    )
  })
})