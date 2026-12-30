import { createReadStream } from 'node:fs'
import { Router, type Express } from 'express'
import {
  isStoryflowCatalogHttpKind,
  resolveStoryflowCatalogHttpKind,
  storyflowCatalogListResponseForHttpRoute,
} from './storyflowCatalogHttp'
import {
  listStoryflowCatalogItemFile,
  resolveCatalogFileFormatQuery,
  storyflowCatalogListResponse,
} from './storyflowCatalog'

export function registerStoryflowCatalogRoutes(app: Express): void {
  const router = Router()

  router.get('/:kind', (req, res) => {
    const routeKind = String(req.params.kind ?? '')
    const catalogKind = resolveStoryflowCatalogHttpKind(routeKind)
    if (!catalogKind) {
      res.status(404).json({ error: 'Unknown StoryFlow catalog kind.' })
      return
    }
    void storyflowCatalogListResponse(catalogKind)
      .then((payload) => res.json(storyflowCatalogListResponseForHttpRoute(routeKind, payload)))
      .catch(() => res.status(500).json({ error: 'Could not read the StoryFlow catalog.' }))
  })

  router.get('/:kind/:itemId/file', (req, res) => {
    const routeKind = String(req.params.kind ?? '')
    const itemId = String(req.params.itemId ?? '')
    const catalogKind = resolveStoryflowCatalogHttpKind(routeKind)
    if (!isStoryflowCatalogHttpKind(routeKind) || !catalogKind || !itemId.trim()) {
      res.status(404).json({ error: 'Not found.' })
      return
    }
    const resolvedFormat = resolveCatalogFileFormatQuery(catalogKind, req.query.format)
    if (!resolvedFormat.ok) {
      res.status(resolvedFormat.status).json({ error: resolvedFormat.error })
      return
    }
    void listStoryflowCatalogItemFile(catalogKind, itemId, { format: resolvedFormat.format })
      .then((resolved) => {
        if (!resolved) {
          res.status(404).json({ error: 'Catalog item file not found.' })
          return
        }
        res.setHeader('Content-Type', resolved.mimeType)
        res.setHeader('Cache-Control', 'public, max-age=3600')
        createReadStream(resolved.filePath).pipe(res)
      })
      .catch(() => res.status(500).json({ error: 'Could not open catalog file.' }))
  })

  app.use('/api/storyflow/catalog', router)
}