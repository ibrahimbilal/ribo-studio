import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  effectLocalTimeSec,
  effectSeedFromElement,
  storyflowEffectHash01,
} from './storyflowEffectMath'
import {
  atmosphericEffectPreset,
  isStoryflowAtmosphericEffectKind,
  isStoryflowLegacyEffectKind,
} from './storyflowEffectPresets'
import {
  buildStoryflowCloudSpriteSvg,
  storyflowCloudShadowColors,
  storyflowCloudSpriteCacheKey,
  storyflowCloudSpriteNoiseSeed,
  storyflowCloudSpriteSpecsForEffect,
  STORYFLOW_CLOUD_VARIANT_COUNT,
} from './storyflowCloudSvg'
import { createStoryflowEffectElement, parseExtendedStoryflowElement } from './storyflowElements'
import { defaultElementAnimation } from './storyflowAnimation'

describe('storyflow atmospheric effects schema', () => {
  it('classifies atmospheric vs legacy kinds', () => {
    assert.equal(isStoryflowAtmosphericEffectKind('rain'), true)
    assert.equal(isStoryflowAtmosphericEffectKind('glow'), false)
    assert.equal(isStoryflowLegacyEffectKind('spotlight'), true)
    assert.equal(isStoryflowLegacyEffectKind('confetti'), false)
  })

  it('provides per-kind atmospheric defaults', () => {
    const rain = atmosphericEffectPreset('rain')
    assert.equal(rain.color, '#b8c9e8')
    assert.ok((rain.windAngleDeg ?? 0) > 0)
    const thunder = atmosphericEffectPreset('thunder')
    assert.ok((thunder.flashIntensity ?? 0) > 0.5)
    assert.ok((thunder.strikeFrequency ?? 0) > 0)
  })

  it('parses legacy effectType and new extended fields', () => {
    const base = {
      id: 'fx-1',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      rotation: 0,
      opacity: 1,
      zIndex: 0,
      startTime: 0,
      endTime: 5,
      animation: defaultElementAnimation(),
    }
    const legacy = parseExtendedStoryflowElement(
      'effect',
      { effectType: 'glow', intensity: 0.5, speed: 1.5 },
      base,
    )
    assert.ok(legacy && legacy.kind === 'effect')
    assert.equal(legacy.effectKind, 'glow')
    assert.equal(legacy.softness, 0.55)

    const rain = parseExtendedStoryflowElement(
      'effect',
      {
        effectKind: 'rain',
        windAngleDeg: 20,
        scale: 1.2,
        softness: 0.4,
        blendMode: 'multiply',
        patternSeed: 42,
        variation: 0.5,
      },
      base,
    )
    assert.ok(rain && rain.kind === 'effect')
    assert.equal(rain.effectKind, 'rain')
    assert.equal(rain.windAngleDeg, 20)
    assert.equal(rain.blendMode, 'multiply')
    assert.equal(rain.patternSeed, 42)
  })

  it('creates effect elements with extended defaults', () => {
    const el = createStoryflowEffectElement({
      id: 'e1',
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      rotation: 0,
      opacity: 0.8,
      zIndex: -1,
      startTime: 0,
      endTime: 8,
      animation: defaultElementAnimation(),
    })
    assert.equal(el.effectKind, 'rain')
    assert.equal(el.patternSeed, 1)
    assert.ok(el.variation >= 0 && el.variation <= 1)
  })
})

describe('storyflow effect determinism helpers', () => {
  it('hashes deterministically from seed and index', () => {
    const a = storyflowEffectHash01('el-1:7', 3)
    const b = storyflowEffectHash01('el-1:7', 3)
    const c = storyflowEffectHash01('el-1:8', 3)
    assert.equal(a, b)
    assert.notEqual(a, c)
    assert.ok(a >= 0 && a < 1)
  })

  it('builds stable pattern seeds and local time', () => {
    assert.equal(effectSeedFromElement('abc', 12), 'abc:12')
    assert.equal(effectLocalTimeSec(3, 1, 2), 4)
    assert.equal(effectLocalTimeSec(0.5, 1, 1), 0)
  })

  it('builds photorealistic cloud SVG with turbulence displacement layers', () => {
    const seeds = new Set<number>()
    for (let variantIndex = 0; variantIndex < STORYFLOW_CLOUD_VARIANT_COUNT; variantIndex += 1) {
      const spec = {
        patternSeed: 42,
        variantIndex,
        color: '#e2e8f0',
        softness: 0.75,
        turbulence: 0.4,
      }
      seeds.add(storyflowCloudSpriteNoiseSeed(spec))
      const svg = buildStoryflowCloudSpriteSvg(spec)
      assert.match(svg, /feTurbulence[^>]+type="fractalNoise"/)
      assert.match(svg, /baseFrequency="0\.0(18|19|20|21|22)"/)
      assert.match(svg, /feGaussianBlur/)
      assert.match(svg, /feDisplacementMap/)
      assert.match(svg, /cloudL1/)
      assert.match(svg, /cloudL2/)
      assert.match(svg, /cloudL3/)
      assert.match(svg, /filter="url\(#cloudL3\)"[^>]+opacity="0\.36"/)
      assert.match(svg, /filter="url\(#cloudL1\)"[^>]+opacity="1"/)
      assert.match(svg, /<ellipse /)
      assert.match(svg, /viewBox="0 0 520 340"/)
    }
    assert.equal(seeds.size, STORYFLOW_CLOUD_VARIANT_COUNT)
  })

  it('keeps white sunlit clouds bright with only soft underside greys', () => {
    const { sunlit, mid, underside } = storyflowCloudShadowColors('#ffffff')
    assert.equal(sunlit, '#ffffff')
    assert.equal(mid, '#e8edf3')
    assert.equal(underside, '#c8d2de')
  })

  it('uses matching sprite cache keys for preload specs and per-variant render specs', () => {
    const patternSeed = 9
    const color = '#f8fafc'
    const softness = 0.62
    const turbulence = 0.55
    const preloadSpecs = storyflowCloudSpriteSpecsForEffect(patternSeed, color, softness, turbulence)
    const preloadKeys = new Set(preloadSpecs.map((spec) => storyflowCloudSpriteCacheKey(spec)))
    for (let variantIndex = 0; variantIndex < STORYFLOW_CLOUD_VARIANT_COUNT; variantIndex += 1) {
      const renderSpec = {
        patternSeed,
        variantIndex,
        color,
        softness,
        turbulence,
      }
      assert.ok(preloadKeys.has(storyflowCloudSpriteCacheKey(renderSpec)))
    }
    assert.equal(preloadKeys.size, STORYFLOW_CLOUD_VARIANT_COUNT)
  })

  it('spreads hash values across deciles for consecutive indices', () => {
    const buckets = new Array<number>(10).fill(0)
    let sum = 0
    for (let i = 0; i < 200; i += 1) {
      const value = storyflowEffectHash01('distribution-check', i)
      sum += value
      const bucket = Math.min(9, Math.floor(value * 10))
      buckets[bucket] += 1
    }
    const mean = sum / 200
    assert.ok(Math.abs(mean - 0.5) < 0.08, `mean ${mean} not near 0.5`)
    for (let d = 0; d < 10; d += 1) {
      assert.ok(buckets[d]! >= 8, `decile ${d} only has ${buckets[d]} samples`)
    }
  })
})