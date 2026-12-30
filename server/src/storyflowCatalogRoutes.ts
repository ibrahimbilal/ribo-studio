import { createReadStream } from 'node:fs'
import { Router, type Express } from 'express'
import { isStoryflowCatalogRouteKind } from '../../shared/storyflowCatalog'
import {
  listStoryflowCatalogItemFile,
  resolveCatalogFileFormatQuery,
  storyflowCatalogListResponse,
} from './storyflowCatalog'

export function registerStoryflowCatalogRoutes(app: Express): void {
  const router = Router()

  router.get('/:kind', (req, res) => {
    const kind = String(req.params.kind ?? '')
    if (!isStoryflowCatalogRouteKind(kind)) {
      res.status(404).json({ error: 'Unknown StoryFlow catalog kind.' })
      return
    }
    void storyflowCatalogListResponse(kind)
      .then((payload) => res.json(payload))
      .catch(() => res.status(500).json({ error: 'Could not read the StoryFlow catalog.' }))
  })

  router.get('/:kind/:itemId/file', (req, res) => {
    const kind = String(req.params.kind ?? '')
    const itemId = String(req.params.itemId ?? '')
    if (!isStoryflowCatalogRouteKind(kind) || !itemId.trim()) {
      res.status(404).json({ error: 'Not found.' })
      return
    }
    const resolvedFormat = resolveCatalogFileFormatQuery(kind, req.query.format)
    if (!resolvedFormat.ok) {
      res.status(resolvedFormat.status).json({ error: resolvedFormat.error })
      return
    }
    void listStoryflowCatalogItemFile(kind, itemId, { format: resolvedFormat.format })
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