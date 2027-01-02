import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  STORYFLOW_BUILTIN_ICON_IDS,
  storyflowBuiltinIconSvg,
} from './storyflowBuiltinIconHugeicons'
import { extractStoryflowIconStrokePaths, parseStoryflowIconViewBox } from './storyflowIconSvg'

describe('storyflow builtin Hugeicons', () => {
  it('serializes every catalog icon with a valid viewBox and stroke paths', () => {
    assert.ok(STORYFLOW_BUILTIN_ICON_IDS.length >= 30)
    for (const id of STORYFLOW_BUILTIN_ICON_IDS) {
      const markup = storyflowBuiltinIconSvg(id)
      assert.ok(markup, id)
      assert.match(markup!, /<svg\b/i)
      const [,, width, height] = parseStoryflowIconViewBox(markup!)
      assert.ok(width > 0 && height > 0, id)
      const paths = extractStoryflowIconStrokePaths(markup!)
      assert.ok(paths.length > 0, `expected stroke paths for ${id}`)
    }
  })
})