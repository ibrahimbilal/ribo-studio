/** Helpers for shared Screensaver audio-asset references across projects. */

import {
  collectSoundEffectAssetIds,
  normalizeScreensaverSoundEffects,
  type ScreensaverSoundEffects,
} from '../../../../../shared/screensaverSoundEffects'

export type AudioAssetRefProject = {
  id: string
  audioAssetId?: string | null
  soundEffects?: ScreensaverSoundEffects | null
  /** @deprecated Legacy single-layer summary field. */
  soundEffectAssetId?: string | null
  audioMode?: string | null
}

function soundEffectAssetIds(project: AudioAssetRefProject): string[] {
  if (project.soundEffects) {
    return collectSoundEffectAssetIds(normalizeScreensaverSoundEffects(project.soundEffects))
  }
  if (project.soundEffectAssetId) return [project.soundEffectAssetId]
  return []
}

/** Count how many projects still point at this server audio asset. */
export function countProjectsReferencingAudioAsset(
  projects: readonly AudioAssetRefProject[],
  assetId: string | null | undefined,
  options: { exceptProjectId?: string | null } = {},
): number {
  if (!assetId) return 0
  let count = 0
  for (const project of projects) {
    if (options.exceptProjectId && project.id === options.exceptProjectId) continue
    if (project.audioAssetId === assetId) count += 1
    const sfxIds = soundEffectAssetIds(project)
    if (sfxIds.includes(assetId) && project.audioAssetId !== assetId) count += 1
  }
  return count
}

/** True when it is safe to delete the server asset (no other project still references it). */
export function canDeleteAudioAsset(
  projects: readonly AudioAssetRefProject[],
  assetId: string | null | undefined,
  options: { exceptProjectId?: string | null } = {},
): boolean {
  if (!assetId) return false
  return countProjectsReferencingAudioAsset(projects, assetId, options) === 0
}

export function projectHasBackgroundAudio(project: {
  audioMode?: string | null
  audioFileName?: string | null
  audioAssetId?: string | null
}): boolean {
  return (
    project.audioMode === 'upload' ||
    Boolean(project.audioFileName) ||
    Boolean(project.audioAssetId)
  )
}

export type AssignAudioAssetResult = {
  ok: string[]
  failed: { id: string; name: string; reason: string }[]
  skipped: { id: string; name: string; reason: string }[]
}

export function countProjectsReferencingSoundEffectLibraryId(
  projects: readonly AudioAssetRefProject[],
  assetId: string,
  options: { exceptProjectId?: string | null } = {},
): number {
  if (!assetId) return 0
  let count = 0
  for (const project of projects) {
    if (options.exceptProjectId && project.id === options.exceptProjectId) continue
    for (const id of soundEffectAssetIds(project)) {
      if (id === assetId) count += 1
    }
  }
  return count
}