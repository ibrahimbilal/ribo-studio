import {
  activeScene,
  addElement,
  addScene,
  assetIdsInDocument,
  type StoryflowVoiceoverBinding,
  createDefaultShapeElement,
  createDefaultTextElement,
  createStoryflowDocument,
  normalizeStoryflowDocument,
  DEFAULT_STORYFLOW_PROJECT_NAME,
  createImageElement,
  createVideoElement,
  deleteElement,
  deleteScene,
  duplicateElement,
  duplicateScene,
  moveElementLayer,
  reorderScenes,
  sceneDurationConflicts,
  setSceneDuration,
  updateElementGeometry,
  type StoryflowDocument,
  type StoryflowElement,
  type StoryflowScene,
  type StoryflowShapeKind,
  type StoryflowTextElement,
  storyflowAspectRatioFromExport,
  storyflowExportIsUhd,
  storyflowExportSizeForAspect,
  videoElementClipEndTime,
  storyflowIsValidExportSize,
  type StoryflowAspectRatioId,
  createStoryflowChartElement,
  createStoryflowCharacterElement,
  createStoryflowEffectElement,
  createStoryflowIconElement,
  createStoryflowAnimalElement,
  nextZIndexBelowEffects,
  nextZIndexForEffect,
  resolveStoryflowSoundFxGlobalStartSec,
  type StoryflowChartElement,
  type StoryflowChartKind,
  type StoryflowCharacterElement,
  type StoryflowCharacterPose,
  type StoryflowEffectElement,
  type StoryflowEffectKind,
  type StoryflowIconElement,
  type StoryflowAnimalElement,
} from '@shared/storyflowProject'
import { defaultElementAnimation, sanitizeAnimation, type ElementAnimationConfig, type ElementAnimationSlot } from '@shared/storyflowAnimation'
import { animationPresetById } from '@shared/storyflowAnimationPresets'
import { alignElementCenterHorizontal, alignElementCenterVertical } from '@shared/storyflowLayout'
import {
  storyflowLocateSceneAtTime,
  storyflowSceneSegments,
  storyflowTotalDurationSec,
} from '@shared/storyflowTimeline'
import { defineStore } from 'pinia'
import { computed, nextTick, ref, watch } from 'vue'
import { useStoryflowScenePlayback } from '../lib/useStoryflowScenePlayback'
import { useStoryflowProjectAudio } from '../lib/useStoryflowProjectAudio'
import { studioConfirm } from '../../../lib/studioAlert'
import { usePlatformStore } from '../../../stores/platform'
import { useGlobalSettingsStore } from '../../../stores/globalSettings'
import {
  audioAssetIdsInDocument,
  createNarrationClip,
  ensureSceneVoiceovers,
  defaultBackgroundMusic,
  effectiveTrimDurationSec,
  narrationClipsSorted,
  sanitizeBackgroundMusic,
  sanitizeSceneVoiceover,
  sanitizeVoiceoverBinding,
  type StoryflowBackgroundMusic,
  type StoryflowContinuousVoiceover,
  type StoryflowNarrationClip,
} from '@shared/storyflowVoiceover'
import { sceneTransitionAt } from '@shared/storyflowTransition'
import { storyflowTimelineAudioClips } from '@shared/storyflowAudioTimeline'
import { storyflowCatalogSoundFxFilePath, type StoryflowCatalogVisualListItem } from '@shared/storyflowCatalog'
import { storyflowAnimalAccentColorForCatalogItem } from '@shared/storyflowCatalogAccent'
import {
  atmosphericEffectPreset,
  isStoryflowAtmosphericEffectKind,
} from '@shared/storyflowEffectPresets'
import {
  defaultStoryflowSoundFxClip,
  sanitizeStoryflowSoundFxClip,
  soundFxClipMixDurationSec,
  STORYFLOW_MAX_SOUND_FX_CLIPS,
  type StoryflowSoundFxClip,
} from '@shared/storyflowSoundFx'
import { starterChartData, storyflowProgressChartHeight } from '../lib/storyflowChartStarters'
import type { StoredImageAsset, StoredStoryflowAudioAsset } from '../../../lib/idb'
import * as projectLibrary from '../lib/storyflowProjectLibrary'
import * as assetStore from '../lib/assetStore'
import * as audioAssetStore from '../lib/audioAssetStore'
import { translate, type MessageKey } from '../../../i18n'

function cloneDocument(document: StoryflowDocument): StoryflowDocument {
  return normalizeStoryflowDocument(JSON.parse(JSON.stringify(document)) as StoryflowDocument)
}

export const useStoryflowStore = defineStore('storyflow', () => {
  const platform = usePlatformStore()
  const globalSettings = useGlobalSettingsStore()

  function msg(key: MessageKey): string {
    return translate(globalSettings.general.language, key)
  }

  function confirmLabels() {
    return {
      title: msg('common.confirm'),
      confirmLabel: msg('common.confirm'),
      cancelLabel: msg('common.cancel'),
    }
  }

  async function confirmMessage(descriptionKey: MessageKey, destructive = false): Promise<boolean> {
    const labels = confirmLabels()
    return studioConfirm({
      title: labels.title,
      description: msg(descriptionKey),
      confirmLabel: labels.confirmLabel,
      cancelLabel: labels.cancelLabel,
      destructive,
    })
  }
  const doc = ref<StoryflowDocument>(createStoryflowDocument())
  const hydrated = ref(false)
  const selectedElementId = ref<string | null>(null)
  type AnimationHoverPreview = {
    elementId: string
    presetId: string
    kind: 'entrance' | 'exit'
    nonce: number
  }
  const animationHoverPreview = ref<AnimationHoverPreview | null>(null)
  let animationHoverNonce = 0
  const textAnimationLivePreview = ref<{ elementId: string; nonce: number } | null>(null)
  let textAnimationLivePreviewNonce = 0
  const projectAssets = ref<StoredImageAsset[]>([])
  const projectAudioAssets = ref<StoredStoryflowAudioAsset[]>([])
  const assetUrls = ref<Record<string, string>>({})
  const audioUrls = ref<Record<string, string>>({})
  const voiceoverSessionActive = ref(false)
  const focusedSceneVoiceoverId = ref<string | null>(null)
  const selectedSoundFxClipId = ref<string | null>(null)
  const catalogSfxDurationById = ref<Record<string, number>>({})
  const catalogSfxUrlById = ref<Record<string, string>>({})
  let savedAssetIds: string[] = []
  let savedAudioAssetIds: string[] = []
  let saveTimer = 0
  let saveInFlight: Promise<void> | null = null
  let initPromise: Promise<void> | null = null
  let applyingProject = false

  const narrationClips = computed(() => narrationClipsSorted(doc.value.narrationClips ?? []))

  const scene = computed(() => {
    const active = activeScene(doc.value)
    ensureSceneVoiceovers(active.id, active)
    return active
  })
  const selectedElement = computed(() => scene.value.elements.find((e) => e.id === selectedElementId.value) ?? null)
  const sceneSegments = computed(() => storyflowSceneSegments(doc.value.scenes))
  const totalDurationSec = computed(() => storyflowTotalDurationSec(doc.value.scenes))
  const activeSceneSegment = computed(
    () => sceneSegments.value.find((segment) => segment.sceneId === doc.value.activeSceneId) ?? null,
  )

  const playback = useStoryflowScenePlayback(() => totalDurationSec.value)

  useStoryflowProjectAudio(
    doc,
    projectAudioAssets,
    audioUrls,
    computed(() => playback.timeSec.value),
    computed(() => playback.playing.value),
    computed(() => doc.value.soundFxClips ?? []),
    catalogSfxDurationById,
    catalogSfxUrlById,
  )

  const transitionState = computed(() =>
    sceneTransitionAt(playback.timeSec.value, sceneSegments.value, doc.value.scenes),
  )

  const sceneLocalTimeSec = computed(() => transitionState.value?.primaryLocalTimeSec ?? 0)

  const blendSceneLocalTimeSec = computed(() => transitionState.value?.blendLocalTimeSec ?? 0)

  const playbackPlaying = computed(() => playback.playing.value)

  const timelineAudioClips = computed(() =>
    storyflowTimelineAudioClips(
      doc.value,
      projectAudioAssets.value.map((item) => ({ id: item.id, durationSec: item.durationSec })),
    ),
  )

  function soundFxAssetDurationSec(clip: StoryflowSoundFxClip): number {
    if (clip.source === 'upload' && clip.assetId) {
      return projectAudioAssets.value.find((item) => item.id === clip.assetId)?.durationSec ?? 0
    }
    if (clip.source === 'catalog' && clip.catalogId) {
      return catalogSfxDurationById.value[clip.catalogId] ?? 0
    }
    return 0
  }

  const soundFxTimelineClips = computed(() => {
    const rows: Array<{
      id: string
      clip: StoryflowSoundFxClip
      globalStartSec: number
      globalEndSec: number
      linked: boolean
    }> = []
    for (const clip of doc.value.soundFxClips ?? []) {
      const assetDur = soundFxAssetDurationSec(clip)
      const trimmed = soundFxClipMixDurationSec(clip, assetDur)
      if (trimmed <= 0) continue
      const globalStart = resolveStoryflowSoundFxGlobalStartSec(doc.value, clip)
      rows.push({
        id: clip.id,
        clip,
        globalStartSec: globalStart,
        globalEndSec: globalStart + trimmed,
        linked: Boolean(clip.linkedElementId),
      })
    }
    return rows.sort((a, b) => a.globalStartSec - b.globalStartSec || a.id.localeCompare(b.id))
  })

  const selectedSoundFxClip = computed(
    () => doc.value.soundFxClips?.find((item) => item.id === selectedSoundFxClipId.value) ?? null,
  )

  const backgroundAssetIdSet = computed(() => new Set(doc.value.backgroundAssetIds ?? []))

  const projectBackgroundAssets = computed(() =>
    projectAssets.value.filter((asset) => backgroundAssetIdSet.value.has(asset.id)),
  )

  const projectMediaAssets = computed(() =>
    projectAssets.value.filter((asset) => !backgroundAssetIdSet.value.has(asset.id)),
  )

  let syncingSceneFromPlayback = false

  watch(
    () => playback.timeSec.value,
    (globalSec) => {
      const located = sceneTransitionAt(globalSec, sceneSegments.value, doc.value.scenes)
      const sceneId = located?.primarySceneId
      if (!sceneId || sceneId === doc.value.activeSceneId) return
      syncingSceneFromPlayback = true
      edit((draft) => {
        draft.activeSceneId = sceneId
      })
      selectedElementId.value = null
      void nextTick(() => {
        syncingSceneFromPlayback = false
      })
    },
  )

  watch(
    () => doc.value.activeSceneId,
    () => {
      if (syncingSceneFromPlayback) return
      playback.resetForSceneChange()
    },
  )

  function scheduleSave(): void {
    if (!hydrated.value || applyingProject) return
    window.clearTimeout(saveTimer)
    saveTimer = window.setTimeout(() => void saveNow(), 400)
  }

  function edit(mutator: (draft: StoryflowDocument) => void): void {
    const draft = cloneDocument(doc.value)
    mutator(draft)
    draft.updatedAt = Date.now()
    doc.value = draft
    scheduleSave()
  }

  async function refreshAssetUrls(): Promise<void> {
    const ids = new Set([...assetIdsInDocument(doc.value), ...projectAssets.value.map((a) => a.id)])
    const next: Record<string, string> = {}
    for (const id of ids) {
      if (assetUrls.value[id]) {
        next[id] = assetUrls.value[id]!
        continue
      }
      const url = await assetStore.getAssetObjectUrl(id)
      if (url) next[id] = url
    }
    for (const [id, url] of Object.entries(assetUrls.value)) {
      if (!ids.has(id)) URL.revokeObjectURL(url)
    }
    assetUrls.value = next
  }

  async function refreshAudioUrls(): Promise<void> {
    const ids = new Set([...audioAssetIdsInDocument(doc.value), ...projectAudioAssets.value.map((a) => a.id)])
    const next: Record<string, string> = {}
    for (const id of ids) {
      if (audioUrls.value[id]) {
        next[id] = audioUrls.value[id]!
        continue
      }
      const url = await audioAssetStore.getAudioAssetObjectUrl(id)
      if (url) next[id] = url
    }
    for (const [id, url] of Object.entries(audioUrls.value)) {
      if (!ids.has(id)) URL.revokeObjectURL(url)
    }
    audioUrls.value = next
  }

  async function refreshProjectAssets(): Promise<void> {
    projectAssets.value = await assetStore.listProjectAssets(doc.value.id)
    projectAudioAssets.value = await audioAssetStore.listProjectAudioAssets(doc.value.id)
    await refreshAssetUrls()
    await refreshAudioUrls()
  }

  async function saveNow(): Promise<void> {
    window.clearTimeout(saveTimer)
    if (saveInFlight) await saveInFlight
    saveInFlight = (async () => {
      const nextIds = assetIdsInDocument(doc.value)
      await assetStore.syncProjectAssets(doc.value.id, savedAssetIds, nextIds)
      savedAssetIds = nextIds
      const nextAudioIds = audioAssetIdsInDocument(doc.value)
      await audioAssetStore.syncProjectAudioAssets(doc.value.id, savedAudioAssetIds, nextAudioIds)
      savedAudioAssetIds = nextAudioIds
      await projectLibrary.saveStoryflowProjectRecord(doc.value)
      await projectLibrary.saveStoryflowProjectMeta(doc.value.id, { updatedAt: doc.value.updatedAt })
      await projectLibrary.saveStoryflowActiveId(doc.value.id)
      await refreshProjectAssets()
    })()
    try {
      await saveInFlight
    } finally {
      saveInFlight = null
    }
  }

  async function loadProjectIntoEditor(project: StoryflowDocument): Promise<void> {
    applyingProject = true
    selectedElementId.value = null
    doc.value = cloneDocument(project)
    savedAssetIds = assetIdsInDocument(project)
    savedAudioAssetIds = audioAssetIdsInDocument(project)
    await refreshProjectAssets()
    applyingProject = false
  }

  function isPristineDraft(): boolean {
    if (doc.value.name.trim() !== DEFAULT_STORYFLOW_PROJECT_NAME) return false
    if (doc.value.scenes.length !== 1) return false
    const only = doc.value.scenes[0]
    return Boolean(only && only.elements.length === 0)
  }

  function hasProjectContent(): boolean {
    return !isPristineDraft()
  }

  async function init(): Promise<void> {
    if (hydrated.value) return
    if (initPromise) return initPromise
    initPromise = restore()
    try {
      await initPromise
    } finally {
      initPromise = null
    }
  }

  async function restore(): Promise<void> {
    try {
      const library = await projectLibrary.loadStoryflowLibrary()

      let activeId = library.activeId
      if (!activeId || !library.projects.some((p) => p.id === activeId)) {
        activeId = library.projects[0]?.id ?? null
      }
      if (!activeId) {
        doc.value = createStoryflowDocument()
        savedAssetIds = []
        savedAudioAssetIds = []
        await projectLibrary.saveStoryflowProjectRecord(doc.value)
        await projectLibrary.saveStoryflowActiveId(doc.value.id)
      } else {
        const loaded = library.projects.find((p) => p.id === activeId)
        if (loaded) await loadProjectIntoEditor(loaded)
      }
      await refreshProjectAssets()
    } catch (error) {
      platform.toast(error instanceof Error ? error.message : 'Could not load storyflow projects.', 'error')
      doc.value = createStoryflowDocument()
      savedAssetIds = []
      savedAudioAssetIds = []
    } finally {
      doc.value = normalizeStoryflowDocument(cloneDocument(doc.value))
      hydrated.value = true
    }
  }

  async function newProject(): Promise<void> {
    await saveNow()

    const previousId = doc.value.id
    const previousAssetIds = [...savedAssetIds]
    const previousAudioAssetIds = [...savedAudioAssetIds]

    applyingProject = true
    selectedElementId.value = null
    playback.exitPreview()
    doc.value = createStoryflowDocument()
    savedAssetIds = []
    savedAudioAssetIds = []
    applyingProject = false

    if (previousId !== doc.value.id) {
      await assetStore.syncProjectAssets(previousId, previousAssetIds, [])
      await audioAssetStore.syncProjectAudioAssets(previousId, previousAudioAssetIds, [])
      await projectLibrary.deleteStoryflowProjectData(previousId)
    }
    await saveNow()
    await refreshProjectAssets()
  }

  function setName(name: string): void {
    edit((draft) => {
      draft.name = name.slice(0, 80)
    })
  }

  function setExportAspectRatio(aspect: StoryflowAspectRatioId): void {
    edit((draft) => {
      if (storyflowAspectRatioFromExport(draft.export) === aspect) return
      const next = storyflowExportSizeForAspect(aspect, storyflowExportIsUhd(draft.export.width, draft.export.height))
      draft.export.width = next.width
      draft.export.height = next.height
    })
  }

  function setExportResolution(width: number, height: number): void {
    if (!storyflowIsValidExportSize(width, height)) return
    edit((draft) => {
      draft.export.width = width
      draft.export.height = height
    })
  }

  function setVoiceoverSessionActive(active: boolean): void {
    voiceoverSessionActive.value = active
  }

  async function setActiveScene(
    sceneId: string,
    options?: { seek?: 'start' | 'keep'; skipVoiceoverGuard?: boolean },
  ): Promise<void> {
    if (!options?.skipVoiceoverGuard && sceneId !== doc.value.activeSceneId && voiceoverSessionActive.value) {
      const ok = await confirmMessage('storyflow.voiceover.leaveWhileRecording')
      if (!ok) return
      setVoiceoverSessionActive(false)
    } else if (sceneId !== doc.value.activeSceneId) {
      setVoiceoverSessionActive(false)
    }
    edit((draft) => {
      if (draft.scenes.some((s) => s.id === sceneId)) draft.activeSceneId = sceneId
    })
    selectedElementId.value = null
    if (options?.seek === 'keep') return
    const segment = sceneSegments.value.find((item) => item.sceneId === sceneId)
    if (segment) playback.seek(segment.startSec)
  }

  function seekSceneLocal(localSec: number): void {
    const segment = activeSceneSegment.value
    if (!segment) return
    playback.seek(segment.startSec + localSec)
  }

  function addNewScene(): void {
    edit((draft) => {
      addScene(draft)
    })
  }

  function duplicateSceneById(sceneId: string): void {
    edit((draft) => {
      duplicateScene(draft, sceneId)
    })
  }

  function deleteSceneById(sceneId: string): boolean {
    let ok = false
    edit((draft) => {
      ok = deleteScene(draft, sceneId)
    })
    selectedElementId.value = null
    return ok
  }

  function reorderSceneList(fromIndex: number, toIndex: number): void {
    edit((draft) => {
      reorderScenes(draft, fromIndex, toIndex)
    })
  }

  async function setSceneDurationById(
    sceneId: string,
    durationSec: number,
    options?: { confirmTrim?: boolean },
  ): Promise<void> {
    const sceneRow = doc.value.scenes.find((item) => item.id === sceneId)
    if (!sceneRow) return
    const confirmTrim = options?.confirmTrim ?? true
    if (confirmTrim) {
      const conflicts = sceneDurationConflicts(sceneRow, durationSec)
      if (conflicts.length > 0) {
        const ok = await confirmMessage('storyflow.scenes.durationTrimWarning')
        if (!ok) return
      }
    }
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === sceneId)
      if (s) setSceneDuration(s, durationSec)
    })
    playback.seek(Math.min(playback.timeSec.value, totalDurationSec.value))
  }

  function setActiveSceneDuration(durationSec: number): void {
    void setSceneDurationById(doc.value.activeSceneId, durationSec)
  }

  function patchSceneTransition(
    sceneId: string,
    patch: { transition?: import('@shared/storyflowTransition').StoryflowSceneTransition; transitionDurationSec?: number },
  ): void {
    edit((draft) => {
      const target = draft.scenes.find((item) => item.id === sceneId)
      if (!target) return
      if (patch.transition !== undefined) {
        target.transition = patch.transition
        if (patch.transition === 'cut') {
          delete target.transitionDurationSec
        }
      }
      if (patch.transitionDurationSec !== undefined && target.transition !== 'cut') {
        target.transitionDurationSec = patch.transitionDurationSec
      }
    })
  }

  function patchAnimationSelected(patch: {
    entrance?: Partial<ElementAnimationSlot>
    exit?: Partial<ElementAnimationSlot>
  }): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      const el = s?.elements.find((item) => item.id === id)
      if (!s || !el) return
      el.animation = sanitizeAnimation(
        {
          entrance: { ...el.animation.entrance, ...patch.entrance },
          exit: { ...el.animation.exit, ...patch.exit },
        },
        s.durationSec,
        el.startTime,
        el.endTime,
      )
    })
  }

  function previewSelectedElement(): void {
    const id = selectedElementId.value
    const element = selectedElement.value
    const segment = activeSceneSegment.value
    if (!id || !element || !segment) return
    const localSec = element.animation.entrance.startSec || element.startTime
    playback.previewElement(id)
    playback.seek(segment.startSec + localSec)
    playback.play()
  }

  function previewAnimationPresetHover(presetId: string, kind: 'entrance' | 'exit'): void {
    const id = selectedElementId.value
    if (!id || !animationPresetById(presetId)) return
    clearTextAnimationLivePreview()
    animationHoverNonce += 1
    animationHoverPreview.value = { elementId: id, presetId, kind, nonce: animationHoverNonce }
  }

  function clearAnimationPresetHover(): void {
    animationHoverPreview.value = null
  }

  function previewTextAnimationSettings(): void {
    const id = selectedElementId.value
    const element = selectedElement.value
    if (!id || !element || element.kind !== 'text') return
    clearAnimationPresetHover()
    textAnimationLivePreviewNonce += 1
    textAnimationLivePreview.value = { elementId: id, nonce: textAnimationLivePreviewNonce }
  }

  function clearTextAnimationLivePreview(): void {
    textAnimationLivePreview.value = null
  }

  function applyAnimationPresetSelected(presetId: string, kind: 'entrance' | 'exit'): void {
    const element = selectedElement.value
    const preset = animationPresetById(presetId)
    if (!element || !preset || preset.kind !== kind) return
    clearAnimationPresetHover()
    const slot = kind === 'entrance' ? element.animation.entrance : element.animation.exit
    const patch =
      kind === 'entrance'
        ? {
            entrance: {
              enabled: true,
              presetId,
              durationSec: slot.durationSec || preset.defaultDurationSec,
            },
          }
        : {
            exit: {
              enabled: true,
              presetId,
              durationSec: slot.durationSec || preset.defaultDurationSec,
            },
          }
    patchAnimationSelected(patch)
    if (kind === 'entrance') {
      const startSec = element.animation.entrance.startSec || element.startTime
      seekSceneLocal(startSec)
    }
  }

  function renameScene(sceneId: string, name: string): void {
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === sceneId)
      if (s) s.name = name.slice(0, 80)
    })
  }

  function selectElement(elementId: string | null, options?: { sceneId?: string }): void {
    if (elementId && options?.sceneId) {
      edit((draft) => {
        if (draft.scenes.some((scene) => scene.id === options.sceneId)) {
          draft.activeSceneId = options.sceneId!
        }
      })
    }
    if (elementId) selectedSoundFxClipId.value = null
    selectedElementId.value = elementId
  }

  function selectSoundFxClip(clipId: string | null): void {
    selectedSoundFxClipId.value = clipId
    if (clipId) selectedElementId.value = null
  }

  function placedGraphicElementBase(scene: StoryflowScene, canvasW: number, canvasH: number, size: number) {
    return {
      id: crypto.randomUUID(),
      x: Math.round((canvasW - size) / 2),
      y: Math.round((canvasH - size) / 2),
      width: size,
      height: size,
      rotation: 0,
      opacity: 1,
      zIndex: nextZIndexBelowEffects(scene),
      startTime: 0,
      endTime: scene.durationSec,
      animation: defaultElementAnimation(),
    }
  }

  function addIcon(iconId: string): void {
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const el = createStoryflowIconElement(placedGraphicElementBase(s, draft.export.width, draft.export.height, 160))
      el.iconId = iconId
      if (!addElement(s, el)) return
      newId = el.id
    })
    if (newId) selectedElementId.value = newId
  }

  function addChart(chartKind: StoryflowChartKind): void {
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const width = chartKind === 'progress' ? 520 : 480
      const starterData = starterChartData(chartKind)
      const height =
        chartKind === 'progress' ? storyflowProgressChartHeight(starterData.length) : 320
      const base = placedGraphicElementBase(s, draft.export.width, draft.export.height, width)
      base.height = height
      base.y = Math.round((draft.export.height - height) / 2)
      const el = createStoryflowChartElement(base)
      el.chartKind = chartKind
      el.data = starterData
      el.title = chartKind === 'progress' ? 'Progress' : ''
      if (!addElement(s, el)) return
      newId = el.id
    })
    if (newId) selectedElementId.value = newId
  }

  function patchIconSelected(patch: Partial<StoryflowIconElement>): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const el = draft.scenes.find((item) => item.id === draft.activeSceneId)?.elements.find((item) => item.id === id)
      if (!el || el.kind !== 'icon') return
      Object.assign(el, patch)
    })
  }

  function patchChartSelected(patch: Partial<StoryflowChartElement>): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const el = draft.scenes.find((item) => item.id === draft.activeSceneId)?.elements.find((item) => item.id === id)
      if (!el || el.kind !== 'chart') return
      Object.assign(el, patch)
    })
  }

  function addEffect(effectKind: StoryflowEffectKind): void {
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const w = draft.export.width
      const h = draft.export.height
      const el = createStoryflowEffectElement({
        id: crypto.randomUUID(),
        x: 0,
        y: 0,
        width: w,
        height: h,
        rotation: 0,
        opacity: 1,
        zIndex: nextZIndexForEffect(s),
        startTime: 0,
        endTime: s.durationSec,
        animation: defaultElementAnimation(),
      })
      el.effectKind = effectKind
      if (isStoryflowAtmosphericEffectKind(effectKind)) {
        Object.assign(el, atmosphericEffectPreset(effectKind))
        el.x = 0
        el.y = 0
        el.width = w
        el.height = h
      }
      if (!addElement(s, el)) return
      newId = el.id
    })
    if (newId) selectedElementId.value = newId
  }

  function applyEffectKindPreset(kind: StoryflowEffectKind): void {
    if (!isStoryflowAtmosphericEffectKind(kind)) return
    patchEffectSelected({ effectKind: kind, ...atmosphericEffectPreset(kind) })
  }

  function regenerateEffectPattern(): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const el = draft.scenes
        .find((item) => item.id === draft.activeSceneId)
        ?.elements.find((item) => item.id === id)
      if (!el || el.kind !== 'effect') return
      const next = Math.min(999_999, Math.max(1, Math.floor(el.patternSeed + 1 + Math.random() * 997)))
      el.patternSeed = next
    })
  }

  function addCharacter(catalogId: string, accentColor?: string, pose?: StoryflowCharacterPose): void {
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const base = placedGraphicElementBase(s, draft.export.width, draft.export.height, 280)
      base.height = 360
      base.y = Math.round((draft.export.height - base.height) / 2)
      const el = createStoryflowCharacterElement(base, catalogId)
      if (!el) return
      if (accentColor) el.accentColor = accentColor
      if (pose) el.pose = pose
      if (!addElement(s, el)) return
      newId = el.id
    })
    if (newId) selectedElementId.value = newId
  }

  function addAnimal(catalogId: string, catalogRow?: StoryflowCatalogVisualListItem): void {
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const base = placedGraphicElementBase(s, draft.export.width, draft.export.height, 240)
      const el = createStoryflowAnimalElement(base, catalogId)
      if (!el) return
      el.outlineColor = '#000000'
      const accent = catalogRow
        ? storyflowAnimalAccentColorForCatalogItem(el.accentColor, catalogRow)
        : null
      if (accent) el.accentColor = accent
      if (!addElement(s, el)) return
      newId = el.id
    })
    if (newId) selectedElementId.value = newId
  }

  async function addCharacterFromUpload(file: File): Promise<void> {
    try {
      const record = await assetStore.storeImageBlob(file, file.name, doc.value.id)
      await refreshProjectAssets()
      let newId: string | null = null
      edit((draft) => {
        const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
        if (!s) return
        const base = placedGraphicElementBase(s, draft.export.width, draft.export.height, 280)
        base.height = Math.max(32, Math.round((record.height / record.width) * base.width))
        base.y = Math.round((draft.export.height - base.height) / 2)
        const el = createStoryflowCharacterElement(base, undefined, record.id)
        if (!el) return
        if (!addElement(s, el)) return
        newId = el.id
      })
      if (newId) selectedElementId.value = newId
      platform.toast(msg('storyflow.characters.saved'), 'success')
    } catch (error) {
      platform.toast(error instanceof Error ? error.message : msg('storyflow.assets.uploadFailed'), 'error')
    }
  }

  async function addAnimalFromUpload(file: File): Promise<void> {
    try {
      const record = await assetStore.storeImageBlob(file, file.name, doc.value.id)
      await refreshProjectAssets()
      let newId: string | null = null
      edit((draft) => {
        const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
        if (!s) return
        const base = placedGraphicElementBase(s, draft.export.width, draft.export.height, 240)
        base.height = Math.max(32, Math.round((record.height / record.width) * base.width))
        base.y = Math.round((draft.export.height - base.height) / 2)
        const el = createStoryflowAnimalElement(base, undefined, record.id)
        if (!el) return
        if (!addElement(s, el)) return
        newId = el.id
      })
      if (newId) selectedElementId.value = newId
      platform.toast(msg('storyflow.animals.saved'), 'success')
    } catch (error) {
      platform.toast(error instanceof Error ? error.message : msg('storyflow.assets.uploadFailed'), 'error')
    }
  }

  function patchEffectSelected(patch: Partial<StoryflowEffectElement>): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const el = draft.scenes.find((item) => item.id === draft.activeSceneId)?.elements.find((item) => item.id === id)
      if (!el || el.kind !== 'effect') return
      Object.assign(el, patch)
    })
  }

  function patchCharacterSelected(patch: Partial<StoryflowCharacterElement>): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const el = draft.scenes.find((item) => item.id === draft.activeSceneId)?.elements.find((item) => item.id === id)
      if (!el || el.kind !== 'character') return
      if (patch.catalogId?.trim()) delete el.assetId
      if (patch.assetId?.trim()) delete el.catalogId
      Object.assign(el, patch)
    })
  }

  function patchAnimalSelected(patch: Partial<StoryflowAnimalElement>): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const el = draft.scenes.find((item) => item.id === draft.activeSceneId)?.elements.find((item) => item.id === id)
      if (!el || el.kind !== 'animal') return
      if (patch.catalogId?.trim()) delete el.assetId
      if (patch.assetId?.trim()) delete el.catalogId
      Object.assign(el, patch)
    })
  }

  function ensureSoundFxList(draft: StoryflowDocument): StoryflowSoundFxClip[] {
    if (!draft.soundFxClips) draft.soundFxClips = []
    return draft.soundFxClips
  }

  function registerCatalogSfxMeta(catalogId: string, durationSec: number, fileUrl: string): void {
    if (!catalogId.trim()) return
    catalogSfxDurationById.value = {
      ...catalogSfxDurationById.value,
      [catalogId]: Math.max(0, durationSec),
    }
    if (fileUrl.trim()) {
      catalogSfxUrlById.value = { ...catalogSfxUrlById.value, [catalogId]: fileUrl.trim() }
    }
  }

  function appendSoundFxClip(clip: StoryflowSoundFxClip): void {
    edit((draft) => {
      const list = ensureSoundFxList(draft)
      if (list.length >= STORYFLOW_MAX_SOUND_FX_CLIPS) return
      list.push(clip)
      list.sort((a, b) => a.startOffsetSec - b.startOffsetSec || a.id.localeCompare(b.id))
    })
    selectedSoundFxClipId.value = clip.id
    selectedElementId.value = null
  }

  function addSoundFxFromCatalog(
    catalogId: string,
    label: string,
    durationSec: number,
    fileUrl: string,
    volume: number,
  ): void {
    registerCatalogSfxMeta(catalogId, durationSec, fileUrl)
    const clip = defaultStoryflowSoundFxClip(catalogId, 'catalog')
    clip.label = label.slice(0, 80) || clip.label
    clip.volume = volume
    appendSoundFxClip(clip)
  }

  async function addSoundFxFromUpload(file: File): Promise<void> {
    try {
      const record = await audioAssetStore.storeAudioBlob(file, file.name, doc.value.id, 'imported')
      if (!projectAudioAssets.value.some((item) => item.id === record.id)) {
        projectAudioAssets.value = [...projectAudioAssets.value, record]
      }
      const previewUrl = await audioAssetStore.getAudioAssetObjectUrl(record.id)
      if (previewUrl) audioUrls.value = { ...audioUrls.value, [record.id]: previewUrl }
      const clip = defaultStoryflowSoundFxClip(undefined, 'upload')
      clip.assetId = record.id
      clip.label = record.name.slice(0, 80)
      appendSoundFxClip(clip)
      await saveNow()
      platform.toast(msg('storyflow.soundFx.saved'), 'success')
    } catch (error) {
      platform.toast(error instanceof Error ? error.message : msg('storyflow.assets.uploadFailed'), 'error')
    }
  }

  function updateSoundFxClipSettings(clipId: string, patch: Partial<StoryflowSoundFxClip>): void {
    edit((draft) => {
      const list = ensureSoundFxList(draft)
      const clip = list.find((item) => item.id === clipId)
      if (!clip) return
      const assetDur = soundFxAssetDurationSec({ ...clip, ...patch })
      const next = sanitizeStoryflowSoundFxClip({ ...clip, ...patch }, assetDur)
      const index = list.findIndex((item) => item.id === clipId)
      list[index] = next
      list.sort((a, b) => a.startOffsetSec - b.startOffsetSec || a.id.localeCompare(b.id))
    })
  }

  function duplicateSoundFxClip(clipId: string): void {
    edit((draft) => {
      const list = ensureSoundFxList(draft)
      if (list.length >= STORYFLOW_MAX_SOUND_FX_CLIPS) return
      const source = list.find((item) => item.id === clipId)
      if (!source) return
      const copy: StoryflowSoundFxClip = {
        ...JSON.parse(JSON.stringify(source)),
        id: crypto.randomUUID(),
        startOffsetSec: source.startOffsetSec + 0.25,
      }
      list.push(copy)
      list.sort((a, b) => a.startOffsetSec - b.startOffsetSec || a.id.localeCompare(b.id))
      selectedSoundFxClipId.value = copy.id
    })
  }

  async function deleteSoundFxClip(clipId: string): Promise<void> {
    if (!(await confirmMessage('storyflow.soundFx.deleteConfirm', true))) return
    edit((draft) => {
      if (!draft.soundFxClips) return
      draft.soundFxClips = draft.soundFxClips.filter((item) => item.id !== clipId)
    })
    if (selectedSoundFxClipId.value === clipId) selectedSoundFxClipId.value = null
  }

  function soundFxClipPreviewUrl(clip: StoryflowSoundFxClip): string | null {
    if (clip.source === 'catalog' && clip.catalogId) {
      return catalogSfxUrlById.value[clip.catalogId] ?? storyflowCatalogSoundFxFilePath(clip.catalogId)
    }
    if (clip.source === 'upload' && clip.assetId) return audioUrls.value[clip.assetId] ?? null
    return null
  }

  function addText(): void {
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const el = createDefaultTextElement(s, draft.export.width, draft.export.height)
      addElement(s, el)
      newId = el.id
    })
    if (newId) selectedElementId.value = newId
  }

  function addShape(shapeKind: StoryflowShapeKind): void {
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const el = createDefaultShapeElement(s, shapeKind, draft.export.width, draft.export.height)
      addElement(s, el)
      newId = el.id
    })
    if (newId) selectedElementId.value = newId
  }

  function addImageFromAsset(asset: StoredImageAsset): void {
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const el = createImageElement(s, asset.id, asset.width, asset.height, draft.export.width, draft.export.height)
      if (!el) return
      addElement(s, el)
      newId = el.id
    })
    if (newId) selectedElementId.value = newId
  }

  function addVideoFromAsset(asset: StoredImageAsset): void {
    let newId: string | null = null
    const durationSec = asset.durationSec && asset.durationSec > 0 ? asset.durationSec : 1
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const el = createVideoElement(
        s,
        asset.id,
        asset.width,
        asset.height,
        durationSec,
        draft.export.width,
        draft.export.height,
      )
      if (!el) return
      addElement(s, el)
      newId = el.id
    })
    if (newId) selectedElementId.value = newId
  }

  function addAssetToScene(asset: StoredImageAsset): void {
    if (assetStore.isVideoAsset(asset)) addVideoFromAsset(asset)
    else addImageFromAsset(asset)
  }

  async function uploadAsset(file: File, options?: { addToScene?: boolean }): Promise<void> {
    const addToScene = options?.addToScene ?? true
    try {
      const record = assetStore.isVideoUpload(file)
        ? await assetStore.storeVideoBlob(file, file.name, doc.value.id)
        : await assetStore.storeImageBlob(file, file.name, doc.value.id)
      await refreshProjectAssets()
      if (addToScene) addAssetToScene(record)
      platform.toast(`${record.name} uploaded`, 'success')
    } catch (error) {
      platform.toast(error instanceof Error ? error.message : 'Upload failed', 'error')
    }
  }

  function registerBackgroundAssetId(draft: StoryflowDocument, assetId: string): void {
    const ids = draft.backgroundAssetIds ?? []
    if (!ids.includes(assetId)) draft.backgroundAssetIds = [...ids, assetId]
  }

  function setActiveSceneBackgroundAsset(assetId: string): void {
    selectedElementId.value = null
    edit((draft) => {
      const scene = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!scene) return
      registerBackgroundAssetId(draft, assetId)
      scene.backgroundAssetId = assetId
    })
  }

  function clearActiveSceneBackground(): void {
    edit((draft) => {
      const scene = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!scene?.backgroundAssetId) return
      delete scene.backgroundAssetId
    })
  }

  function setActiveSceneBackgroundColor(color: string): void {
    edit((draft) => {
      const scene = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!scene) return
      scene.backgroundColor = color
    })
  }

  async function uploadBackgroundAsset(file: File): Promise<StoredImageAsset | null> {
    try {
      const record = await assetStore.storeImageBlob(file, file.name, doc.value.id)
      setActiveSceneBackgroundAsset(record.id)
      await refreshProjectAssets()
      platform.toast(`${record.name} uploaded`, 'success')
      return record
    } catch (error) {
      platform.toast(error instanceof Error ? error.message : 'Upload failed', 'error')
      return null
    }
  }

  const MIN_ELEMENT_TIMELINE_DURATION_SEC = 0.1

  function updateElementTiming(
    sceneId: string,
    elementId: string,
    patch: { startTime?: number; endTime?: number },
  ): void {
    edit((draft) => {
      const scene = draft.scenes.find((item) => item.id === sceneId)
      const el = scene?.elements.find((item) => item.id === elementId)
      if (!scene || !el) return
      const minDur = MIN_ELEMENT_TIMELINE_DURATION_SEC
      let start = patch.startTime ?? el.startTime
      let end = patch.endTime ?? el.endTime
      start = Math.max(0, Math.min(start, scene.durationSec - minDur))
      end = Math.max(start + minDur, Math.min(end, scene.durationSec))
      if (el.kind === 'video') {
        end = Math.min(end, videoElementClipEndTime(scene.durationSec, el.sourceDurationSec, start))
      }
      el.startTime = Math.round(start * 100) / 100
      el.endTime = Math.round(end * 100) / 100
      el.animation = sanitizeAnimation(el.animation, scene.durationSec, el.startTime, el.endTime)
    })
  }

  function updateSelectedElementTiming(patch: { startTime?: number; endTime?: number }): void {
    const id = selectedElementId.value
    if (!id) return
    updateElementTiming(doc.value.activeSceneId, id, patch)
  }

  function patchSelectedElement(patch: Partial<StoryflowElement>): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const el = s.elements.find((item) => item.id === id)
      if (!el) return
      Object.assign(el, patch)
      if (
        patch.x !== undefined ||
        patch.y !== undefined ||
        patch.width !== undefined ||
        patch.height !== undefined ||
        patch.rotation !== undefined ||
        patch.opacity !== undefined
      ) {
        updateElementGeometry(s, id, patch, draft.export.width, draft.export.height)
      }
    })
  }

  function patchTextSelected(patch: Partial<StoryflowTextElement>): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      const el = s?.elements.find((item) => item.id === id)
      if (!el || el.kind !== 'text') return
      Object.assign(el, patch)
    })
  }

  function deleteSelected(): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (s) deleteElement(s, id)
    })
    selectedElementId.value = null
  }

  function duplicateSelected(): void {
    const id = selectedElementId.value
    if (!id) return
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const copy = duplicateElement(s, id)
      if (copy) newId = copy.id
    })
    if (newId) selectedElementId.value = newId
  }

  function layerSelected(direction: 'up' | 'down'): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (s) moveElementLayer(s, id, direction)
    })
  }

  function alignSelectedHorizontal(): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const el = draft.scenes.find((item) => item.id === draft.activeSceneId)?.elements.find((item) => item.id === id)
      if (!el) return
      el.x = alignElementCenterHorizontal(el.width, draft.export.width)
    })
  }

  function alignSelectedVertical(): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const el = draft.scenes.find((item) => item.id === draft.activeSceneId)?.elements.find((item) => item.id === id)
      if (!el) return
      el.y = alignElementCenterVertical(el.height, draft.export.height)
    })
  }

  function patchShapeSelected(patch: Partial<{ fill: string; stroke: string; strokeWidth: number }>): void {
    const id = selectedElementId.value
    if (!id) return
    edit((draft) => {
      const el = draft.scenes.find((item) => item.id === draft.activeSceneId)?.elements.find((item) => item.id === id)
      if (!el || el.kind !== 'shape') return
      Object.assign(el, patch)
    })
  }

  function updateElementFromCanvas(
    elementId: string,
    patch: Partial<Pick<StoryflowElement, 'x' | 'y' | 'width' | 'height' | 'rotation'>>,
  ): void {
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (s) updateElementGeometry(s, elementId, patch, draft.export.width, draft.export.height)
    })
  }

  function nextNarrationTimelineStartSec(): number {
    let maxEnd = 0
    for (const clip of doc.value.narrationClips ?? []) {
      const asset = projectAudioAssets.value.find((item) => item.id === clip.assetId)
      const trimmed = effectiveTrimDurationSec(clip.trim, asset?.durationSec ?? 0)
      maxEnd = Math.max(maxEnd, clip.startOffsetSec + trimmed)
    }
    return maxEnd
  }

  function appendNarrationClip(track: StoryflowNarrationClip): void {
    edit((draft) => {
      if (!draft.narrationClips) draft.narrationClips = []
      draft.narrationClips.push(track)
      draft.narrationClips = narrationClipsSorted(draft.narrationClips)
    })
  }

  function focusNarrationClip(clipId: string): void {
    focusedSceneVoiceoverId.value = clipId
  }

  function patchContinuousVoiceover(binding: StoryflowContinuousVoiceover | null): void {
    edit((draft) => {
      draft.continuousVoiceover = binding
    })
  }

  async function persistNarrationAudioBlob(
    blob: Blob,
    name: string,
    source: 'recorded' | 'imported',
    mime?: string,
    durationHintSec?: number,
    timelineStartSec?: number,
  ): Promise<boolean> {
    try {
      const record = await audioAssetStore.storeAudioBlob(
        blob,
        name,
        doc.value.id,
        source,
        mime,
        durationHintSec,
      )
      if (!projectAudioAssets.value.some((item) => item.id === record.id)) {
        projectAudioAssets.value = [...projectAudioAssets.value, record]
      }
      const previewUrl = await audioAssetStore.getAudioAssetObjectUrl(record.id)
      if (previewUrl) {
        audioUrls.value = { ...audioUrls.value, [record.id]: previewUrl }
      }
      const startOffsetSec =
        source === 'recorded' && timelineStartSec != null ? timelineStartSec : nextNarrationTimelineStartSec()
      const durationSec =
        record.durationSec > 0 ? record.durationSec : Math.max(0, durationHintSec ?? 0)
      const track = sanitizeSceneVoiceover(createNarrationClip(record.id, source, startOffsetSec), durationSec)
      appendNarrationClip(track)
      focusedSceneVoiceoverId.value = track.id
      await saveNow()
      platform.toast(msg('storyflow.voiceover.saved'), 'success')
      return true
    } catch (error) {
      platform.toast(error instanceof Error ? error.message : msg('storyflow.voiceover.saveFailed'), 'error')
      return false
    }
  }

  function updateNarrationClipSettings(clipId: string, patch: Partial<StoryflowVoiceoverBinding>): void {
    edit((draft) => {
      if (!draft.narrationClips) draft.narrationClips = []
      const vo = draft.narrationClips.find((item) => item.id === clipId)
      if (!vo) return
      const asset = projectAudioAssets.value.find((item) => item.id === vo.assetId)
      const duration = asset?.durationSec ?? 0
      const next = sanitizeSceneVoiceover({ ...vo, ...patch }, duration)
      const index = draft.narrationClips.findIndex((item) => item.id === clipId)
      if (index >= 0) draft.narrationClips[index] = next
      draft.narrationClips = narrationClipsSorted(draft.narrationClips)
    })
  }

  function updateContinuousVoiceoverSettings(patch: Partial<StoryflowContinuousVoiceover>): void {
    edit((draft) => {
      if (!draft.continuousVoiceover) return
      const asset = projectAudioAssets.value.find((item) => item.id === draft.continuousVoiceover!.assetId)
      const duration = asset?.durationSec ?? 0
      draft.continuousVoiceover = {
        ...sanitizeVoiceoverBinding({ ...draft.continuousVoiceover, ...patch }, duration),
        enabled: patch.enabled ?? draft.continuousVoiceover.enabled,
      }
    })
  }

  async function clearNarrationClip(clipId: string): Promise<void> {
    if (!(await confirmMessage('storyflow.voiceover.deleteConfirm', true))) return
    edit((draft) => {
      if (!draft.narrationClips) return
      draft.narrationClips = draft.narrationClips.filter((item) => item.id !== clipId)
    })
    if (focusedSceneVoiceoverId.value === clipId) {
      focusedSceneVoiceoverId.value = null
    }
  }

  function clearAllNarrationClips(): void {
    edit((draft) => {
      draft.narrationClips = []
    })
    focusedSceneVoiceoverId.value = null
  }

  async function clearContinuousVoiceover(): Promise<void> {
    if (!(await confirmMessage('storyflow.voiceover.deleteConfirm', true))) return
    patchContinuousVoiceover(null)
  }

  function patchBackgroundMusic(music: StoryflowBackgroundMusic | null): void {
    edit((draft) => {
      draft.backgroundMusic = music
    })
  }

  async function persistBackgroundMusicBlob(
    blob: Blob,
    name: string,
    source: 'recorded' | 'imported',
    mime?: string,
  ): Promise<void> {
    try {
      if (doc.value.backgroundMusic?.assetId && !(await confirmMessage('storyflow.music.replaceConfirm'))) return
      const record = await audioAssetStore.storeAudioBlob(blob, name, doc.value.id, source, mime)
      const base = sanitizeBackgroundMusic(defaultBackgroundMusic(record.id, source, name), record.durationSec)
      patchBackgroundMusic(base)
      await saveNow()
      platform.toast(msg('storyflow.music.saved'), 'success')
    } catch (error) {
      platform.toast(error instanceof Error ? error.message : msg('storyflow.voiceover.saveFailed'), 'error')
    }
  }

  function updateBackgroundMusicSettings(patch: Partial<StoryflowBackgroundMusic>): void {
    edit((draft) => {
      if (!draft.backgroundMusic) return
      const asset = projectAudioAssets.value.find((item) => item.id === draft.backgroundMusic!.assetId)
      draft.backgroundMusic = sanitizeBackgroundMusic({ ...draft.backgroundMusic, ...patch }, asset?.durationSec ?? 0)
    })
  }

  async function clearBackgroundMusic(): Promise<void> {
    if (!(await confirmMessage('storyflow.music.deleteConfirm', true))) return
    patchBackgroundMusic(null)
  }

  function updateNarrationClipOffset(clipId: string, startOffsetSec: number): void {
    updateNarrationClipSettings(clipId, { startOffsetSec })
  }

  function seekToPreviousScene(): void {
    const index = doc.value.scenes.findIndex((item) => item.id === doc.value.activeSceneId)
    if (index <= 0) return
    const prev = doc.value.scenes[index - 1]!
    void setActiveScene(prev.id, { seek: 'start' })
  }

  function seekToNextScene(): void {
    const index = doc.value.scenes.findIndex((item) => item.id === doc.value.activeSceneId)
    if (index < 0 || index >= doc.value.scenes.length - 1) return
    const next = doc.value.scenes[index + 1]!
    void setActiveScene(next.id, { seek: 'start' })
  }

  function audioAssetForId(assetId: string | null | undefined): StoredStoryflowAudioAsset | null {
    if (!assetId) return null
    return projectAudioAssets.value.find((item) => item.id === assetId) ?? null
  }

  return {
    doc,
    hydrated,
    scene,
    narrationClips,
    sceneSegments,
    totalDurationSec,
    activeSceneSegment,
    sceneLocalTimeSec,
    blendSceneLocalTimeSec,
    playbackPlaying,
    transitionState,
    timelineAudioClips,
    selectedElementId,
    selectedElement,
    projectAssets,
    projectBackgroundAssets,
    projectMediaAssets,
    projectAudioAssets,
    assetUrls,
    audioUrls,
    voiceoverSessionActive,
    focusedSceneVoiceoverId,
    init,
    setName,
    setExportAspectRatio,
    setExportResolution,
    hasProjectContent,
    newProject,
    setActiveScene,
    seekSceneLocal,
    addNewScene,
    duplicateSceneById,
    deleteSceneById,
    reorderSceneList,
    setActiveSceneDuration,
    setSceneDurationById,
    renameScene,
    selectElement,
    addText,
    addShape,
    addImageFromAsset,
    addVideoFromAsset,
    addAssetToScene,
    uploadAsset,
    uploadBackgroundAsset,
    setActiveSceneBackgroundAsset,
    setActiveSceneBackgroundColor,
    clearActiveSceneBackground,
    patchSelectedElement,
    patchTextSelected,
    deleteSelected,
    duplicateSelected,
    layerSelected,
    alignSelectedHorizontal,
    alignSelectedVertical,
    patchShapeSelected,
    updateElementFromCanvas,
    updateElementTiming,
    updateSelectedElementTiming,
    patchAnimationSelected,
    previewSelectedElement,
    animationHoverPreview,
    previewAnimationPresetHover,
    clearAnimationPresetHover,
    textAnimationLivePreview,
    previewTextAnimationSettings,
    clearTextAnimationLivePreview,
    applyAnimationPresetSelected,
    playback,
    flushSave: saveNow,
    setVoiceoverSessionActive,
    patchContinuousVoiceover,
    focusNarrationClip,
    persistNarrationAudioBlob,
    updateNarrationClipSettings,
    updateContinuousVoiceoverSettings,
    clearNarrationClip,
    clearAllNarrationClips,
    clearContinuousVoiceover,
    audioAssetForId,
    patchSceneTransition,
    patchBackgroundMusic,
    persistBackgroundMusicBlob,
    updateBackgroundMusicSettings,
    clearBackgroundMusic,
    updateNarrationClipOffset,
    seekToPreviousScene,
    seekToNextScene,
    addIcon,
    addChart,
    addEffect,
    addCharacter,
    addAnimal,
    addCharacterFromUpload,
    addAnimalFromUpload,
    patchIconSelected,
    patchChartSelected,
    patchEffectSelected,
    applyEffectKindPreset,
    regenerateEffectPattern,
    patchCharacterSelected,
    patchAnimalSelected,
    selectedSoundFxClipId,
    selectedSoundFxClip,
    soundFxTimelineClips,
    selectSoundFxClip,
    addSoundFxFromCatalog,
    addSoundFxFromUpload,
    updateSoundFxClipSettings,
    duplicateSoundFxClip,
    deleteSoundFxClip,
    soundFxClipPreviewUrl,
    registerCatalogSfxMeta,
    catalogSfxDurationById,
    catalogSfxUrlById,
  }
})