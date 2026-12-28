/** Deterministic 0..1 hash for StoryFlow effect layouts (no per-frame Math.random). */
export function storyflowEffectHash01(seed: string, index: number): number {
  let h = 2166136261
  const text = `${seed}:${index}`
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967296
}

export function clampEffectUnit(value: number): number {
  return Math.min(1, Math.max(0, value))
}

export function effectSeedFromElement(elementId: string, patternSeed: number): string {
  return `${elementId}:${Math.floor(patternSeed)}`
}

export function effectLocalTimeSec(sceneLocalTimeSec: number, elementStartTime: number, speed: number): number {
  return Math.max(0, sceneLocalTimeSec - elementStartTime) * Math.max(0.1, speed)
}