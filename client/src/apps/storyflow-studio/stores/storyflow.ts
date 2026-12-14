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
} from '@shared/storyflowProject'
import { sanitizeAnimation, type ElementAnimationConfig, type ElementAnimationSlot } from '@shared/storyflowAnimation'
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
import { usePlatformStore } from '../../../stores/platform'
import { useGlobalSettingsStore } from '../../../stores/globalSettings'
import {
  audioAssetIdsInDocument,
  createSceneVoiceover,
  ensureSceneVoiceovers,
  defaultBackgroundMusic,
  effectiveTrimDurationSec,
  sanitizeBackgroundMusic,
  sanitizeSceneVoiceover,
  sanitizeVoiceoverBinding,
  type StoryflowBackgroundMusic,
  type StoryflowContinuousVoiceover,
  type StoryflowSceneVoiceover,
} from '@shared/storyflowVoiceover'
import { sceneTransitionAt } from '@shared/storyflowTransition'
import { storyflowTimelineAudioClips } from '@shared/storyflowAudioTimeline'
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
  const projectAssets = ref<StoredImageAsset[]>([])
  const projectAudioAssets = ref<StoredStoryflowAudioAsset[]>([])
  const assetUrls = ref<Record<string, string>>({})
  const audioUrls = ref<Record<string, string>>({})
  const voiceoverSessionActive = ref(false)
  const focusedSceneVoiceoverId = ref<string | null>(null)
  let savedAssetIds: string[] = []
  let savedAudioAssetIds: string[] = []
  let saveTimer = 0
  let saveInFlight: Promise<void> | null = null
  let initPromise: Promise<void> | null = null
  let applyingProject = false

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
  )

  const transitionState = computed(() =>
    sceneTransitionAt(playback.timeSec.value, sceneSegments.value, doc.value.scenes),
  )

  const sceneLocalTimeSec = computed(() => transitionState.value?.primaryLocalTimeSec ?? 0)

  const blendSceneLocalTimeSec = computed(() => transitionState.value?.blendLocalTimeSec ?? 0)

  const timelineAudioClips = computed(() =>
    storyflowTimelineAudioClips(
      doc.value,
      projectAudioAssets.value.map((item) => ({ id: item.id, durationSec: item.durationSec })),
    ),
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
    if (hasProjectContent() && !window.confirm(msg('storyflow.newProjectConfirm'))) return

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

  function setVoiceoverSessionActive(active: boolean): void {
    voiceoverSessionActive.value = active
  }

  function canLeaveVoiceoverSession(): boolean {
    if (!voiceoverSessionActive.value) return true
    return window.confirm(msg('storyflow.voiceover.leaveWhileRecording'))
  }

  function setActiveScene(sceneId: string, options?: { seek?: 'start' | 'keep'; skipVoiceoverGuard?: boolean }): void {
    if (
      !options?.skipVoiceoverGuard &&
      sceneId !== doc.value.activeSceneId &&
      !canLeaveVoiceoverSession()
    ) {
      return
    }
    if (sceneId !== doc.value.activeSceneId) setVoiceoverSessionActive(false)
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

  function setSceneDurationById(
    sceneId: string,
    durationSec: number,
    options?: { confirmTrim?: boolean },
  ): void {
    const sceneRow = doc.value.scenes.find((item) => item.id === sceneId)
    if (!sceneRow) return
    const confirmTrim = options?.confirmTrim ?? true
    if (confirmTrim) {
      const conflicts = sceneDurationConflicts(sceneRow, durationSec)
      if (conflicts.length > 0) {
        const ok = window.confirm(msg('storyflow.scenes.durationTrimWarning'))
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
    setSceneDurationById(doc.value.activeSceneId, durationSec)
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
    animationHoverNonce += 1
    animationHoverPreview.value = { elementId: id, presetId, kind, nonce: animationHoverNonce }
  }

  function clearAnimationPresetHover(): void {
    animationHoverPreview.value = null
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
    selectedElementId.value = elementId
  }

  function addText(): void {
    let newId: string | null = null
    edit((draft) => {
      const s = draft.scenes.find((item) => item.id === draft.activeSceneId)
      if (!s) return
      const el = createDefaultTextElement(s)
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
      const el = createDefaultShapeElement(s, shapeKind)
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
      const el = createImageElement(s, asset.id, asset.width, asset.height)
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
      const el = createVideoElement(s, asset.id, asset.width, asset.height, durationSec)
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

  async function uploadAsset(file: File): Promise<void> {
    try {
      const record = file.type.startsWith('video/')
        ? await assetStore.storeVideoBlob(file, file.name, doc.value.id)
        : await assetStore.storeImageBlob(file, file.name, doc.value.id)
      await refreshProjectAssets()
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
        updateElementGeometry(s, id, patch)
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
      if (s) updateElementGeometry(s, elementId, patch)
    })
  }

  function nextSceneVoiceoverStartOffset(scene: StoryflowScene): number {
    ensureSceneVoiceovers(scene.id, scene)
    let maxEnd = 0
    for (const vo of scene.voiceovers) {
      const asset = projectAudioAssets.value.find((item) => item.id === vo.assetId)
      const trimmed = effectiveTrimDurationSec(vo.trim, asset?.durationSec ?? 0)
      maxEnd = Math.max(maxEnd, vo.startOffsetSec + trimmed)
    }
    return Math.min(maxEnd, scene.durationSec)
  }

  function appendSceneVoiceover(sceneId: string, track: StoryflowSceneVoiceover): void {
    edit((draft) => {
      const target = draft.scenes.find((item) => item.id === sceneId)
      if (!target) return
      ensureSceneVoiceovers(target.id, target)
      target.voiceovers.push(track)
    })
  }

  function focusSceneVoiceover(sceneId: string, voiceoverId: string): void {
    focusedSceneVoiceoverId.value = voiceoverId
    setActiveScene(sceneId, { seek: 'keep' })
  }

  function patchContinuousVoiceover(binding: StoryflowContinuousVoiceover | null): void {
    edit((draft) => {
      draft.continuousVoiceover = binding
    })
  }

  async function persistAudioBlobForScene(
    sceneId: string,
    blob: Blob,
    name: string,
    source: 'recorded' | 'imported',
    mime?: string,
    _replace = false,
    durationHintSec?: number,
    recordedStartOffsetSec?: number,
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
      const sceneRow = doc.value.scenes.find((item) => item.id === sceneId)
      if (sceneRow) ensureSceneVoiceovers(sceneRow.id, sceneRow)
      const startOffsetSec =
        source === 'recorded' && recordedStartOffsetSec != null
          ? recordedStartOffsetSec
          : sceneRow
            ? nextSceneVoiceoverStartOffset(sceneRow)
            : 0
      const durationSec =
        record.durationSec > 0 ? record.durationSec : Math.max(0, durationHintSec ?? 0)
      const track = sanitizeSceneVoiceover(
        createSceneVoiceover(record.id, source, startOffsetSec),
        durationSec,
      )
      appendSceneVoiceover(sceneId, track)
      focusedSceneVoiceoverId.value = track.id
      await saveNow()
      platform.toast(msg('storyflow.voiceover.saved'), 'success')
      return true
    } catch (error) {
      platform.toast(error instanceof Error ? error.message : msg('storyflow.voiceover.saveFailed'), 'error')
      return false
    }
  }

  function updateSceneVoiceoverSettings(
    sceneId: string,
    voiceoverId: string,
    patch: Partial<StoryflowVoiceoverBinding>,
  ): void {
    edit((draft) => {
      const target = draft.scenes.find((item) => item.id === sceneId)
      if (!target) return
      ensureSceneVoiceovers(target.id, target)
      const vo = target.voiceovers.find((item) => item.id === voiceoverId)
      if (!vo) return
      const asset = projectAudioAssets.value.find((item) => item.id === vo.assetId)
      const duration = asset?.durationSec ?? 0
      const next = sanitizeSceneVoiceover({ ...vo, ...patch }, duration)
      const index = target.voiceovers.findIndex((item) => item.id === voiceoverId)
      if (index >= 0) target.voiceovers[index] = next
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

  function clearSceneVoiceover(sceneId: string, voiceoverId: string): void {
    if (!window.confirm(msg('storyflow.voiceover.deleteConfirm'))) return
    edit((draft) => {
      const target = draft.scenes.find((item) => item.id === sceneId)
      if (!target) return
      ensureSceneVoiceovers(target.id, target)
      target.voiceovers = target.voiceovers.filter((item) => item.id !== voiceoverId)
    })
    if (focusedSceneVoiceoverId.value === voiceoverId) {
      focusedSceneVoiceoverId.value = null
    }
  }

  function clearAllSceneVoiceovers(sceneId: string): void {
    edit((draft) => {
      const target = draft.scenes.find((item) => item.id === sceneId)
      if (!target) return
      ensureSceneVoiceovers(target.id, target)
      target.voiceovers = []
    })
    focusedSceneVoiceoverId.value = null
  }

  function clearContinuousVoiceover(): void {
    if (!window.confirm(msg('storyflow.voiceover.deleteConfirm'))) return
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
      if (doc.value.backgroundMusic?.assetId && !window.confirm(msg('storyflow.music.replaceConfirm'))) return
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

  function clearBackgroundMusic(): void {
    if (!window.confirm(msg('storyflow.music.deleteConfirm'))) return
    patchBackgroundMusic(null)
  }

  function updateSceneVoiceoverOffset(sceneId: string, voiceoverId: string, startOffsetSec: number): void {
    updateSceneVoiceoverSettings(sceneId, voiceoverId, { startOffsetSec })
  }

  function seekToPreviousScene(): void {
    const index = doc.value.scenes.findIndex((item) => item.id === doc.value.activeSceneId)
    if (index <= 0) return
    const prev = doc.value.scenes[index - 1]!
    setActiveScene(prev.id, { seek: 'start' })
  }

  function seekToNextScene(): void {
    const index = doc.value.scenes.findIndex((item) => item.id === doc.value.activeSceneId)
    if (index < 0 || index >= doc.value.scenes.length - 1) return
    const next = doc.value.scenes[index + 1]!
    setActiveScene(next.id, { seek: 'start' })
  }

  function audioAssetForId(assetId: string | null | undefined): StoredStoryflowAudioAsset | null {
    if (!assetId) return null
    return projectAudioAssets.value.find((item) => item.id === assetId) ?? null
  }

  return {
    doc,
    hydrated,
    scene,
    sceneSegments,
    totalDurationSec,
    activeSceneSegment,
    sceneLocalTimeSec,
    blendSceneLocalTimeSec,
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
    applyAnimationPresetSelected,
    playback,
    flushSave: saveNow,
    setVoiceoverSessionActive,
    patchContinuousVoiceover,
    focusSceneVoiceover,
    persistAudioBlobForScene,
    updateSceneVoiceoverSettings,
    updateContinuousVoiceoverSettings,
    clearSceneVoiceover,
    clearAllSceneVoiceovers,
    clearContinuousVoiceover,
    audioAssetForId,
    patchSceneTransition,
    patchBackgroundMusic,
    persistBackgroundMusicBlob,
    updateBackgroundMusicSettings,
    clearBackgroundMusic,
    updateSceneVoiceoverOffset,
    seekToPreviousScene,
    seekToNextScene,
  }
})