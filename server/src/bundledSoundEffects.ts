import { readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import {
  isBuiltinSoundEffectId,
  parseBundledSoundEffectFilename,
} from '../../shared/bundledSoundEffects'
import {
  normalizeSoundEffectCategory,
  normalizeSoundEffectTags,
  type SoundEffectLibraryEntry,
} from '../../shared/soundEffectLibrary'
import type { StoredAudioAsset } from './audioAssets'
import { moduleDir } from './moduleDir'
import { probeAudioDetails } from './probe'

const bundledSoundEffectsDir = path.resolve(moduleDir(import.meta.url), '../../client/src/assets/SFX')

const bundledAssets = new Map<string, StoredAudioAsset>()

export async function ensureBundledSoundEffects(): Promise<void> {
  if (bundledAssets.size > 0) return
  let names: string[] = []
  try {
    names = await readdir(bundledSoundEffectsDir)
  } catch {
    return
  }
  const mp3Files = names.filter((name) => /\.mp3$/i.test(name)).sort((a, b) => a.localeCompare(b))
  for (const filename of mp3Files) {
    const parsed = parseBundledSoundEffectFilename(filename)
    if (!parsed) continue
    const filePath = path.join(bundledSoundEffectsDir, filename)
    let size = 0
    try {
      size = (await stat(filePath)).size
    } catch {
      continue
    }
    if (size < 64) continue
    let probe
    try {
      probe = await probeAudioDetails(filePath)
    } catch {
      continue
    }
    const stored: StoredAudioAsset = {
      id: parsed.id,
      path: filePath,
      originalName: `${parsed.displayName}.mp3`,
      mimeType: 'audio/mpeg',
      size,
      duration: probe.duration,
      codec: probe.codec,
      sampleRate: probe.sampleRate,
      channels: probe.channels,
      bitrate: probe.bitrate,
      createdAt: 0,
      origin: 'sound-effect-library',
      sourceJobId: null,
      sourceApp: 'screensaver',
      libraryMeta: {
        displayName: parsed.displayName,
        category: parsed.category,
        tags: ['bundled'],
        updatedAt: 0,
        archivedAt: null,
      },
    }
    bundledAssets.set(parsed.id, stored)
  }
}

export function getBundledSoundEffectAsset(id: string): StoredAudioAsset | undefined {
  if (!isBuiltinSoundEffectId(id)) return undefined
  return bundledAssets.get(id)
}

function libraryEntryFromBundled(stored: StoredAudioAsset): SoundEffectLibraryEntry {
  const ext = path.extname(stored.path).replace(/^\./, '').toLowerCase()
  const meta = stored.libraryMeta
  return {
    id: stored.id,
    name: meta?.displayName?.trim() || stored.originalName,
    originalFilename: stored.originalName,
    category: normalizeSoundEffectCategory(meta?.category ?? 'Other'),
    tags: normalizeSoundEffectTags(meta?.tags ?? []),
    duration: stored.duration,
    format: ext || 'audio',
    fileSize: stored.size,
    bitrate: stored.bitrate,
    sampleRate: stored.sampleRate,
    channels: stored.channels,
    createdAt: stored.createdAt,
    updatedAt: meta?.updatedAt ?? stored.createdAt,
    archivedAt: meta?.archivedAt ?? null,
  }
}

export function listBundledSoundEffectLibraryEntries(): SoundEffectLibraryEntry[] {
  return [...bundledAssets.values()].map((stored) => libraryEntryFromBundled(stored))
}