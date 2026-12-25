import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createStoryflowDocument, type StoryflowScene } from './storyflowProject'
import { sceneTransitionAt } from './storyflowTransition'
import { storyflowSceneSegments } from './storyflowTimeline'

function sceneWithTransition(
  name: string,
  durationSec: number,
  transition: 'fade' | 'cut' = 'fade',
): StoryflowScene {
  const doc = createStoryflowDocument()
  const scene = doc.scenes[0]!
  return {
    ...scene,
    id: `${name}-id`,
    name,
    durationSec,
    ...(transition === 'fade' ? { transition: 'fade', transitionDurationSec: 0.5 } : {}),
  }
}

describe('storyflow scene transitions', () => {
  it('crossfades near the end of an outgoing scene', () => {
    const scenes = [sceneWithTransition('A', 5), sceneWithTransition('B', 5, 'cut')]
    const segments = storyflowSceneSegments(scenes)
    const at = sceneTransitionAt(4.75, segments, scenes)
    assert.ok(at)
    assert.equal(at!.blendMix > 0, true)
    assert.equal(at!.blendSceneId, scenes[1]!.id)
    assert.equal(at!.overlayColor, '#000000')
  })

  it('includes the end boundary in the outgoing transition window', () => {
    const scenes = [sceneWithTransition('A', 5), sceneWithTransition('B', 5, 'cut')]
    const segments = storyflowSceneSegments(scenes)
    const atEnd = sceneTransitionAt(5, segments, scenes)
    assert.ok(atEnd)
    assert.equal(atEnd!.primarySceneId, scenes[0]!.id)
    assert.equal(atEnd!.blendMix, 1)
  })

  it('plays the incoming scene at 1x during crossfade', () => {
    const scenes = [sceneWithTransition('A', 5), sceneWithTransition('B', 20, 'cut')]
    const segments = storyflowSceneSegments(scenes)
    const midFade = sceneTransitionAt(4.75, segments, scenes)
    assert.ok(midFade)
    assert.equal(midFade!.blendMix, 0.5)
    assert.equal(midFade!.blendLocalTimeSec, 0.25)
  })
})