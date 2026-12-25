import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, rename, rm } from 'node:fs/promises'
import path from 'node:path'
import type { Express, Request, Response } from 'express'
import multer, { type StorageEngine } from 'multer'
import { parseStoryflowExportOutputSize, storyflowExportFrameCount } from '../../shared/storyflowExport'
import { parseStoryflowDocument } from '../../shared/storyflowProject'
import { FRAME_FILE_LIMIT } from '../../shared/screensaverFrames'
import { createStoryflowJob } from './jobs'
import { checkFfmpeg } from './binaries'
import { resolveStoryflowCatalogAudioForExport } from './storyflowCatalog'
import { jobsDir, storyflowUploadDir } from './storage'

const STORYFLOW_FRAME_CAP = 20_000

const storage: StorageEngine = multer.diskStorage({
  destination(_req, _file, callback) {
    void mkdir(storyflowUploadDir, { recursive: true })
      .then(() => callback(null, storyflowUploadDir))
      .catch((error) => callback(error as Error, storyflowUploadDir))
  },
})

const upload = multer({
  storage,
  limits: { fileSize: FRAME_FILE_LIMIT, files: STORYFLOW_FRAME_CAP + 32 },
})

function multerMessage(error: unknown): string {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return `Each frame must be ${FRAME_FILE_LIMIT / (1024 * 1024)} MB or smaller.`
    }
    if (error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') {
      return 'Too many files in the StoryFlow export upload.'
    }
    return error.message
  }
  return error instanceof Error ? error.message : 'StoryFlow export upload failed.'
}

async function moveUploadFile(source: string, target: string): Promise<void> {
  await mkdir(path.dirname(target), { recursive: true })
  try {
    await rename(source, target)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code
    if (code === 'ENOENT') {
      throw new Error('An upload part was missing on the server. Try the export again.')
    }
    await copyFile(source, target)
    await rm(source, { force: true }).catch(() => undefined)
  }
}

async function handleStoryflowExport(req: Request, res: Response): Promise<void> {
  const files = req.files as { frames?: Express.Multer.File[]; audio?: Express.Multer.File[] } | undefined
  const frameFiles = files?.frames ?? []
  const audioFiles = files?.audio ?? []
  const id = randomUUID()
  const dir = path.join(jobsDir, id)
  const framesDir = path.join(dir, 'frames')
  try {
    if (!(await checkFfmpeg())) {
      throw new Error('FFmpeg is missing. Reinstall dependencies with npm install, then restart the server.')
    }
    const raw = req.body?.project
    const project = parseStoryflowDocument(typeof raw === 'string' ? JSON.parse(raw) : raw)
    if (!project) throw new Error('The project file could not be read.')
    const { width, height } = parseStoryflowExportOutputSize(req.body?.width, req.body?.height)
    const fps = Number(req.body?.fps) === 60 ? 60 : 30
    const quality = req.body?.quality === 'maximum' || req.body?.quality === 'standard' ? req.body.quality : 'high'
    const downloadName =
      typeof req.body?.downloadName === 'string' && req.body.downloadName.trim()
        ? req.body.downloadName.trim().slice(0, 120)
        : `${project.name || 'story'}.mp4`
    const expectedFrames = storyflowExportFrameCount(project, fps)
    if (frameFiles.length !== expectedFrames) {
      throw new Error(`Expected ${expectedFrames} frames but received ${frameFiles.length}.`)
    }
    await mkdir(framesDir, { recursive: true })
    frameFiles.sort((a, b) => a.originalname.localeCompare(b.originalname, undefined, { numeric: true }))
    for (let index = 0; index < frameFiles.length; index += 1) {
      const file = frameFiles[index]!
      const target = path.join(framesDir, `frame_${String(index + 1).padStart(6, '0')}.jpg`)
      await moveUploadFile(file.path, target)
    }
    const audioPaths: Record<string, string> = {}
    const audioDurations: Record<string, number> = {}
    const durationsRaw = req.body?.audioDurations
    const durationsMap: Record<string, number> =
      typeof durationsRaw === 'string'
        ? (JSON.parse(durationsRaw) as Record<string, number>)
        : typeof durationsRaw === 'object' && durationsRaw
          ? (durationsRaw as Record<string, number>)
          : {}
    for (const file of audioFiles) {
      const base = path.basename(file.originalname, path.extname(file.originalname))
      const assetId = base || file.originalname
      const ext = path.extname(file.originalname) || '.webm'
      const target = path.join(dir, `audio-${assetId}${ext}`)
      await moveUploadFile(file.path, target)
      audioPaths[assetId] = target
      audioDurations[assetId] = Number(durationsMap[assetId] ?? 0)
    }
    const catalogAudio = await resolveStoryflowCatalogAudioForExport(project)
    Object.assign(audioPaths, catalogAudio.audioPaths)
    Object.assign(audioDurations, catalogAudio.audioDurations)
    const view = createStoryflowJob(id, {
      downloadName,
      document: project,
      width,
      height,
      fps,
      quality,
      framesDir,
      frameCount: frameFiles.length,
      audioPaths,
      audioDurations,
    })
    res.json(view)
  } catch (error) {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined)
    for (const file of frameFiles) await rm(file.path, { force: true }).catch(() => undefined)
    for (const file of audioFiles) await rm(file.path, { force: true }).catch(() => undefined)
    res.status(400).json({ error: error instanceof Error ? error.message : 'StoryFlow export failed.' })
  }
}

export function registerStoryflowExportRoutes(app: Express): void {
  void mkdir(storyflowUploadDir, { recursive: true }).catch(() => undefined)
  app.post(
    '/api/storyflow/export',
    (req, res, next) => {
      upload.fields([
        { name: 'frames', maxCount: STORYFLOW_FRAME_CAP },
        { name: 'audio', maxCount: 32 },
      ])(req, res, (error) => {
        if (error) {
          res.status(400).json({ error: multerMessage(error) })
          return
        }
        void handleStoryflowExport(req, res)
      })
    },
  )
}