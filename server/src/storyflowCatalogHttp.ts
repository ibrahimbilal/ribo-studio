import { isStoryflowCatalogKind, type StoryflowCatalogKind, type StoryflowCatalogListResponse } from '../../shared/storyflowCatalog'

/** Legacy HTTP route segment; not a `StoryflowCatalogKind`. */
export const LEGACY_STORYFLOW_OBJECTS_CATALOG_ROUTE = 'objects' as const

export function resolveStoryflowCatalogHttpKind(kind: string): StoryflowCatalogKind | null {
  if (kind === LEGACY_STORYFLOW_OBJECTS_CATALOG_ROUTE) return 'animals'
  return isStoryflowCatalogKind(kind) ? kind : null
}

export function isStoryflowCatalogHttpKind(kind: string): boolean {
  return resolveStoryflowCatalogHttpKind(kind) !== null
}

/** Adjust list JSON for legacy `/catalog/objects` clients and stored project expectations. */
export function storyflowCatalogListResponseForHttpRoute(
  routeKind: string,
  payload: StoryflowCatalogListResponse,
): StoryflowCatalogListResponse {
  if (
    routeKind === LEGACY_STORYFLOW_OBJECTS_CATALOG_ROUTE &&
    payload.kind !== 'soundFx' &&
    payload.kind === 'animals'
  ) {
    return { ...payload, kind: 'objects' } as unknown as StoryflowCatalogListResponse
  }
  return payload
}