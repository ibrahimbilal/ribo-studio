import { Router } from 'express'
import multer from 'multer'
import { rm } from 'node:fs/promises'
import { isBuiltinSoundEffectId } from '../../shared/bundledSoundEffects'
import {
  SCREENSAVER_AUDIO_MAX_BYTES,
  formatScreensaverAudioLimitLabel,
  validateScreensaverAudioFileMeta,
} from '../../shared/screensaverAudio'
import {
  addSoundEffectLibraryFromUpload,
  archiveSoundEffectLibraryEntry,
  audioAssetIsBusy,
  getAudioAsset,
  listSoundEffectLibraryEntries,
  updateSoundEffectLibraryMeta,
} from './audioAssets'
import { incomingDir, safeAudioExt } from './storage'

const audioUpload = multer({
  dest: incomingDir,
  limits: { fileSize: SCREENSAVER_AUDIO_MAX_BYTES, files: 1 },
})

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export function createSoundEffectLibraryRouter(): Router {
  const router = Router()

  router.get('/', (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q : ''
    const category = typeof req.query.category === 'string' ? req.query.category : ''
    const tag = typeof req.query.tag === 'string' ? req.query.tag : ''
    const includeArchived = req.query.includeArchived === '1'
    res.json({
      entries: listSoundEffectLibraryEntries({ query, category, tag, includeArchived }),
    })
  })

  router.get('/:id', (req, res) => {
    const asset = getAudioAsset(String(req.params.id))
    if (!asset || asset.origin !== 'sound-effect-library') {
      res.status(404).json({ error: 'Sound effect not found.' })
      return
    }
    const entries = listSoundEffectLibraryEntries({ includeArchived: true }).filter((row) => row.id === asset.id)
    const entry = entries[0]
    if (!entry) {
      res.status(404).json({ error: 'Sound effect not found.' })
      return
    }
    res.json(entry)
  })

  router.post('/', (req, res) => {
    audioUpload.single('file')(req, res, async (err) => {
      const file = req.file
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        if (file?.path) await rm(file.path, { force: true }).catch(() => undefined)
        res.status(400).json({
          error: `Sound effects must be ${formatScreensaverAudioLimitLabel()} or smaller.`,
        })
        return
      }
      if (err) {
        if (file?.path) await rm(file.path, { force: true }).catch(() => undefined)
        res.status(400).json({ error: messageOf(err, 'Upload failed.') })
        return
      }
      if (!file) {
        res.status(400).json({ error: 'Choose an audio file.' })
        return
      }
      try {
        const problem = validateScreensaverAudioFileMeta({
          name: file.originalname,
          type: file.mimetype,
          size: file.size,
        })
        if (problem) throw new Error(problem)
        if (!safeAudioExt(file.originalname)) {
          throw new Error('Sound effects must be an MP3, WAV, FLAC, M4A, AAC, or OGG file.')
        }
        const stored = await addSoundEffectLibraryFromUpload(file.path, file.originalname, file.mimetype)
        const entry = listSoundEffectLibraryEntries({ includeArchived: true }).find((row) => row.id === stored.id)
        if (!entry) throw new Error('Upload could not be registered.')
        res.json(entry)
      } catch (error) {
        if (file?.path) await rm(file.path, { force: true }).catch(() => undefined)
        res.status(400).json({ error: messageOf(error, 'Upload failed.') })
      }
    })
  })

  router.patch('/:id', (req, res) => {
    const body = req.body as { name?: string; category?: string; tags?: string[] }
    const updated = updateSoundEffectLibraryMeta(String(req.params.id), body ?? {})
    if (!updated) {
      res.status(404).json({ error: 'Sound effect not found.' })
      return
    }
    res.json(updated)
  })

  router.delete('/:id', async (req, res) => {
    const id = String(req.params.id)
    if (isBuiltinSoundEffectId(id)) {
      res.status(400).json({ error: 'Built-in sound effects cannot be archived.' })
      return
    }
    if (audioAssetIsBusy(id)) {
      res.status(409).json({ error: 'That sound effect is in use by a running export.' })
      return
    }
    const ok = await archiveSoundEffectLibraryEntry(id)
    if (!ok) {
      res.status(404).json({ error: 'Sound effect not found.' })
      return
    }
    res.json({ ok: true })
  })

  return router
}