import type { StoryflowCatalogVisualListItem } from '@shared/storyflowCatalog'
import type {
  StoryflowCharacterElement,
  StoryflowCharacterPose,
  StoryflowObjectElement,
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

export function resolveObjectCatalogItem(
  items: StoryflowCatalogVisualListItem[],
  catalogId?: string,
): StoryflowCatalogVisualListItem | null {
  if (!catalogId?.trim()) return null
  return items.find((row) => row.id === catalogId.trim()) ?? null
}

export function catalogVisualCacheKey(
  kind: 'character' | 'object',
  element: StoryflowCharacterElement | StoryflowObjectElement,
  itemId: string,
  sourceUrl: string,
): string {
  if (kind === 'character') {
    const el = element as StoryflowCharacterElement
    return `character:${itemId}:${el.pose}:${el.accentColor}:${el.flipX}:${sourceUrl}`
  }
  const el = element as StoryflowObjectElement
  return `object:${itemId}:${el.fit}:${el.flipX}:${el.flipY}:${el.outlineColor}:${sourceUrl}`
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

export async function loadCatalogVisualImage(
  kind: 'character' | 'object',
  element: StoryflowCharacterElement | StoryflowObjectElement,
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
    try {
      return await loadCharacterSvgImage(url, (element as StoryflowCharacterElement).accentColor)
    } catch {
      if (item.pngUrl) return loadImageFromUrl(item.pngUrl)
      return null
    }
  }
  if (item.svgUrl && kind === 'object') {
    return loadImageFromUrl(item.svgUrl)
  }
  return loadImageFromUrl(url)
}

export function objectOutlineActive(outlineColor: string): boolean {
  return Boolean(outlineColor && outlineColor.toLowerCase() !== '#000000')
}

export function paintStoryflowCharacterObject(
  ctx: CanvasRenderingContext2D,
  kind: 'character' | 'object',
  element: StoryflowCharacterElement | StoryflowObjectElement,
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
  const flipY = kind === 'object' && (element as StoryflowObjectElement).flipY ? -1 : 1
  ctx.translate(boxW / 2, boxH / 2)
  ctx.scale(flipX, flipY)
  ctx.translate(-boxW / 2, -boxH / 2)

  const fit = kind === 'object' ? (element as StoryflowObjectElement).fit : 'contain'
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

  if (kind === 'object' && objectOutlineActive((element as StoryflowObjectElement).outlineColor)) {
    const color = (element as StoryflowObjectElement).outlineColor
    clearShadow(ctx)
    ctx.lineWidth = Math.max(2, layoutScale * 3)
    ctx.strokeStyle = color
    const pad = ctx.lineWidth / 2
    ctx.strokeRect(drawX + pad, drawY + pad, Math.max(0, drawW - pad * 2), Math.max(0, drawH - pad * 2))
  }

  ctx.restore()
}

export async function preloadCatalogVisualsForDocument(
  elements: Array<StoryflowCharacterElement | StoryflowObjectElement>,
  resolveItem: (
    el: StoryflowCharacterElement | StoryflowObjectElement,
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
      const kind = el.kind as 'character' | 'object'
      const sourceUrl = item.svgUrl ?? item.pngUrl ?? item.id
      const key = catalogVisualCacheKey(kind, el, item.id, sourceUrl)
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