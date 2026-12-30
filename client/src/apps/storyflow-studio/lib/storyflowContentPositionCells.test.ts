import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  storyflowContentAlignFromCell,
  storyflowContentAlignToCell,
} from '../../../../../shared/storyflowLayout'

describe('storyflow content align cells', () => {
  it('maps corner cells to both axes (center/top-left from center)', () => {
    const topLeft = storyflowContentAlignFromCell('top-left')
    assert.equal(topLeft.alignH, 'left')
    assert.equal(topLeft.alignV, 'top')
    assert.equal(storyflowContentAlignToCell('center', 'center'), 'center')
    const fromCenter = storyflowContentAlignFromCell('top-left')
    assert.equal(storyflowContentAlignToCell(fromCenter.alignH, fromCenter.alignV), 'top-left')
  })
})