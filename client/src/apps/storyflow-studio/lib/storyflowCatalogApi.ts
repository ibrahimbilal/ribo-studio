import type { StoryflowCatalogKind, StoryflowCatalogListResponse } from '@shared/storyflowCatalog'

export type StoryflowSoundFxCatalogItem = {
  id: string
  name: string
  description?: string
  category: string
  tags?: string[]
  durationSec?: number
  mimeType?: string
}

export async function fetchStoryflowCatalog(kind: StoryflowCatalogKind): Promise<StoryflowCatalogListResponse> {
  const response = await fetch(`/api/storyflow/catalog/${kind}`)
  if (!response.ok) {
    return { kind, pack: null, categories: [], items: [] }
  }
  return (await response.json()) as StoryflowCatalogListResponse
}

export function storyflowSoundFxCatalogFileUrl(itemId: string): string {
  return `/api/storyflow/catalog/soundFx/${encodeURIComponent(itemId)}/file`
}