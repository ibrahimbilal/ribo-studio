import { parseStoryflowDocument, type StoryflowDocument } from '@shared/storyflowProject'
import * as idb from '../../../lib/idb'

export const STORYFLOW_CATALOG_KEY = 'catalog'

export interface StoryflowProjectMeta {
  updatedAt: number
}

export interface StoryflowLibrary {
  activeId: string | null
  projects: StoryflowDocument[]
  meta: Map<string, StoryflowProjectMeta>
}

export function storyflowProjectKey(id: string): string {
  return `project:${id}`
}

export function storyflowMetaKey(id: string): string {
  return `meta:${id}`
}

const defaultMeta = (): StoryflowProjectMeta => ({
  updatedAt: Date.now(),
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object'
}

function parseMeta(value: unknown): StoryflowProjectMeta {
  if (!isRecord(value)) return defaultMeta()
  const updatedAt = typeof value.updatedAt === 'number' && Number.isFinite(value.updatedAt) ? value.updatedAt : Date.now()
  return { updatedAt }
}

export async function loadStoryflowLibrary(): Promise<StoryflowLibrary> {
  const entries = await idb.readStoryflowEntries()
  const projects: StoryflowDocument[] = []
  const meta = new Map<string, StoryflowProjectMeta>()
  let activeId: string | null = null

  for (const entry of entries) {
    if (entry.key === STORYFLOW_CATALOG_KEY && isRecord(entry.value) && typeof entry.value.activeId === 'string') {
      activeId = entry.value.activeId
      continue
    }
    if (entry.key.startsWith('project:')) {
      const id = entry.key.slice('project:'.length)
      const parsed = parseStoryflowDocument(entry.value)
      if (id && parsed) projects.push({ ...parsed, id: parsed.id || id })
      continue
    }
    if (entry.key.startsWith('meta:')) {
      const id = entry.key.slice('meta:'.length)
      if (id) meta.set(id, parseMeta(entry.value))
    }
  }

  return { activeId, projects, meta }
}

export async function saveStoryflowProjectRecord(project: StoryflowDocument): Promise<void> {
  await idb.saveStoryflowValue(storyflowProjectKey(project.id), project)
}

export async function loadStoryflowProjectRecord(id: string): Promise<StoryflowDocument | null> {
  const saved = await idb.loadStoryflowValue<unknown>(storyflowProjectKey(id))
  return parseStoryflowDocument(saved)
}

export async function saveStoryflowProjectMeta(id: string, value: StoryflowProjectMeta): Promise<void> {
  await idb.saveStoryflowValue(storyflowMetaKey(id), value)
}

export async function saveStoryflowActiveId(id: string): Promise<void> {
  await idb.saveStoryflowValue(STORYFLOW_CATALOG_KEY, { activeId: id })
}

export async function deleteStoryflowProjectData(id: string): Promise<void> {
  await idb.deleteStoryflowKeys([storyflowProjectKey(id), storyflowMetaKey(id)])
}