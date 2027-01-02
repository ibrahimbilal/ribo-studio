import type {
  StoryflowCatalogKind,
  StoryflowCatalogListResponse,
  StoryflowCatalogSoundFxListItem,
} from '@shared/storyflowCatalog'
import { DEFAULT_STORYFLOW_SFX_VOLUME } from '@shared/storyflowSoundFx'

export type StoryflowSoundFxCatalogItem = StoryflowCatalogSoundFxListItem & {
  /** Present when the kit defines a default; falls back to kit-level `defaultVolume`. */
  defaultVolume?: number
}

export type StoryflowSoundFxCatalogPayload = Extract<StoryflowCatalogListResponse, { kind: 'soundFx' }>

export async function fetchStoryflowCatalog(kind: StoryflowCatalogKind): Promise<StoryflowCatalogListResponse> {
  const response = await fetch(`/api/storyflow/catalog/${kind}`)
  if (!response.ok) {
    if (kind === 'soundFx') {
      return { kind: 'soundFx', pack: null, categories: [], items: [] }
    }
    return { kind, pack: null, categories: [], items: [] }
  }
  return (await response.json()) as StoryflowCatalogListResponse
}

export async function fetchStoryflowSoundFxCatalog(): Promise<StoryflowSoundFxCatalogPayload> {
  const payload = await fetchStoryflowCatalog('soundFx')
  if (payload.kind !== 'soundFx') {
    return { kind: 'soundFx', pack: null, categories: [], items: [] }
  }
  return payload
}

export function storyflowSoundFxPlaybackUrl(item: Pick<StoryflowCatalogSoundFxListItem, 'fileUrl' | 'audioUrl'>): string {
  const url = item.audioUrl?.trim() || item.fileUrl?.trim()
  return url
}

export function storyflowCatalogSfxInsertVolume(
  item: StoryflowSoundFxCatalogItem,
  kitDefaultVolume?: number,
): number {
  const itemVolume = item.defaultVolume
  if (typeof itemVolume === 'number' && Number.isFinite(itemVolume)) return itemVolume
  if (typeof kitDefaultVolume === 'number' && Number.isFinite(kitDefaultVolume)) return kitDefaultVolume
  return DEFAULT_STORYFLOW_SFX_VOLUME
}