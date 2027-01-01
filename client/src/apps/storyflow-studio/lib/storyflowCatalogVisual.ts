import { storyflowAnimalAccentColorForCatalogItem } from '@shared/storyflowCatalogAccent'
import type { StoryflowCatalogVisualListItem } from '@shared/storyflowCatalog'
import type {
  StoryflowAnimalElement,
  StoryflowCharacterElement,
  StoryflowCharacterPose,
} from '@shared/storyflowElements'
import type { StoryflowElementShadow } from '@shared/storyflowVisualCommon'
import { drawImageCover, storyflowContentAlignOffset } from '@shared/storyflowLayout'

const recolorCache = new Map<string, string>()
const imageCache = new Map<string, Promise<HTMLImageElement>>()

export function darkenAccentHex(hex: string, factor = 0.72): string {
  const normalized = hex.trim().toLowerCase()
  if (!/^#[0-9a-f]{6}$/.test(normalized)) return '#2563eb'
  const r = Math.round(parseInt(normalized.slice(1, 3), 16) * factor)
  const g = Math.round(parseInt(normalized.slice(3, 5), 16) * factor)
  const b = Math.round(parseInt(normalized.slice(5, 7), 16) * factor)
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
}

const ACCENT_OPENING_TAG =
  /<([a-zA-Z][\w:-]*)(\s[^>]*?\bdata-accent="(primary|primary-shade)"[^>]*?)(\/?)>/gi

function stripAccentPaintAttrs(attrs: string): string {
  let cleaned = attrs
  cleaned = cleaned.replace(/\sfill="[^"]*"/gi, '')
  cleaned = cleaned.replace(/\sstroke="[^"]*"/gi, '')
  cleaned = cleaned.replace(/\sstyle="([^"]*)"/gi, (_match, style: string) => {
    const next = style
      .replace(/(?:^|;)\s*fill\s*:\s*[^;]*/gi, '')
      .replace(/(?:^|;)\s*stroke\s*:\s*[^;]*/gi, '')
      .replace(/^\s*;+\s*|\s*;+\s*$/g, '')
      .trim()
    return next ? ` style="${next}"` : ''
  })
  return cleaned
}

export function recolorAccentSvg(svgText: string, accent: string, shade: string): string {
  return svgText.replace(
    ACCENT_OPENING_TAG,
    (_full, tagName: string, attrs: string, accentKind: string, selfClose: string) => {
      const color = accentKind === 'primary' ? accent : shade
      const cleaned = stripAccentPaintAttrs(attrs)
      const close = selfClose ? ' />' : '>'
      return `<${tagName}${cleaned} fill="${color}" stroke="${color}"${close}`
    },
  )
}

export function storyflowCharacterCatalogFileUrl(
  itemId: string,
  options: { pose?: StoryflowCharacterPose; format?: 'svg' | 'png' },
): string {
  const format = options.format ?? 'svg'
  const params = new URLSearchParams({ format })
  if (options.pose) params.set('pose', options.pose)
  return `/api/storyflow/catalog/characters/${encodeURIComponent(itemId.trim())}/file?${params.toString()}`
}

/** Resolve catalog row for a character element (pose rows may be separate item ids). */
export function resolveCharacterCatalogItem(
  items: StoryflowCatalogVisualListItem[],
  element: Pick<StoryflowCharacterElement, 'catalogId' | 'pose'>,
): StoryflowCatalogVisualListItem | null {
  if (!element.catalogId) return null
  const direct = items.find((row) => row.id === element.catalogId)
  const characterId = direct?.characterId ?? direct?.id
  if (characterId) {
    const posed = items.find(
      (row) =>
        (row.characterId === characterId || row.id === characterId) &&
        (row.pose === element.pose || (!row.pose && element.pose === 'neutral')),
    )
    if (posed) return posed
  }
  return direct ?? null
}

export function resolveAnimalCatalogItem(
  items: StoryflowCatalogVisualListItem[],
  catalogId?: string,
): StoryflowCatalogVisualListItem | null {
  if (!catalogId?.trim()) return null
  return items.find((row) => row.id === catalogId.trim()) ?? null
}

export function catalogVisualCacheKey(
  kind: 'character' | 'animal',
  element: StoryflowCharacterElement | StoryflowAnimalElement,
  itemId: string,
  sourceUrl: string,
  item?: Pick<StoryflowCatalogVisualListItem, 'accentAttribute' | 'defaultAccent'> | null,
): string {
  if (kind === 'character') {
    const el = element as StoryflowCharacterElement
    return `character:${itemId}:${el.pose}:${el.accentColor}:${el.flipX}:${sourceUrl}`
  }
  const el = element as StoryflowAnimalElement
  const accentPart =
    storyflowAnimalAccentColorForCatalogItem(el.accentColor, item ?? null) ?? 'native'
  return `animal:${itemId}:${el.fit}:${el.flipX}:${el.flipY}:${el.outlineColor}:${accentPart}:${sourceUrl}`
}

function shadowPaintColor(shadow: StoryflowElementShadow): string {
  const raw = shadow.color.trim()
  const clampedOpacity = Math.min(1, Math.max(0, shadow.opacity))
  if (raw.startsWith('#')) {
    const hex = raw.slice(1)
    if (hex.length === 8) {
      const rgb = hex.slice(0, 6)
      const a = Math.round((parseInt(hex.slice(6, 8), 16) / 255) * clampedOpacity * 255)
      return `#${rgb}${a.toString(16).padStart(2, '0')}`
    }
    if (hex.length === 6) {
      const a = Math.round(clampedOpacity * 255)
      return `#${hex}${a.toString(16).padStart(2, '0')}`
    }
  }
  return raw
}

function applyShadow(ctx: CanvasRenderingContext2D, shadow: StoryflowElementShadow, scale: number): void {
  if (!shadow.enabled) return
  ctx.shadowColor = shadowPaintColor(shadow)
  ctx.shadowBlur = shadow.blur * scale
  ctx.shadowOffsetX = shadow.offsetX * scale
  ctx.shadowOffsetY = shadow.offsetY * scale
}

function clearShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
}

async function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url)
  if (cached) return cached
  const promise = (async () => {
    const image = new Image()
    image.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error(`Could not load catalog visual (${url}).`))
      image.src = url
    })
    if (image.decode) await image.decode().catch(() => undefined)
    return image
  })()
  imageCache.set(url, promise)
  return promise
}

async function loadCharacterSvgImage(
  fetchUrl: string,
  accent: string,
): Promise<HTMLImageElement> {
  const shade = darkenAccentHex(accent)
  const cacheKey = `${fetchUrl}::${accent}`
  let blobUrl = recolorCache.get(cacheKey)
  if (!blobUrl) {
    const response = await fetch(fetchUrl)
    if (!response.ok) throw new Error('Could not load character SVG.')
    const text = await response.text()
    const recolored = recolorAccentSvg(text, accent, shade)
    const blob = new Blob([recolored], { type: 'image/svg+xml' })
    blobUrl = URL.createObjectURL(blob)
    recolorCache.set(cacheKey, blobUrl)
  }
  return loadImageFromUrl(blobUrl)
}

/** Load a catalog character by list row or direct id (unlisted legacy assets still served by the API). */
export async function loadStoryflowCharacterVisual(
  element: StoryflowCharacterElement,
  items: StoryflowCatalogVisualListItem[],
): Promise<HTMLImageElement | null> {
  if (element.assetId?.trim()) return null
  const listed = resolveCharacterCatalogItem(items, element)
  if (listed) {
    try {
      return await loadCatalogVisualImage('character', element, listed)
    } catch {
      return null
    }
  }
  const catalogId = element.catalogId?.trim()
  if (!catalogId) return null
  const pose = element.pose
  const svgUrl = storyflowCharacterCatalogFileUrl(catalogId, { pose, format: 'svg' })
  try {
    return await loadCharacterSvgImage(svgUrl, element.accentColor)
  } catch {
    /* try png */
  }
  try {
    return await loadImageFromUrl(storyflowCharacterCatalogFileUrl(catalogId, { pose, format: 'png' }))
  } catch {
    return null
  }
}

export async function loadCatalogVisualImage(
  kind: 'character' | 'animal',
  element: StoryflowCharacterElement | StoryflowAnimalElement,
  item: StoryflowCatalogVisualListItem,
): Promise<HTMLImageElement | null> {
  if (element.assetId) return null
  const preferSvg = Boolean(item.svgUrl)
  const url =
    kind === 'character'
      ? item.svgUrl
        ? storyflowCharacterCatalogFileUrl(item.id, {
            pose: (element as StoryflowCharacterElement).pose,
            format: 'svg',
          })
        : item.pngUrl ?? ''
      : item.svgUrl ?? item.pngUrl ?? ''
  if (!url) return null
  if (kind === 'character' && preferSvg) {
    const charEl = element as StoryflowCharacterElement
    const accent = storyflowAnimalAccentColorForCatalogItem(charEl.accentColor, item)
    if (accent) {
      try {
        return await loadCharacterSvgImage(url, accent)
      } catch {
        if (item.pngUrl) return loadImageFromUrl(item.pngUrl)
        return null
      }
    }
    return loadImageFromUrl(item.svgUrl)
  }
  if (item.svgUrl && kind === 'animal') {
    const animalEl = element as StoryflowAnimalElement
    const accent = storyflowAnimalAccentColorForCatalogItem(animalEl.accentColor, item)
    if (accent) {
      try {
        return await loadCharacterSvgImage(item.svgUrl, accent)
      } catch {
        if (item.pngUrl) return loadImageFromUrl(item.pngUrl)
        return null
      }
    }
    return loadImageFromUrl(item.svgUrl)
  }
  return loadImageFromUrl(url)
}

export function animalOutlineActive(outlineColor: string): boolean {
  return Boolean(outlineColor && outlineColor.toLowerCase() !== '#000000')
}

export function paintStoryflowCharacterAnimal(
  ctx: CanvasRenderingContext2D,
  kind: 'character' | 'animal',
  element: StoryflowCharacterElement | StoryflowAnimalElement,
  image: CanvasImageSource,
  boxW: number,
  boxH: number,
  layoutScale: number,
): void {
  const source = image as HTMLImageElement
  const sw = source.naturalWidth || source.width
  const sh = source.naturalHeight || source.height
  if (!sw || !sh) return

  ctx.save()

  const flipX = element.flipX ? -1 : 1
  const flipY = kind === 'animal' && (element as StoryflowAnimalElement).flipY ? -1 : 1
  ctx.translate(boxW / 2, boxH / 2)
  ctx.scale(flipX, flipY)
  ctx.translate(-boxW / 2, -boxH / 2)

  const fit = kind === 'animal' ? (element as StoryflowAnimalElement).fit : 'contain'
  let drawX = 0
  let drawY = 0
  let drawW = boxW
  let drawH = boxH

  const drawVisual = (): void => {
    if (fit === 'contain') {
      const scale = Math.min(boxW / sw, boxH / sh)
      drawW = sw * scale
      drawH = sh * scale
      drawX = storyflowContentAlignOffset(boxW, drawW, element.alignH)
      drawY = storyflowContentAlignOffset(boxH, drawH, element.alignV)
      ctx.drawImage(image, drawX, drawY, drawW, drawH)
      return
    }
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, boxW, boxH)
    ctx.clip()
    drawImageCover(ctx, image, 0, 0, boxW, boxH)
    ctx.restore()
    drawX = 0
    drawY = 0
    drawW = boxW
    drawH = boxH
  }

  const shadow = element.shadow
  if (shadow.enabled) {
    applyShadow(ctx, shadow, layoutScale)
    drawVisual()
    clearShadow(ctx)
  }
  drawVisual()

  if (kind === 'animal' && animalOutlineActive((element as StoryflowAnimalElement).outlineColor)) {
    const color = (element as StoryflowAnimalElement).outlineColor
    clearShadow(ctx)
    ctx.lineWidth = Math.max(2, layoutScale * 3)
    ctx.strokeStyle = color
    const pad = ctx.lineWidth / 2
    ctx.strokeRect(drawX + pad, drawY + pad, Math.max(0, drawW - pad * 2), Math.max(0, drawH - pad * 2))
  }

  ctx.restore()
}

export async function preloadCatalogVisualsForDocument(
  elements: Array<StoryflowCharacterElement | StoryflowAnimalElement>,
  resolveItem: (
    el: StoryflowCharacterElement | StoryflowAnimalElement,
  ) => StoryflowCatalogVisualListItem | null,
  assetImageById: Map<string, HTMLImageElement>,
): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>()
  await Promise.all(
    elements.map(async (el) => {
      if (el.assetId) {
        const image = assetImageById.get(el.assetId)
        if (image) map.set(el.id, image)
        return
      }
      const item = resolveItem(el)
      if (!item) return
      const kind = el.kind as 'character' | 'animal'
      const sourceUrl = item.svgUrl ?? item.pngUrl ?? item.id
      const key = catalogVisualCacheKey(kind, el, item.id, sourceUrl, item)
      try {
        const image = await loadCatalogVisualImage(kind, el, item)
        if (image) map.set(key, image)
      } catch {
        // skip missing catalog files
      }
    }),
  )
  return map
}

const MISSING_CHARACTER_FILL = 'rgba(24, 24, 27, 0.92)'
const MISSING_CHARACTER_STROKE = 'rgba(161, 161, 170, 0.9)'
const MISSING_CHARACTER_TEXT = 'rgba(212, 212, 216, 0.95)'

/** Preview placeholder when a saved catalog character is no longer installed. */
export function paintMissingStoryflowCharacter(
  ctx: CanvasRenderingContext2D,
  element: Pick<StoryflowCharacterElement, 'flipX'>,
  boxW: number,
  boxH: number,
  layoutScale: number,
  label: string,
): void {
  ctx.save()
  if (element.flipX) {
    ctx.translate(boxW, 0)
    ctx.scale(-1, 1)
  }
  const pad = Math.max(6, layoutScale * 8)
  const radius = Math.max(4, layoutScale * 6)
  ctx.fillStyle = MISSING_CHARACTER_FILL
  ctx.strokeStyle = MISSING_CHARACTER_STROKE
  ctx.lineWidth = Math.max(1, layoutScale * 1.5)
  roundRect(ctx, pad, pad, Math.max(0, boxW - pad * 2), Math.max(0, boxH - pad * 2), radius)
  ctx.fill()
  ctx.stroke()

  const fontSize = Math.max(10, Math.min(14, boxW * 0.09) * layoutScale)
  ctx.fillStyle = MISSING_CHARACTER_TEXT
  ctx.font = `600 ${fontSize}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const lines = wrapPlaceholderLines(label, boxW - pad * 4, fontSize)
  const lineHeight = fontSize * 1.25
  const blockHeight = lines.length * lineHeight
  let y = boxH / 2 - blockHeight / 2 + lineHeight / 2
  for (const line of lines) {
    ctx.fillText(line, boxW / 2, y, boxW - pad * 4)
    y += lineHeight
  }
  ctx.restore()
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function wrapPlaceholderLines(label: string, maxWidth: number, fontSize: number): string[] {
  const words = label.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ['?']
  const lines: string[] = []
  let current = words[0]!
  for (const word of words.slice(1)) {
    const candidate = `${current} ${word}`
    if (candidate.length * fontSize * 0.52 > maxWidth && current.length > 0) {
      lines.push(current)
      current = word
    } else {
      current = candidate
    }
  }
  lines.push(current)
  return lines.slice(0, 3)
}
