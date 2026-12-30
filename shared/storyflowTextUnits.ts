import { exportElementPaint, type ExportElementPaint } from './storyflowExportPaint'
import { animationPresetById } from './storyflowAnimationPresets'
import { elementVisualStateAt, type ElementVisualState } from './storyflowAnimationTimeline'
import type { StoryflowTextElement } from './storyflowProject'
import {
  defaultStoryflowTextAnimation,
  storyflowTextEffectiveSplitBy,
  storyflowTextIsRtl,
  storyflowTextUsesSplitAnimation,
  type StoryflowTextAnimationConfig,
} from './storyflowTextStyle'

export interface StoryflowTextMeasure {
  measureWidth(text: string): number
}

export interface StoryflowTextUnitLayout {
  index: number
  text: string
  x: number
  y: number
  rank: number
}

export interface StoryflowTextUnitPaint extends ExportElementPaint {
  text: string
  x: number
  y: number
  hidden: boolean
}

export interface StoryflowTextUnitStatesResult {
  units: StoryflowTextUnitPaint[]
  usePerUnitMotion: boolean
  direction: 'ltr' | 'rtl'
  elementOpacity: number
}

function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    const parts: string[] = []
    for (const segment of segmenter.segment(text)) {
      parts.push(segment.segment)
    }
    return parts
  }
  return Array.from(text)
}

function splitWordsAndSpaces(line: string): string[] {
  if (!line) return []
  const tokens: string[] = []
  let current = ''
  for (const ch of splitGraphemes(line)) {
    if (ch === ' ' || ch === '\t') {
      if (current) {
        tokens.push(current)
        current = ''
      }
      tokens.push(ch)
    } else {
      current += ch
    }
  }
  if (current) tokens.push(current)
  return tokens
}

export function splitStoryflowTextUnits(
  content: string,
  splitBy: 'none' | 'word' | 'letter',
): string[] {
  if (splitBy === 'none') return [content]
  const effective = storyflowTextEffectiveSplitBy(content, splitBy)
  const lines = content.split(/\r?\n/)
  const units: string[] = []
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    if (lineIndex > 0) units.push('\n')
    const line = lines[lineIndex]!
    if (effective === 'word') {
      units.push(...splitWordsAndSpaces(line))
    } else {
      units.push(...splitGraphemes(line))
    }
  }
  return units
}

function wrapLineUnits(
  lineUnits: string[],
  maxWidth: number,
  measure: StoryflowTextMeasure,
): string[][] {
  if (maxWidth <= 0) return [lineUnits]
  const rows: string[][] = []
  let row: string[] = []
  let rowWidth = 0
  for (const unit of lineUnits) {
    const w = measure.measureWidth(unit)
    if (row.length > 0 && rowWidth + w > maxWidth) {
      rows.push(row)
      row = []
      rowWidth = 0
    }
    row.push(unit)
    rowWidth += w
  }
  if (row.length) rows.push(row)
  return rows.length ? rows : [[]]
}

/** Deterministic mulberry32 from string seed. */
export function storyflowSeededRandom(seed: string): () => number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function staggerRanks(
  count: number,
  order: StoryflowTextAnimationConfig['order'],
  seed: string,
  rtl: boolean,
): number[] {
  if (count <= 0) return []
  const ranks = new Array<number>(count).fill(0)
  if (order === 'forward') {
    for (let i = 0; i < count; i++) ranks[i] = rtl ? count - 1 - i : i
    return ranks
  }
  if (order === 'reverse') {
    for (let i = 0; i < count; i++) ranks[i] = rtl ? i : count - 1 - i
    return ranks
  }
  if (order === 'center') {
    const sequence: number[] = []
    let left = Math.floor((count - 1) / 2)
    let right = left + (count % 2 === 0 ? 1 : 0)
    const used = new Set<number>()
    while (sequence.length < count) {
      if (left >= 0 && !used.has(left)) {
        sequence.push(left)
        used.add(left)
        left--
      }
      if (sequence.length >= count) break
      if (right < count && !used.has(right)) {
        sequence.push(right)
        used.add(right)
        right++
      }
    }
    for (let rank = 0; rank < sequence.length; rank++) {
      ranks[sequence[rank]!] = rank
    }
    if (rtl) {
      for (let i = 0; i < count; i++) ranks[i] = count - 1 - ranks[i]!
    }
    return ranks
  }
  const rand = storyflowSeededRandom(seed)
  const indices = Array.from({ length: count }, (_, i) => i)
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = indices[i]!
    indices[i] = indices[j]!
    indices[j] = tmp
  }
  for (let rank = 0; rank < indices.length; rank++) {
    ranks[indices[rank]!] = rank
  }
  return ranks
}

function lineUnitsForSplit(line: string, splitBy: 'word' | 'letter'): string[] {
  if (splitBy === 'word') return splitWordsAndSpaces(line)
  return splitGraphemes(line)
}

function layoutTextUnits(
  element: StoryflowTextElement,
  width: number,
  height: number,
  layoutScale: number,
  measure: StoryflowTextMeasure,
): StoryflowTextUnitLayout[] {
  const fontSize = Math.max(1, element.fontSize * layoutScale)
  const padding = 4 * layoutScale
  const maxWidth = Math.max(0, width - padding * 2)
  const lineHeight = fontSize * 1.2
  const align = element.textAlign
  const splitBy = storyflowTextEffectiveSplitBy(
    element.content,
    element.textAnimation?.splitBy ?? 'none',
  ) as 'word' | 'letter'
  const lineStrings = element.content.split(/\r?\n/)
  const layouts: StoryflowTextUnitLayout[] = []

  const wrappedLineCount = lineStrings.reduce((sum, line) => {
    const units = lineUnitsForSplit(line, splitBy)
    return sum + wrapLineUnits(units, maxWidth, measure).length
  }, 0)

  let lineBlock = 0
  let globalIndex = 0
  for (const line of lineStrings) {
    const lineUnits = lineUnitsForSplit(line, splitBy)
    const wrappedRows = wrapLineUnits(lineUnits, maxWidth, measure)
    for (const row of wrappedRows) {
      const rowWidth = row.reduce((sum, u) => sum + measure.measureWidth(u), 0)
      let cursorX =
        align === 'center'
          ? padding + Math.max(0, (maxWidth - rowWidth) / 2)
          : align === 'right'
            ? padding + Math.max(0, maxWidth - rowWidth)
            : padding
      const blockHeight = wrappedLineCount * lineHeight
      const textY = height / 2 - blockHeight / 2 + lineBlock * lineHeight + lineHeight / 2
      for (const unitText of row) {
        layouts.push({
          index: globalIndex,
          text: unitText,
          x: cursorX,
          y: textY,
          rank: 0,
        })
        cursorX += measure.measureWidth(unitText)
        globalIndex++
      }
      lineBlock++
    }
  }
  return layouts
}

function paintForUnitSlot(
  element: StoryflowTextElement,
  sceneTimeSec: number,
  unitRank: number,
  unitCount: number,
  slot: 'entrance' | 'exit' | 'hold' | 'hidden' | 'pre',
  baseOpacity: number,
): ExportElementPaint {
  const { entrance, exit } = element.animation
  const anim = element.textAnimation ?? defaultStoryflowTextAnimation()
  const staggerSec = anim.staggerMs / 1000
  const appliesEntrance = anim.appliesTo === 'entrance' || anim.appliesTo === 'both'
  const appliesExit = anim.appliesTo === 'exit' || anim.appliesTo === 'both'

  if (slot === 'hidden' || slot === 'pre') {
    const preset = entrance.enabled && entrance.presetId ? animationPresetById(entrance.presetId) : null
  if (slot === 'pre' && !(preset?.entryHidesBeforeStart ?? true)) {
      return { opacity: baseOpacity, translateX: 0, translateY: 0, scale: 1 }
    }
    return { opacity: 0, translateX: 0, translateY: 0, scale: 1 }
  }
  if (slot === 'hold') {
    return { opacity: baseOpacity, translateX: 0, translateY: 0, scale: 1 }
  }

  const entranceBegin = entrance.enabled ? entrance.startSec + entrance.delaySec : element.startTime
  const exitBegin = exit.enabled ? exit.startSec : element.endTime + 1
  const exitEnd = exit.enabled ? exitBegin + exit.durationSec : element.endTime + 1

  let presetId: string | null
  let durationSec: number
  let easing: string
  let localSec: number
  let lifecycle: ElementVisualState['lifecycle']
  let activeSlot: ElementVisualState['activeSlot']

  if (slot === 'entrance' && entrance.enabled && appliesEntrance) {
    const unitStart = entranceBegin + unitRank * staggerSec
    presetId = entrance.presetId
    durationSec = entrance.durationSec
    easing = entrance.easing
    localSec = sceneTimeSec - unitStart
    lifecycle = 'entrance'
    activeSlot = 'entrance'
    void unitStart
  } else if (slot === 'exit' && exit.enabled && appliesExit) {
    const maxRank = Math.max(0, unitCount - 1)
    const unitExitEnd = exitEnd
    const unitExitStart = unitExitEnd - exit.durationSec - (maxRank - unitRank) * staggerSec
    presetId = exit.presetId
    durationSec = exit.durationSec
    easing = exit.easing
    localSec = sceneTimeSec - unitExitStart
    lifecycle = 'exit'
    activeSlot = 'exit'
  } else {
    return { opacity: baseOpacity, translateX: 0, translateY: 0, scale: 1 }
  }

  const state: ElementVisualState = {
    lifecycle,
    activeSlot,
    presetId,
    durationSec,
    easing,
    localSec,
    opacityMultiplier: baseOpacity,
    hidden: false,
    entranceComplete: slot === 'exit',
  }

  return exportElementPaint(state, element.opacity)
}

function resolveUnitSlot(
  element: StoryflowTextElement,
  sceneTimeSec: number,
  unitRank: number,
  unitCount: number,
): 'entrance' | 'exit' | 'hold' | 'hidden' | 'pre' {
  const visual = elementVisualStateAt(sceneTimeSec, Infinity, element)
  if (sceneTimeSec < element.startTime || sceneTimeSec > element.endTime) return 'hidden'
  if (visual.lifecycle === 'afterExit') return 'hidden'

  const { entrance, exit } = element.animation
  const anim = element.textAnimation ?? defaultStoryflowTextAnimation()
  const staggerSec = anim.staggerMs / 1000
  const appliesEntrance = anim.appliesTo === 'entrance' || anim.appliesTo === 'both'
  const appliesExit = anim.appliesTo === 'exit' || anim.appliesTo === 'both'

  const entranceBegin = entrance.enabled ? entrance.startSec + entrance.delaySec : element.startTime
  const exitBegin = exit.enabled ? exit.startSec : element.endTime + 1
  const exitEnd = exit.enabled ? exitBegin + exit.durationSec : element.endTime + 1

  const maxRank = Math.max(0, unitCount - 1)
  const unitEntranceStart = entranceBegin + unitRank * staggerSec
  const unitEntranceEnd = unitEntranceStart + (entrance.enabled ? entrance.durationSec : 0)
  const unitExitEnd = exitEnd
  const unitExitStart =
    exitEnd - (exit.enabled ? exit.durationSec : 0) - (maxRank - unitRank) * staggerSec

  if (exit.enabled && appliesExit && sceneTimeSec >= unitExitStart && sceneTimeSec < unitExitEnd) {
    return 'exit'
  }
  if (entrance.enabled && appliesEntrance) {
    if (sceneTimeSec < unitEntranceStart) return 'pre'
    if (sceneTimeSec < unitEntranceEnd) return 'entrance'
  } else if (visual.lifecycle === 'preEntrance') {
    return 'pre'
  }
  return 'hold'
}

export function computeStoryflowTextUnitStates(
  element: StoryflowTextElement,
  sceneTimeSec: number,
  sceneDurationSec: number,
  layout: {
    width: number
    height: number
    layoutScale: number
    measure: StoryflowTextMeasure
  },
): StoryflowTextUnitStatesResult {
  const visual = elementVisualStateAt(sceneTimeSec, sceneDurationSec, element)
  const baseOpacity = Math.max(0, Math.min(1, visual.opacityMultiplier))
  const direction = storyflowTextIsRtl(element.content) ? 'rtl' : 'ltr'
  const anim = element.textAnimation ?? defaultStoryflowTextAnimation()
  const usePerUnitMotion = storyflowTextUsesSplitAnimation(anim)

  if (!usePerUnitMotion) {
    return { units: [], usePerUnitMotion: false, direction, elementOpacity: baseOpacity }
  }

  const layouts = layoutTextUnits(element, layout.width, layout.height, layout.layoutScale, layout.measure)
  const rtl = direction === 'rtl'
  const ranks = staggerRanks(layouts.length, anim.order, element.id, rtl)
  for (let i = 0; i < layouts.length; i++) {
    layouts[i]!.rank = ranks[i] ?? i
  }

  const units: StoryflowTextUnitPaint[] = []
  for (const layoutUnit of layouts) {
    if (visual.hidden || visual.lifecycle === 'afterExit') {
      units.push({
        text: layoutUnit.text,
        x: layoutUnit.x,
        y: layoutUnit.y,
        opacity: 0,
        translateX: 0,
        translateY: 0,
        scale: 1,
        hidden: true,
      })
      continue
    }
    const slot = resolveUnitSlot(element, sceneTimeSec, layoutUnit.rank, layouts.length)
    const paint = paintForUnitSlot(
      element,
      sceneTimeSec,
      layoutUnit.rank,
      layouts.length,
      slot,
      baseOpacity,
    )
    units.push({
      text: layoutUnit.text,
      x: layoutUnit.x,
      y: layoutUnit.y,
      ...paint,
      hidden: paint.opacity <= 0.0001,
    })
  }

  return {
    units,
    usePerUnitMotion: true,
    direction,
    elementOpacity: baseOpacity,
  }
}