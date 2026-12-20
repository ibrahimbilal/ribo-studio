import { aspectRatio, clampComposition, compositionForFit, compositionForImageUpload, cropForAspect, defaultComposition, placementForFit, type CropAspect, type ScreensaverComposition } from '@shared/screensaverComposition'
import { FRAME_FILE_LIMIT, isBuiltinFrameId } from '@shared/screensaverFrames'
import {
  DEFAULT_CFR_FPS,
  DEFAULT_DURATION_PRESET_KEY,
  DEFAULT_DURATION_SECONDS,
  DEFAULT_SCREENSAVER_CFR_QUALITY,
  DEFAULT_SCREENSAVER_OUTPUT,
  DEFAULT_SCREENSAVER_RENDER_MODE,
  DURATION_PRESETS,
  estimateOutputBytes,
  MAX_DURATION_SECONDS,
  MIN_DURATION_SECONDS,
  profileFps,
  SCREENSAVER_CFR_FPS,
  SCREENSAVER_CFR_QUALITY_PRESETS,
  SCREENSAVER_FPS,
  SCREENSAVER_OUTPUTS,
  SCREENSAVER_PROFILES,
  SCREENSAVER_RENDER_MODES,
  type EncoderChoice,
  type ScreensaverAudioMode,
  type ScreensaverCfrQuality,
  type ScreensaverFit,
  type ScreensaverLoop,
  type ScreensaverMode,
  type ScreensaverProfile,
  type ScreensaverRenderMode,
} from '@shared/screensaver'
import {
  activeSoundEffectItemsForMix,
  collectSoundEffectAssetIds,
  DEFAULT_SCREENSAVER_SOUND_EFFECTS,
  normalizeScreensaverSoundEffects,
  type ScreensaverSoundEffectItem,
  type ScreensaverSoundEffects,
} from '@shared/screensaverSoundEffects'
import {
  canAddSoundEffectLayer,
  createEmptySoundEffectRuntime,
  duplicateAssetId,
  newSoundEffectItem,
  primarySoundEffectLabel,
  runtimeForItems,
  soundEffectExportBlocker,
  type SoundEffectEntryRuntime,
} from '../lib/soundEffectLayerRuntime'
import {
  defaultSubscribeAnimation,
  sanitizeSubscribeAnimation,
  SUBSCRIBE_ANIMATION_UPLOAD_BUDGET_BYTES,
  validateSubscribeAnimation,
  type SubscribeAnimationSettings,
} from '@shared/screensaverSubscribeAnimation'
import {
  applyChannelPreferenceToSettings,
  defaultSubscribeAnimationWithPreference,
  getSelectedSubscribeChannelId,
  listSubscribeChannelPreferences,
  mergeSubscribeChannelsFromServer,
  onSubscribeChannelsChanged,
  readSubscribeChannelPreference,
  rememberSubscribeChannelFromSettings,
  selectSubscribeChannelPreference,
  type SubscribeChannelPreference,
} from '../lib/subscribeAnimation/subscribeAnimationChannelPreference'
import { registerSubscribeChannelFromYoutubeUrl } from '../lib/subscribeAnimation/registerSubscribeChannelFromYoutubeUrl'
import type { SubscribeAnimationCachePrepStatus } from '@shared/subscribeAnimationCache'
import { isDynamicSubscribeAnimationStyle } from '@shared/subscribeAnimationTemplates'
import { defineStore } from 'pinia'
import { storeToRefs } from 'pinia'
import { computed, ref, toRaw, watch } from 'vue'
import { loadSettingsTab, saveSettingsTab } from '../../../lib/settingsTabMemory'
import * as api from '../../../lib/api'
import { studioConfirm } from '../../../lib/studioAlert'
import * as idb from '../../../lib/idb'
import { titleFromFileName } from '../../../lib/format'
import {
  readImageFile,
  readVideoFile,
  validateImageFile,
  validateScreensaverAudioFile,
  validateScreensaverVideoFile,
} from '../../../lib/media'
import type { ScreensaverAudioAvailability } from '@shared/screensaverAudio'
import { SCREENSAVER_AUDIO_MAX_BYTES } from '@shared/screensaverAudio'
import { idleExport, isActiveExportPhase, pickDisplayExportState } from '../../../lib/exportState'
import { useManagedExportJobs } from '../../../lib/managedExportJobs'
import { pageWasReloaded } from '../../../lib/pageNavigation'
import { buildExportDownloadName } from '../../../lib/exportFilename'
import { triggerBlobDownload, triggerDownload } from '../../../lib/triggerDownload'
import { buildStoredZipBlob } from '../../../lib/storedZip'
import { uniqueZipEntryNames } from '../../../lib/uniqueZipEntryNames'
import { usePlatformStore } from '../../../stores/platform'
import type { ExportState } from '../../../types'
import {
  consumePendingScreensaverProject,
  markScreensaverProjectsReady,
  onScreensaverProjectOpen,
  onScreensaverRender,
  peekScreensaverRenderEvents,
  takePendingScreensaverProject,
} from '../lib/screensaverProjectEvents'
import * as projectLibrary from '../lib/screensaverProjectLibrary'
import {
  applyExportToRender,
  bindRenderTrack,
  draftRender,
  isLiveRenderStatus,
  mediaCountLabel,
  type ScreensaverRenderEvent,
  type ScreensaverRenderState,
} from '../lib/screensaverProjectModel'
import { composeExportPng } from '../lib/exportComposeWorker'
import { resolveBuiltinFrameUrl } from '../lib/defaultFrames'
import { frameImageUrl } from '../lib/frameImageUrl'
import type { PreviewRendererMode } from '../lib/previewRendererPreference'
import type { ScreensaverRendererBackend } from '../lib/render/types'
import { translate } from '../../../i18n'
import { formatDurationLabelI18n } from '../../../lib/formatDurationLabelI18n'
import { useGlobalSettingsStore } from '../../../stores/globalSettings'
import { screensaverTranslate } from '../lib/screensaverI18n'
import { ensureServerUploadCleanupOnClose } from '../../../lib/serverUploadCleanup'
import { screensaverExportFingerprint } from '../../../lib/exportFingerprint'
import { submitScreensaverExport } from '../lib/screensaverExport'
import { screensaverPrepareUiProgress } from '../lib/screensaverPrepareProgress'
import { canDeleteAudioAsset, type AssignAudioAssetResult } from '../lib/screensaverAudioRefs'
import {
  clientQueuePosition,
  exportAllNotificationMessage,
  MAX_SCREENSAVER_EXPORT_JOBS,
  planExportAll,
  uniqueDownloadFilenames,
  type ExportAllCandidate,
  type ExportAllDecision,
} from '../lib/exportAllPlan'
import { subscribeAnimationOverlayOnOutput } from '../lib/subscribeAnimation/subscribeAnimationLayout'
import { preloadSubscribeChannelAvatar } from '../lib/subscribeAnimation/subscribeAnimationChannelAvatar'
import { SUBSCRIBE_ANIMATION_STATIC_CACHE_WIDTH } from '@shared/subscribeAnimationCache'
import {
  getOrRenderSubscribeAnimation,
  onSubscribeCacheStatusChange,
  prepareDefaultStaticAnimations,
  queueSubscribeAnimationPrepare,
  rebuildSubscribeAnimation,
  markSubscribeCacheReady,
  resolveCurrentSubscribeCacheKey,
  subscribeCacheStatus,
} from '../lib/subscribeAnimation/subscribeAnimationCachePrep'
import type { SavedScreensaverProject } from '../types'
import {
  applySettingsSnapshot,
  extractSettingsSnapshot,
  getCopiedProjectSettings,
  setCopiedProjectSettings,
} from '../lib/copyProjectSettings'
function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not read the image.'))
    image.src = url
  })
}

async function fileIsPng(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  return head.length >= 8 && head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47 && head[4] === 0x0d && head[5] === 0x0a && head[6] === 0x1a && head[7] === 0x0a
}

let sourceFile: File | null = null
let audioFile: File | null = null
let metaTimer = 0
let applyingProject = false
let libraryReady = false
let initPromise: Promise<void> | null = null
const exportFingerprints = new Map<string, string>()
const editStamps = new Map<string, string>()

function editStamp(project: SavedScreensaverProject): string {
  const { updatedAt: _updatedAt, serverId: _serverId, ...rest } = project
  return JSON.stringify(rest)
}

function newScreensaverId(): string {
  if (typeof crypto.randomUUID === 'function') {
    try {
      return crypto.randomUUID()
    } catch {
      // Non-secure contexts (some HTTP origins) reject randomUUID.
    }
  }
  return `ss-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
}

interface ScreensaverProjectSummary {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  thumbnail: string | null
  mediaKind: 'image' | 'video' | null
  fileName: string
  sourceWidth: number
  sourceHeight: number
  sourceDuration: number | null
  serverId: string | null
  durationSeconds: number
  outputWidth: number
  outputHeight: number
  frameId: string
  audioMode: ScreensaverAudioMode
  audioFileName: string | null
  audioAssetId: string | null
  soundEffectAssetId: string | null
  soundEffectsEnabled: boolean
  soundEffectLayerCount: number
  soundEffectFileName: string | null
  soundEffects?: ScreensaverSoundEffects
  soundEffectFileSize: number | null
  soundEffectDurationSec: number | null
  audioFileSize: number | null
  audioDurationSec: number | null
  configFingerprint: string
  render: ScreensaverRenderState
}

export type ScreensaverAudioCardStatus = ScreensaverAudioAvailability

/** Prefer server asset for large files; keep a local IDB copy when under this size. */
const AUDIO_IDB_CACHE_MAX_BYTES = 64 * 1024 * 1024

interface SourceUploadStatus {
  state: 'uploading' | 'ready' | 'error'
  progress: number
  error: string | null
  fileName: string
  fileSize: number
  width: number
  height: number
  duration: number | null
}

function projectNameFromFile(file: File): string {
  return (titleFromFileName(file.name) || 'Untitled screensaver').slice(0, 80)
}

type ScreensaverExportSnapshot = {
  filename: string
  mediaId: string
  mediaKind: 'image' | 'video'
  objectUrl: string | null
  outputWidth: number
  outputHeight: number
  composition: ScreensaverComposition
  frameId: ScreensaverComposition['frameId']
}

function defaultProject(): Omit<SavedScreensaverProject, 'version'> {
  const output = DEFAULT_SCREENSAVER_OUTPUT
  return {
    name: 'Untitled screensaver',
    mode: 'static',
    mediaKind: null,
    serverId: null,
    fileName: '',
    width: 0,
    height: 0,
    sourceDuration: null,
    hasAudio: false,
    thumbnail: null,
    outputWidth: output.width,
    outputHeight: output.height,
    fps: DEFAULT_CFR_FPS,
    durationSeconds: DEFAULT_DURATION_SECONDS,
    durationPresetKey: DEFAULT_DURATION_PRESET_KEY,
    fit: 'contain',
    loopType: 'hard',
    crossfadeSeconds: 1,
    audioMode: 'none',
    audioVolume: 1,
    audioFadeIn: 0,
    audioFadeOut: 0,
    loopAudio: true,
    backgroundColor: '#000000',
    audioFileName: null,
    audioAssetId: null,
    soundEffects: { ...DEFAULT_SCREENSAVER_SOUND_EFFECTS },
    audioFileSize: null,
    audioDurationSec: null,
    renderingMode: DEFAULT_SCREENSAVER_RENDER_MODE,
    cfrQuality: DEFAULT_SCREENSAVER_CFR_QUALITY,
    profile: 'balanced',
    encoder: 'cpu',
  }
}

function cloneComposition(value: ScreensaverComposition): ScreensaverComposition {
  return structuredClone(toRaw(value))
}

export const useScreensaverStore = defineStore('screensaver', () => {
  const platform = usePlatformStore()
  const { serverOnline } = storeToRefs(platform)
  const exportQueue = useManagedExportJobs()

  const hydrated = ref(false)
  const projectId = ref('')
  const createdAt = ref(0)
  const updatedAt = ref(0)
  const projectRender = ref<ScreensaverRenderState>(draftRender())
  const projects = ref<ScreensaverProjectSummary[]>([])
  const sourceIds = ref<string[]>([])
  const audioIds = ref<string[]>([])
  const frameNotice = ref<string | null>(null)
  const name = ref(defaultProject().name)
  const mode = ref<ScreensaverMode>('static')
  const mediaKind = ref<'image' | 'video' | null>(null)
  const serverId = ref<string | null>(null)
  const fileName = ref('')
  const sourceFileSize = ref<number | null>(null)
  const width = ref(0)
  const height = ref(0)
  const sourceDuration = ref<number | null>(null)
  const hasAudio = ref(false)
  const thumbnail = ref<string | null>(null)
  const objectUrl = ref<string | null>(null)
  const uploadState = ref<'empty' | 'uploading' | 'ready' | 'error'>('empty')
  const uploadProgress = ref(0)
  const uploadError = ref<string | null>(null)
  const sourceUploads = ref<Record<string, SourceUploadStatus>>({})

  const globalSettings = useGlobalSettingsStore()
  const t = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) =>
    translate(globalSettings.general.language, key, params)
  const outputWidth = ref<number>(DEFAULT_SCREENSAVER_OUTPUT.width)
  const outputHeight = ref<number>(DEFAULT_SCREENSAVER_OUTPUT.height)
  const fps = ref(DEFAULT_CFR_FPS)
  /** Shared via Global Settings — not per-project. */
  const profile = computed({
    get: () => globalSettings.screensaver.profile,
    set: (value: ScreensaverProfile) => globalSettings.patchScreensaver({ profile: value }),
  })
  const encoder = computed({
    get: () => globalSettings.screensaver.encoder,
    set: (value: EncoderChoice) => globalSettings.patchScreensaver({ encoder: value }),
  })
  const renderingMode = computed({
    get: () => globalSettings.screensaver.renderingMode,
    set: (value: ScreensaverRenderMode) => globalSettings.patchScreensaver({ renderingMode: value }),
  })
  const cfrQuality = computed({
    get: () => globalSettings.screensaver.cfrQuality,
    set: (value: ScreensaverCfrQuality) => globalSettings.patchScreensaver({ cfrQuality: value }),
  })
  const previewRenderer = computed({
    get: () => globalSettings.screensaver.previewRenderer,
    set: (value: PreviewRendererMode) => globalSettings.patchScreensaver({ previewRenderer: value }),
  })
  /** Video / loop exports always use Fast VFR even when the global preference is Optimized CFR. */
  const effectiveRenderingMode = computed<ScreensaverRenderMode>(() => {
    if (mediaKind.value === 'video' || mode.value === 'loop') return 'fast-vfr'
    return renderingMode.value
  })
  const composition = ref<ScreensaverComposition>(defaultComposition())
  const frames = ref<api.ScreensaverFrame[]>([])
  const framesLoaded = ref(false)
  const frameUploading = ref(false)
  const frameImage = ref<HTMLImageElement | null>(null)
  let frameImageToken = 0
  const compareAdjustments = ref(false)
  const cropEditing = ref(false)
  const previewInteracting = ref(false)
  let previewInteractTimer = 0
  const previewRendererActive = ref<ScreensaverRendererBackend | 'none'>('none')
  const encoderOptions = ref<Awaited<ReturnType<typeof api.screensaverEncoders>>['encoders']>([])
  const autoStill = ref<string | null>(null)
  const autoMotion = ref<string | null>(null)
  const history = ref<ScreensaverComposition[]>([defaultComposition()])
  const historyIndex = ref(0)
  const durationSeconds = ref(DEFAULT_DURATION_SECONDS)
  const durationPresetKey = ref(DEFAULT_DURATION_PRESET_KEY)
  const fit = ref<ScreensaverFit>('contain')
  const loopType = ref<ScreensaverLoop>('hard')
  const crossfadeSeconds = ref(1)
  const audioMode = ref<ScreensaverAudioMode>('none')
  const audioVolume = ref(1)
  const audioFadeIn = ref(0)
  const audioFadeOut = ref(0)
  const loopAudio = ref(true)
  const backgroundColor = ref('#000000')
  const audioUrl = ref<string | null>(null)
  const audioFileName = ref<string | null>(null)
  const audioFileSize = ref<number | null>(null)
  const audioDurationSec = ref<number | null>(null)
  const audioAssetId = ref<string | null>(null)
  const soundEffectsEnabled = ref(false)
  const soundEffectItems = ref<ScreensaverSoundEffectItem[]>([])
  const soundEffectRuntime = ref<Record<string, SoundEffectEntryRuntime>>({})
  const soundEffectUploadAborts = new Map<string, AbortController>()

  function currentSoundEffects(): ScreensaverSoundEffects {
    return normalizeScreensaverSoundEffects({
      enabled: soundEffectsEnabled.value,
      items: soundEffectItems.value,
    })
  }

  function applySoundEffectSettings(raw: unknown) {
    const settings = normalizeScreensaverSoundEffects(raw)
    soundEffectsEnabled.value = settings.enabled
    soundEffectItems.value = settings.items.map((item) => ({ ...item }))
    const runtime = runtimeForItems(settings.items)
    for (const key of Object.keys(soundEffectRuntime.value)) {
      if (!runtime[key]) runtime[key] = soundEffectRuntime.value[key] ?? createEmptySoundEffectRuntime()
    }
    soundEffectRuntime.value = runtime
  }

  function syncSummarySoundEffects(id: string) {
    const summary = projects.value.find((item) => item.id === id)
    if (!summary) return
    const settings = currentSoundEffects()
    const label = primarySoundEffectLabel(settings)
    const firstAsset = settings.items.find((item) => item.audioFileId)?.audioFileId ?? null
    upsertSummary({
      ...summary,
      soundEffectsEnabled: settings.enabled,
      soundEffectLayerCount: settings.items.length,
      soundEffectAssetId: firstAsset,
      soundEffectFileName: label,
      soundEffects: settings,
    })
  }

  async function refreshSoundEffectMeta() {
    const project = projectId.value
    const items = [...soundEffectItems.value]
    for (const item of items) {
      if (!item.audioFileId) {
        soundEffectRuntime.value[item.id] = {
          ...(soundEffectRuntime.value[item.id] ?? createEmptySoundEffectRuntime()),
          availability: 'idle',
          url: null,
        }
        continue
      }
      const assetId = item.audioFileId
      const entryId = item.id
      try {
        const meta = await api.fetchScreensaverAudioMeta(assetId)
        if (projectId.value !== project) return
        const current = soundEffectItems.value.find((row) => row.id === entryId)
        if (!current || current.audioFileId !== assetId) continue
        const runtime = soundEffectRuntime.value[entryId] ?? createEmptySoundEffectRuntime()
        if (!meta || meta.hasRecipe) {
          soundEffectRuntime.value[entryId] = {
            ...runtime,
            availability: 'missing',
            error: meta?.hasRecipe
              ? 'Sound effects need a single audio file, not a playlist recipe.'
              : 'The sound effect file is no longer available.',
          }
          continue
        }
        const idx = soundEffectItems.value.findIndex((row) => row.id === entryId)
        if (idx >= 0) {
          soundEffectItems.value[idx] = {
            ...soundEffectItems.value[idx]!,
            fileName: meta.name,
          }
        }
        soundEffectRuntime.value[entryId] = {
          ...runtime,
          availability: 'available',
          url: api.screensaverAudioUrl(meta.id),
          fileSize: meta.size,
          durationSec: Number.isFinite(meta.duration) && meta.duration > 0 ? meta.duration : null,
          bitrate: meta.bitrate ?? null,
          sampleRate: meta.sampleRate > 0 ? meta.sampleRate : null,
          channels: meta.channels > 0 ? meta.channels : null,
          error: null,
        }
      } catch {
        if (projectId.value !== project) return
        const current = soundEffectItems.value.find((row) => row.id === entryId)
        if (!current || current.audioFileId !== assetId) continue
        soundEffectRuntime.value[entryId] = {
          ...(soundEffectRuntime.value[entryId] ?? createEmptySoundEffectRuntime()),
          availability: 'missing',
          error: 'The sound effect file is no longer available.',
        }
      }
    }
    if (project) syncSummarySoundEffects(project)
  }
  const audioAvailability = ref<ScreensaverAudioAvailability>('idle')
  const audioUploadProgress = ref(0)
  const audioError = ref<string | null>(null)
  let audioUploadAbort: AbortController | null = null
  const SCREENSAVER_INSPECTOR_TABS = ['content', 'output', 'sound', 'style'] as const
  const settingsInspector = ref(loadSettingsTab('screensaver', SCREENSAVER_INSPECTOR_TABS, 'content'))
  watch(settingsInspector, (value) => saveSettingsTab('screensaver', value))
  /** One-shot request so the shell can switch to the Settings mobile/desktop column. */
  const shellTabRequest = ref<'source' | 'preview' | 'settings' | null>(null)
  /** True when a browser File is held (manual pick / IDB restore) — not Looper transfer. */
  const audioHasLocalFile = ref(false)

  /** Show Settings FileStatusBox for uploads; hide it for Send-to-Screensaver transfers. */
  const showAudioStatusBox = computed(() => {
    const state = audioAvailability.value
    if (state === 'uploading' || state === 'validating' || state === 'error' || state === 'missing') return true
    return audioHasLocalFile.value
  })
  const subscribeAnimation = ref<SubscribeAnimationSettings>(defaultSubscribeAnimationWithPreference())
  const subscribeChannelLookupLoading = ref(false)
  const subscribeChannelOptions = ref<SubscribeChannelPreference[]>(listSubscribeChannelPreferences())
  const subscribeCacheKey = ref<string | null>(null)
  const subscribeCacheStatusTick = ref(0)
  const subscribeCacheStats = ref<api.SubscribeAnimationCacheStats | null>(null)
  const subscribeCacheBusy = ref(false)

  const subscribeAnimationCacheStatus = computed((): SubscribeAnimationCachePrepStatus => {
    void subscribeCacheStatusTick.value
    return subscribeCacheStatus(subscribeCacheKey.value)
  })

  onSubscribeCacheStatusChange(() => {
    subscribeCacheStatusTick.value += 1
  })

  const liveExportState = computed(() =>
    pickDisplayExportState(exportQueue.jobs.value.filter((job) => job.projectId === projectId.value)),
  )

  const exportState = computed<ExportState>(() => {
    const live = liveExportState.value
    if (live.phase !== 'idle') return live
    return exportStateFromSaved(projectRender.value)
  })

  const exporting = exportQueue.exporting
  const activeExportCount = exportQueue.activeExportCount

  const durationLabel = computed(() => formatDurationLabelI18n(durationSeconds.value, t))

  const projectCards = computed(() => {
    const queueJobs = exportQueue.jobs.value.map((job) => ({
      projectId: job.projectId,
      phase: job.state.phase,
    }))
    return [...projects.value]
      .filter((item) => item.mediaKind === 'image' || item.mediaKind === 'video')
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((item) => ({
        ...item,
        mediaLabel: mediaCountLabel(item.mediaKind),
        sourceMissing: item.mediaKind != null && !sourceIds.value.includes(item.id),
        audioMissing:
          item.audioMode === 'upload' &&
          (item.id === projectId.value
            ? audioAvailability.value === 'missing'
            : !audioIds.value.includes(item.id) && !item.audioAssetId),
        audio: audioView(item),
        soundEffect: soundEffectView(item),
        frameMissing: frameIsMissing(item.frameId),
        outputMissing: item.render.outputMissing,
        live: isLiveRenderStatus(item.render.status),
        queuePosition: clientQueuePosition(item.id, queueJobs),
        upload: uploadView(item),
        downloadedUnchanged: Boolean(
          item.render.downloadedFingerprint &&
            item.configFingerprint &&
            item.render.downloadedFingerprint === item.configFingerprint &&
            !item.render.outputMissing &&
            !isLiveRenderStatus(item.render.status),
        ),
      }))
  })

  const activeProjectCard = computed(() => projectCards.value.find((item) => item.id === projectId.value) ?? null)

  const sizeEstimate = computed(() => {
    const hasOutAudio = audioMode.value === 'upload' || (audioMode.value === 'source' && hasAudio.value)
    return estimateOutputBytes(
      outputWidth.value,
      outputHeight.value,
      durationSeconds.value,
      hasOutAudio,
      mode.value === 'static' ? 'still' : 'motion',
      { renderingMode: effectiveRenderingMode.value, fps: fps.value },
    )
  })

  function buildExportProjectJson(): Record<string, unknown> {
    const mediaId = serverId.value
    const kind = mediaKind.value
    if (!mediaId || !kind) return {}
    const animSettings = structuredClone(toRaw(subscribeAnimation.value))
    const overlay =
      animSettings.enabled
        ? subscribeAnimationOverlayOnOutput(outputWidth.value, outputHeight.value, animSettings)
        : null
    return {
      filename: name.value.trim() || 'screensaver',
      mediaId,
      kind,
      mode: mode.value,
      width: outputWidth.value,
      height: outputHeight.value,
      fps: fps.value,
      duration: durationSeconds.value,
      fit: fit.value,
      loopType: loopType.value,
      crossfadeSeconds: crossfadeSeconds.value,
      audioMode: audioMode.value,
      audioVolume: audioVolume.value,
      audioFadeIn: audioFadeIn.value,
      audioFadeOut: audioFadeOut.value,
      loopAudio: loopAudio.value,
      backgroundColor: backgroundColor.value,
      audioAssetId: audioAssetId.value,
      soundEffects: currentSoundEffects(),
      profile: profile.value,
      encoder: encoder.value,
      renderingMode: effectiveRenderingMode.value,
      cfrQuality: cfrQuality.value,
      composition: cloneComposition(composition.value),
      subscribeAnimation: overlay
        ? { ...animSettings, overlayX: overlay.x, overlayY: overlay.y }
        : animSettings,
    }
  }

  const currentExportFingerprint = computed(() => {
    if (!serverId.value || !mediaKind.value) return ''
    return screensaverExportFingerprint(
      buildExportProjectJson(),
      audioMode.value === 'upload' ? audioFile : null,
    )
  })

  const exportBlocker = computed(() => {
    const lang = globalSettings.general.language
    const tt = (path: string, params?: Record<string, string | number>) =>
      screensaverTranslate(lang, path, params)
    if (!serverOnline.value) return tt('exportBlocker.rendererOffline')
    if (uploadState.value !== 'ready' || !serverId.value) return tt('exportBlocker.uploadFirst')
    if (mode.value === 'loop' && mediaKind.value !== 'video') return tt('exportBlocker.loopNeedsVideo')
    if (mode.value === 'static' && mediaKind.value !== 'image') return tt('exportBlocker.staticNeedsImage')
    // Video/loop exports automatically use Fast VFR via effectiveRenderingMode.
    if (durationSeconds.value < MIN_DURATION_SECONDS || durationSeconds.value > MAX_DURATION_SECONDS) {
      return tt('exportBlocker.durationRange', {
        min: formatDurationLabelI18n(MIN_DURATION_SECONDS, t),
        max: formatDurationLabelI18n(MAX_DURATION_SECONDS, t),
      })
    }
    if (audioMode.value === 'upload') {
      if (audioAvailability.value === 'uploading' || audioAvailability.value === 'validating') {
        return tt('exportBlocker.audioUploading')
      }
      if (audioAvailability.value === 'missing' || audioAvailability.value === 'error') {
        return tt('exportBlocker.audioUnavailable')
      }
      if (audioAvailability.value !== 'available' || (!audioAssetId.value && !audioFile)) {
        return tt('exportBlocker.audioChoose')
      }
    }
    if (audioMode.value === 'source' && !hasAudio.value) return tt('exportBlocker.videoNoAudio')
    const sfxBlocker = soundEffectExportBlocker(currentSoundEffects(), soundEffectRuntime.value)
    if (sfxBlocker === 'busy') return tt('exportBlocker.soundEffectBusy')
    if (sfxBlocker === 'choose') return tt('exportBlocker.soundEffectChoose')
    if (sfxBlocker === 'missing') return tt('exportBlocker.soundEffectMissing')
    if (
      composition.value.frameId !== 'none' &&
      framesLoaded.value &&
      !isBuiltinFrameId(composition.value.frameId) &&
      !frames.value.some((frame) => frame.id === composition.value.frameId)
    ) {
      return tt('exportBlocker.frameMissing')
    }
    const animCheck = validateSubscribeAnimation(subscribeAnimation.value, durationSeconds.value, {
      staticImage: mode.value === 'static' && mediaKind.value === 'image',
    })
    if (subscribeAnimation.value.enabled && !animCheck.ok) return animCheck.message ?? tt('exportBlocker.subscribeInvalid')
    const lastFingerprint = exportFingerprints.get(projectId.value)
    if (lastFingerprint && currentExportFingerprint.value !== '' && currentExportFingerprint.value === lastFingerprint) {
      return tt('exportBlocker.duplicate')
    }
    return ''
  })

  watch(
    [
      name,
      mode,
      mediaKind,
      serverId,
      fileName,
      outputWidth,
      outputHeight,
      fps,
      durationSeconds,
      durationPresetKey,
      fit,
      loopType,
      crossfadeSeconds,
      audioMode,
      audioVolume,
      audioFadeIn,
      audioFadeOut,
      loopAudio,
      backgroundColor,
      audioFileName,
      audioAssetId,
      soundEffectsEnabled,
      soundEffectItems,
      profile,
      encoder,
      renderingMode,
      cfrQuality,
      composition,
      subscribeAnimation,
    ],
    () => {
      if (!hydrated.value || applyingProject) return
      invalidateCompletedExport()
      window.clearTimeout(metaTimer)
      metaTimer = window.setTimeout(() => {
        void persistMeta()
      }, 400)
    },
    { deep: true },
  )

  watch(
    () => composition.value.frameId,
    (id) => {
      void syncFrameImage(id)
    },
    { immediate: true },
  )

  watch(serverOnline, (online) => {
    if (!online || !hydrated.value || framesLoaded.value) return
    void loadFrames()
  })

  watch(mode, (value) => {
    if (!hydrated.value) return
    if (value === 'static' && mediaKind.value === 'video') {
      platform.toast('Static art mode works best with an image. Switch source or use looping video mode.', 'info')
    }
    if (value === 'loop' && mediaKind.value === 'image') {
      platform.toast('Looping mode requires a video source.', 'info')
    }
  })

  function toast(text: string, tone: 'info' | 'error' | 'success' = 'error') {
    platform.toast(text, tone)
  }

  function invalidateCompletedExport() {
    if (!hydrated.value || exporting.value) return
    if (liveExportState.value.phase === 'done') exportQueue.clearFinished(projectId.value)
  }

  function summaryFrom(project: SavedScreensaverProject, render: ScreensaverRenderState): ScreensaverProjectSummary {
    const now = Date.now()
    return {
      id: project.id || '',
      name: project.name,
      createdAt: project.createdAt ?? now,
      updatedAt: project.updatedAt ?? now,
      thumbnail: project.thumbnail,
      mediaKind: project.mediaKind,
      fileName: project.fileName,
      sourceWidth: project.width,
      sourceHeight: project.height,
      sourceDuration: project.sourceDuration,
      serverId: project.serverId,
      durationSeconds: project.durationSeconds,
      outputWidth: project.outputWidth,
      outputHeight: project.outputHeight,
      frameId: project.composition?.frameId ?? 'none',
      audioMode: project.audioMode,
      audioFileName: project.audioFileName,
      audioAssetId: project.audioAssetId ?? null,
      soundEffectAssetId:
        normalizeScreensaverSoundEffects(project.soundEffects).items.find((item) => item.audioFileId)?.audioFileId ??
        null,
      soundEffectsEnabled: normalizeScreensaverSoundEffects(project.soundEffects).enabled,
      soundEffectLayerCount: normalizeScreensaverSoundEffects(project.soundEffects).items.length,
      soundEffectFileName: primarySoundEffectLabel(normalizeScreensaverSoundEffects(project.soundEffects)),
      soundEffects: normalizeScreensaverSoundEffects(project.soundEffects),
      soundEffectFileSize: null,
      soundEffectDurationSec: null,
      audioFileSize: project.audioFileSize ?? null,
      audioDurationSec: project.audioDurationSec ?? null,
      configFingerprint: project.configFingerprint ?? '',
      render,
    }
  }

  function audioView(item: ScreensaverProjectSummary) {
    const wantsAudio = item.audioMode === 'upload' || Boolean(item.audioFileName) || Boolean(item.audioAssetId)
    if (!wantsAudio) {
      return {
        present: false as const,
        state: 'idle' as ScreensaverAudioCardStatus,
        progress: 0,
        error: null as string | null,
        fileName: null as string | null,
        fileSize: null as number | null,
        durationSec: null as number | null,
      }
    }
    if (item.id === projectId.value) {
      return {
        present: true as const,
        state: audioAvailability.value,
        progress: audioUploadProgress.value,
        error: audioError.value,
        fileName: audioFileName.value || item.audioFileName,
        fileSize: audioFileSize.value ?? item.audioFileSize,
        durationSec: audioDurationSec.value ?? item.audioDurationSec,
      }
    }
    const missing = !audioIds.value.includes(item.id) && !item.audioAssetId
    return {
      present: true as const,
      state: (missing ? 'missing' : 'available') as ScreensaverAudioCardStatus,
      progress: missing ? 0 : 1,
      error: missing ? 'The background audio file is no longer available.' : null,
      fileName: item.audioFileName,
      fileSize: item.audioFileSize,
      durationSec: item.audioDurationSec,
    }
  }

  function soundEffectView(item: ScreensaverProjectSummary) {
    const settings =
      item.id === projectId.value
        ? currentSoundEffects()
        : normalizeScreensaverSoundEffects(item.soundEffects)
    const enabled = settings.enabled
    const inUse = settings.items.some((row) => Boolean(row.audioFileId))
    if (!enabled) {
      return {
        present: false as const,
        state: 'idle' as ScreensaverAudioCardStatus,
        progress: 0,
        error: null as string | null,
        fileName: null as string | null,
        fileSize: null as number | null,
        durationSec: null as number | null,
        enabled: false,
        layerCount: 0,
        inUse: false,
      }
    }
    if (item.id === projectId.value) {
      const blocker = soundEffectExportBlocker(settings, soundEffectRuntime.value)
      let state: ScreensaverAudioCardStatus = 'available'
      let progress = 1
      let error: string | null = null
      if (blocker === 'busy') {
        state = 'validating'
        progress = Math.max(
          ...Object.values(soundEffectRuntime.value).map((row) => row.uploadProgress),
          0,
        )
      } else if (blocker === 'missing') {
        state = 'missing'
        error =
          Object.values(soundEffectRuntime.value).find((row) => row.error)?.error ??
          'The sound effect file is no longer available.'
      } else if (blocker === 'choose') {
        state = 'idle'
        progress = 0
      }
      return {
        present: true as const,
        state,
        progress,
        error,
        fileName: primarySoundEffectLabel(settings),
        fileSize: null,
        durationSec: null,
        enabled: true,
        layerCount: settings.items.length,
        inUse,
      }
    }
    const missing =
      settings.enabled &&
      settings.items.some((row) => row.enabled && !row.audioFileId)
    return {
      present: true as const,
      state: (missing ? 'missing' : 'available') as ScreensaverAudioCardStatus,
      progress: missing ? 0 : 1,
      error: missing ? 'The sound effect file is no longer available.' : null,
      fileName: primarySoundEffectLabel(settings),
      fileSize: item.soundEffectFileSize,
      durationSec: item.soundEffectDurationSec,
      enabled: settings.enabled,
      layerCount: settings.items.length,
      inUse,
    }
  }

  function buildExportProjectJsonFromSaved(project: SavedScreensaverProject): Record<string, unknown> {
    if (!project.serverId || !project.mediaKind) return {}
    const animSettings = project.subscribeAnimation
      ? sanitizeSubscribeAnimation(project.subscribeAnimation)
      : defaultSubscribeAnimation()
    const overlay =
      animSettings.enabled
        ? subscribeAnimationOverlayOnOutput(project.outputWidth, project.outputHeight, animSettings)
        : null
    const composition = project.composition
      ? clampComposition(project.composition)
      : compositionForFit(
          project.fit,
          project.width || 1,
          project.height || 1,
          project.outputWidth,
          project.outputHeight,
          project.backgroundColor,
        )
    return {
      filename: project.name.trim() || 'screensaver',
      mediaId: project.serverId,
      kind: project.mediaKind,
      mode: project.mode,
      width: project.outputWidth,
      height: project.outputHeight,
      fps: project.fps,
      duration: project.durationSeconds,
      fit: project.fit,
      loopType: project.loopType,
      crossfadeSeconds: project.crossfadeSeconds,
      audioMode: project.audioMode,
      audioVolume: project.audioVolume,
      audioFadeIn: project.audioFadeIn,
      audioFadeOut: project.audioFadeOut,
      loopAudio: project.loopAudio,
      backgroundColor: project.backgroundColor,
      audioAssetId: project.audioAssetId ?? null,
      soundEffects: normalizeScreensaverSoundEffects(project.soundEffects),
      profile: project.profile ?? 'static-fast',
      encoder: project.encoder ?? 'cpu',
      renderingMode: project.renderingMode ?? 'fast-vfr',
      cfrQuality: project.cfrQuality ?? 'balanced',
      composition,
      subscribeAnimation: overlay
        ? { ...animSettings, overlayX: overlay.x, overlayY: overlay.y }
        : animSettings,
    }
  }

  function fingerprintForSaved(project: SavedScreensaverProject, uploadAudio: File | null): string {
    const projectJson = buildExportProjectJsonFromSaved(project)
    if (!projectJson.mediaId) return ''
    return screensaverExportFingerprint(projectJson, project.audioMode === 'upload' ? uploadAudio : null)
  }

  function uploadView(item: ScreensaverProjectSummary) {
    const live = sourceUploads.value[item.id]
    const missing = item.mediaKind != null && !sourceIds.value.includes(item.id)
    if (live && !missing) {
      return {
        state: live.state,
        progress: live.progress,
        error: live.error,
        fileName: live.fileName || item.fileName,
        fileSize: live.fileSize,
        width: live.width || item.sourceWidth,
        height: live.height || item.sourceHeight,
        duration: live.duration ?? item.sourceDuration,
      }
    }
    if (missing) {
      return {
        state: 'error' as const,
        progress: 0,
        error: 'The source file is no longer available.',
        fileName: item.fileName,
        fileSize: null,
        width: item.sourceWidth,
        height: item.sourceHeight,
        duration: item.sourceDuration,
      }
    }
    if (!item.serverId) {
      return {
        state: 'error' as const,
        progress: 0,
        error: 'Upload did not finish.',
        fileName: item.fileName,
        fileSize: null,
        width: item.sourceWidth,
        height: item.sourceHeight,
        duration: item.sourceDuration,
      }
    }
    return {
      state: 'ready' as const,
      progress: 1,
      error: null,
      fileName: item.fileName,
      fileSize: live?.fileSize ?? null,
      width: item.sourceWidth,
      height: item.sourceHeight,
      duration: item.sourceDuration,
    }
  }

  function rememberUpload(id: string, status: SourceUploadStatus) {
    sourceUploads.value = { ...sourceUploads.value, [id]: status }
  }

  function patchUpload(id: string, patch: Partial<SourceUploadStatus>) {
    const current = sourceUploads.value[id]
    if (!current) return
    rememberUpload(id, { ...current, ...patch })
  }

  function forgetUpload(id: string) {
    if (!sourceUploads.value[id]) return
    const next = { ...sourceUploads.value }
    delete next[id]
    sourceUploads.value = next
  }

  function upsertSummary(summary: ScreensaverProjectSummary) {
    projects.value = [...projects.value.filter((item) => item.id !== summary.id), summary]
  }

  function rememberId(list: typeof sourceIds, id: string) {
    if (!list.value.includes(id)) list.value = [...list.value, id]
  }

  function forgetId(list: typeof sourceIds, id: string) {
    list.value = list.value.filter((item) => item !== id)
  }

  function frameIsMissing(frameId: string): boolean {
    if (!framesLoaded.value || !frameId || frameId === 'none' || isBuiltinFrameId(frameId)) return false
    return !frames.value.some((frame) => frame.id === frameId)
  }

  function detachMedia() {
    clearSourceUrls()
    sourceFile = null
    clearBackgroundAudioInMemory()
  }

  function applyRenderEvent(event: ScreensaverRenderEvent) {
    const summary = projects.value.find((item) => item.id === event.projectId)
    if (!summary) return
    const next = applyExportToRender(summary.render, event)
    if (!next) return
    upsertSummary({ ...summary, render: next })
    if (event.projectId === projectId.value) projectRender.value = next
    void projectLibrary.saveScreensaverRenderState(event.projectId, next).catch(() => undefined)
  }

  function adoptTrack(id: string, trackId: string) {
    const summary = projects.value.find((item) => item.id === id)
    const next = bindRenderTrack(summary?.render ?? projectRender.value, trackId)
    if (summary) upsertSummary({ ...summary, render: next })
    if (id === projectId.value) projectRender.value = next
    void projectLibrary.saveScreensaverRenderState(id, next).catch(() => undefined)
  }

  async function flushPersist() {
    window.clearTimeout(metaTimer)
    if (!hydrated.value || applyingProject || !projectId.value) return
    await persistMeta()
  }

  async function restoreProjectMedia(id: string) {
    frameNotice.value = null
    const stored = await projectLibrary.loadScreensaverProjectFile(id, 'source')
    if (stored) {
      sourceFile = new File([stored.blob], stored.name, { type: stored.type || 'application/octet-stream' })
      objectUrl.value = URL.createObjectURL(sourceFile)
      fileName.value = stored.name
      sourceFileSize.value = sourceFile.size
      uploadState.value = 'uploading'
      uploadError.value = null
      rememberId(sourceIds, id)
      const live = sourceUploads.value[id]
      if (live?.state === 'uploading') {
        uploadState.value = 'uploading'
        uploadProgress.value = live.progress
        uploadError.value = live.error
      } else {
        void resumeUpload()
      }
    } else if (mediaKind.value) {
      sourceFile = null
      clearSourceUrls()
      forgetId(sourceIds, id)
      uploadState.value = 'error'
      uploadError.value = 'The source file is no longer available.'
    } else {
      uploadState.value = 'empty'
      uploadError.value = null
    }

    const savedAudioName = audioFileName.value
    const savedAssetId = audioAssetId.value
    const wantsUpload = audioMode.value === 'upload' || Boolean(savedAudioName) || Boolean(savedAssetId)
    if (!wantsUpload) {
      clearBackgroundAudioInMemory()
      audioAvailability.value = 'idle'
      return
    }
    audioAvailability.value = 'validating'
    audioError.value = null
    const audio = await projectLibrary.loadScreensaverProjectFile(id, 'audio')
    if (audio) {
      clearBackgroundAudioInMemory()
      audioFile = new File([audio.blob], audio.name, { type: audio.type || 'audio/mpeg' })
      audioHasLocalFile.value = true
      audioUrl.value = URL.createObjectURL(audioFile)
      audioFileName.value = audio.name
      audioFileSize.value = audioFile.size
      audioMode.value = 'upload'
      rememberId(audioIds, id)
      if (savedAssetId) {
        try {
          const meta = await api.fetchScreensaverAudioMeta(savedAssetId)
          if (meta) {
            audioAssetId.value = meta.id
            audioFileSize.value = meta.size
            audioDurationSec.value = meta.duration
            audioAvailability.value = 'available'
            return
          }
        } catch {
          // Fall through — local blob still works for this session / export via re-upload.
        }
      }
      // Local blob is enough to export; re-upload asset if missing.
      if (!audioAssetId.value) {
        try {
          audioAvailability.value = 'uploading'
          const uploaded = await api.uploadScreensaverAudio(audioFile, (fraction) => {
            audioUploadProgress.value = fraction
          })
          audioAssetId.value = uploaded.id
          audioFileSize.value = uploaded.size
          audioDurationSec.value = uploaded.duration
        } catch (error) {
          audioError.value = error instanceof Error ? error.message : 'Audio upload failed.'
          audioAvailability.value = 'available'
          return
        }
      }
      audioAvailability.value = 'available'
      return
    }
    if (savedAssetId) {
      try {
        const meta = await api.fetchScreensaverAudioMeta(savedAssetId)
        if (meta) {
          clearBackgroundAudioInMemory()
          audioAssetId.value = meta.id
          audioFileName.value = meta.name
          audioFileSize.value = meta.size
          audioDurationSec.value = meta.duration
          audioUrl.value = api.screensaverAudioUrl(meta.id)
          audioMode.value = 'upload'
          audioAvailability.value = 'available'
          forgetId(audioIds, id)
          return
        }
      } catch {
        // Treat as missing below.
      }
    }
    clearBackgroundAudioInMemory()
    audioMode.value = 'upload'
    audioFileName.value = savedAudioName
    audioAssetId.value = savedAssetId
    forgetId(audioIds, id)
    audioAvailability.value = 'missing'
  }

  async function refreshRenderRecord(id: string, render: ScreensaverRenderState): Promise<ScreensaverRenderState> {
    if (render.status !== 'queued' && render.status !== 'rendering') {
      if (render.status !== 'completed' || !render.jobId || render.outputMissing) return render
      try {
        const job = await api.fetchJob(render.jobId)
        if (!job || job.status !== 'done') return { ...render, outputMissing: true }
      } catch {
        return render
      }
      return render
    }
    const waiting = { ...render, trackId: null }
    if (!render.jobId) return waiting
    try {
      const job = await api.fetchJob(render.jobId)
      if (!job) {
        return { ...waiting, status: 'failed', error: 'The render is no longer on the server.' }
      }
      if (job.status === 'done') {
        return {
          ...waiting,
          status: 'completed',
          progress: 1,
          jobId: job.id,
          outputUrl: `/api/jobs/${job.id}/download`,
          outputFilename: render.outputFilename || `${job.downloadName || 'screensaver'}.mp4`,
          outputMissing: false,
          error: null,
        }
      }
      if (job.status === 'error') return { ...waiting, status: 'failed', error: job.error || 'Export failed.' }
      if (job.status === 'cancelled') return { ...waiting, status: 'cancelled', error: null }
      return {
        ...waiting,
        status: job.status === 'queued' ? 'queued' : 'rendering',
        progress: job.progress,
        jobId: job.id,
      }
    } catch {
      return waiting
    }
  }

  async function refreshStoredRenders() {
    for (const summary of [...projects.value]) {
      const next = await refreshRenderRecord(summary.id, summary.render)
      if (next === summary.render) continue
      upsertSummary({ ...summary, render: next })
      if (summary.id === projectId.value) projectRender.value = next
      void projectLibrary.saveScreensaverRenderState(summary.id, next).catch(() => undefined)
    }
  }

  async function loadProjectIntoEditor(id: string): Promise<boolean> {
    const saved = await projectLibrary.loadScreensaverProjectRecord(id)
    if (!saved?.id) return false
    applyingProject = true
    detachMedia()
    applySaved(saved)
    projectId.value = saved.id
    createdAt.value = saved.createdAt ?? Date.now()
    updatedAt.value = saved.updatedAt ?? createdAt.value
    const summary = projects.value.find((item) => item.id === saved.id)
    let render = summary?.render ?? draftRender()
    if (isLiveRenderStatus(render.status)) render = { ...render, trackId: null }
    projectRender.value = render
    await restoreProjectMedia(saved.id)
    if (frameIsMissing(composition.value.frameId)) {
      frameNotice.value = screensaverTranslate(globalSettings.general.language, 'media.frameMissing')
      replaceComposition({ ...composition.value, frameId: 'none' })
    }
    seedEditStamp()
    applyingProject = false
    void refreshSoundEffectMeta()
    if (frameNotice.value) await persistMeta()
    await projectLibrary.saveScreensaverActiveId(saved.id).catch(() => undefined)
    void hydrateSubscribeChannel()
    return true
  }

  async function bootstrapEmptyProject(): Promise<void> {
    const now = Date.now()
    if (!projectId.value) {
      projectId.value = newScreensaverId()
      createdAt.value = now
      updatedAt.value = now
    }
    projectRender.value = draftRender()
    resetToDefaults()
    await persistMeta()
    await projectLibrary.saveScreensaverRenderState(projectId.value, projectRender.value).catch(() => undefined)
    await projectLibrary.saveScreensaverActiveId(projectId.value).catch(() => undefined)
  }

  async function restoreScreensaverLibrary(): Promise<void> {
    if (pageWasReloaded()) {
      exportQueue.cancelAll()
      exportQueue.clearFinished()
    }
    await platform.refreshServer()
    void loadEncoders()
    let hadSavedProjects = false
    try {
      const library = await projectLibrary.loadScreensaverLibrary()
      sourceIds.value = [...library.sourceIds]
      audioIds.value = [...library.audioIds]
      projects.value = library.projects
        .filter((project) => project.id)
        .map((project) => summaryFrom(project, library.renders.get(project.id!) ?? draftRender()))
      hadSavedProjects = projects.value.length > 0
      let id = library.activeId
      if (!id || !projects.value.some((item) => item.id === id)) {
        id = [...projects.value].sort((a, b) => b.updatedAt - a.updatedAt)[0]?.id ?? null
      }
      if (!id) {
        await bootstrapEmptyProject()
      } else {
        const loaded = await loadProjectIntoEditor(id)
        if (!loaded) await bootstrapEmptyProject()
      }
      await refreshStoredRenders()
    } catch {
      if (hadSavedProjects) {
        toast(screensaverTranslate(globalSettings.general.language, 'restoreFailed'))
      }
      if (!projectId.value) await bootstrapEmptyProject()
    } finally {
      const pending = takePendingScreensaverProject()
      libraryReady = true
      markScreensaverProjectsReady()
      hydrated.value = true
      ensureServerUploadCleanupOnClose()
      void loadFrames()
      for (const event of peekScreensaverRenderEvents()) applyRenderEvent(event)
      if (pending && pending !== projectId.value) await openProject(pending)
      void prepareDefaultStaticAnimations(SUBSCRIBE_ANIMATION_STATIC_CACHE_WIDTH).catch(() => undefined)
      void refreshSubscribeCacheStats()
      void hydrateSubscribeChannel()
    }
  }

  async function init() {
    if (hydrated.value) {
      const pending = takePendingScreensaverProject()
      if (pending) await openProject(pending)
      return
    }
    if (initPromise) return initPromise
    initPromise = restoreScreensaverLibrary()
    try {
      await initPromise
    } finally {
      initPromise = null
    }
  }

  async function loadFrames() {
    try {
      const saved = await api.listScreensaverFrames()
      frames.value = saved
      framesLoaded.value = true
      if (
        composition.value.frameId !== 'none' &&
        !isBuiltinFrameId(composition.value.frameId) &&
        !saved.some((frame) => frame.id === composition.value.frameId)
      ) {
        frameNotice.value = screensaverTranslate(globalSettings.general.language, 'media.frameMissing')
        replaceComposition({ ...composition.value, frameId: 'none' })
        commitComposition()
        toast(frameNotice.value, 'info')
      }
      await syncFrameImage(composition.value.frameId)
    } catch {
      framesLoaded.value = false
    }
  }

  async function syncFrameImage(id: string) {
    const token = ++frameImageToken
    if (id === 'none') {
      frameImage.value = null
      return
    }
    try {
      const image = await loadHtmlImage(frameImageUrl(id))
      if (token !== frameImageToken) return
      frameImage.value = image
    } catch {
      if (token !== frameImageToken) return
      frameImage.value = null
    }
  }

  async function uploadFrames(files: File[]) {
    if (frameUploading.value || files.length === 0) return
    frameUploading.value = true
    let lastUploadedId: string | null = null
    try {
      for (const file of files) {
        if (!(await fileIsPng(file))) {
          toast(`${file.name} is not a PNG file.`)
          continue
        }
        if (file.size > FRAME_FILE_LIMIT) {
          toast(`${file.name} is larger than ${FRAME_FILE_LIMIT / (1024 * 1024)} MB.`)
          continue
        }
        const saved = await api.uploadScreensaverFrame(file)
        frames.value = [saved, ...frames.value.filter((frame) => frame.id !== saved.id)]
        framesLoaded.value = true
        lastUploadedId = saved.id
      }
      if (lastUploadedId) {
        replaceComposition({ ...composition.value, frameId: lastUploadedId })
        commitComposition()
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The frame could not be uploaded.')
    } finally {
      frameUploading.value = false
    }
  }

  function selectFrame(id: string) {
    const frameId = composition.value.frameId === id ? 'none' : id
    frameNotice.value = null
    replaceComposition({ ...composition.value, frameId })
    commitComposition()
  }

  async function removeFrame(id: string) {
    try {
      await api.deleteScreensaverFrame(id)
      frames.value = frames.value.filter((frame) => frame.id !== id)
      if (composition.value.frameId === id) {
        replaceComposition({ ...composition.value, frameId: 'none' })
        commitComposition()
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The frame could not be removed.')
    }
  }

  function applySaved(saved: SavedScreensaverProject) {
    name.value = saved.name
    mode.value = saved.mode
    mediaKind.value = saved.mediaKind
    serverId.value = saved.serverId
    fileName.value = saved.fileName
    width.value = saved.width
    height.value = saved.height
    sourceDuration.value = saved.sourceDuration
    hasAudio.value = saved.hasAudio
    thumbnail.value = saved.thumbnail
    outputWidth.value = saved.outputWidth
    outputHeight.value = saved.outputHeight
    fps.value = saved.fps
    durationSeconds.value = saved.durationSeconds
    durationPresetKey.value = saved.durationPresetKey
    fit.value = saved.fit
    loopType.value = saved.loopType
    crossfadeSeconds.value = saved.crossfadeSeconds
    audioMode.value = saved.audioMode
    audioVolume.value = saved.audioVolume
    audioFadeIn.value = saved.audioFadeIn
    audioFadeOut.value = saved.audioFadeOut
    loopAudio.value = saved.loopAudio
    backgroundColor.value = saved.backgroundColor
    audioFileName.value = saved.audioFileName
    audioAssetId.value = saved.audioAssetId ?? null
    applySoundEffectSettings(saved.soundEffects)
    audioFileSize.value = saved.audioFileSize ?? null
    audioDurationSec.value = saved.audioDurationSec ?? null
    audioAvailability.value =
      saved.audioMode === 'upload' || saved.audioFileName || saved.audioAssetId ? 'validating' : 'idle'
    audioError.value = null
    audioUploadProgress.value = 0
    // Rendering mode, quality, encoder, and profile are Global Settings — not restored per project.
    composition.value =
      saved.version !== 1 && saved.composition
        ? clampComposition(saved.composition)
        : compositionForFit(saved.fit, saved.width, saved.height, saved.outputWidth, saved.outputHeight, saved.backgroundColor)
    subscribeAnimation.value = saved.subscribeAnimation
      ? sanitizeSubscribeAnimation(saved.subscribeAnimation)
      : defaultSubscribeAnimationWithPreference()
    if (subscribeAnimation.value.channelId) {
      rememberSubscribeChannelFromSettings(subscribeAnimation.value)
    }
    history.value = [cloneComposition(composition.value)]
    historyIndex.value = 0
    uploadState.value = saved.serverId ? 'uploading' : saved.mediaKind ? 'error' : 'empty'
  }

  function buildProjectRecord(): SavedScreensaverProject {
    const now = Date.now()
    if (!createdAt.value) createdAt.value = now
    return {
      version: 3,
      id: projectId.value,
      createdAt: createdAt.value,
      updatedAt: updatedAt.value,
      name: name.value,
      mode: mode.value,
      mediaKind: mediaKind.value,
      serverId: serverId.value,
      fileName: fileName.value,
      width: width.value,
      height: height.value,
      sourceDuration: sourceDuration.value,
      hasAudio: hasAudio.value,
      thumbnail: thumbnail.value,
      outputWidth: outputWidth.value,
      outputHeight: outputHeight.value,
      fps: fps.value,
      durationSeconds: durationSeconds.value,
      durationPresetKey: durationPresetKey.value,
      fit: fit.value,
      loopType: loopType.value,
      crossfadeSeconds: crossfadeSeconds.value,
      audioMode: audioMode.value,
      audioVolume: audioVolume.value,
      audioFadeIn: audioFadeIn.value,
      audioFadeOut: audioFadeOut.value,
      loopAudio: loopAudio.value,
      backgroundColor: backgroundColor.value,
      audioFileName: audioFileName.value,
      audioAssetId: audioAssetId.value,
      soundEffects: currentSoundEffects(),
      audioFileSize: audioFileSize.value,
      audioDurationSec: audioDurationSec.value,
      profile: profile.value,
      encoder: encoder.value,
      renderingMode: renderingMode.value,
      cfrQuality: cfrQuality.value,
      composition: cloneComposition(composition.value),
      subscribeAnimation: sanitizeSubscribeAnimation(subscribeAnimation.value),
    }
  }

  function seedEditStamp() {
    const id = projectId.value
    if (!id) return
    editStamps.set(id, editStamp(buildProjectRecord()))
  }

  async function persistMeta() {
    if (!projectId.value) return
    const payload = buildProjectRecord()
    const stamp = editStamp(payload)
    const id = payload.id || projectId.value
    if (editStamps.get(id) !== stamp) {
      const now = Date.now()
      payload.updatedAt = now
      updatedAt.value = now
    }
    editStamps.set(id, stamp)
    payload.configFingerprint =
      currentExportFingerprint.value || fingerprintForSaved(payload, audioMode.value === 'upload' ? audioFile : null)
    await projectLibrary.saveScreensaverProjectRecord(payload).catch(() => undefined)
    upsertSummary(summaryFrom(payload, projectRender.value))
    await projectLibrary.saveScreensaverActiveId(projectId.value).catch(() => undefined)
  }

  async function sourceKind(file: File): Promise<'image' | 'video' | null> {
    const videoErr = validateScreensaverVideoFile(file)
    if (!videoErr) return 'video'
    const imageErr = await validateImageFile(file)
    if (!imageErr) return 'image'
    toast(videoErr || imageErr || 'This file type is not supported.')
    return null
  }

  async function pickSource(file: File) {
    const kind = await sourceKind(file)
    if (!kind) return
    await attachSourceToActive(file, kind)
  }

  async function attachSourceToActive(file: File, kind: 'image' | 'video') {
    const id = projectId.value
    clearSourceUrls()
    sourceFile = file
    fileName.value = file.name
    sourceFileSize.value = file.size
    mediaKind.value = kind
    mode.value = kind === 'image' ? 'static' : 'loop'
    // Output encoding prefs stay in Global Settings; only adjust fps for the active media kind.
    if (kind === 'image') {
      fps.value = renderingMode.value === 'optimized-cfr' ? DEFAULT_CFR_FPS : profileFps(profile.value)
    } else {
      fps.value = 30
    }
    if (name.value.trim() === defaultProject().name) name.value = projectNameFromFile(file)
    objectUrl.value = URL.createObjectURL(file)
    uploadState.value = 'uploading'
    uploadProgress.value = 0
    uploadError.value = null
    serverId.value = null
    if (id) {
      rememberId(sourceIds, id)
      rememberUpload(id, {
        state: 'uploading',
        progress: 0,
        error: null,
        fileName: file.name,
        fileSize: file.size,
        width: 0,
        height: 0,
        duration: null,
      })
      void projectLibrary.saveScreensaverProjectFile(id, 'source', file).catch(() => {
        toast('Could not save a local copy of this file.', 'info')
      })
    }
    if (kind === 'image') {
      const meta = await readImageFile(objectUrl.value)
      if (meta) {
        width.value = meta.width
        height.value = meta.height
        thumbnail.value = meta.thumbnail
        sourceDuration.value = null
        hasAudio.value = false
        placeForSource()
        if (id) patchUpload(id, { width: meta.width, height: meta.height, duration: null })
      }
    } else {
      const meta = await readVideoFile(objectUrl.value)
      if (meta) {
        width.value = meta.width
        height.value = meta.height
        thumbnail.value = meta.thumbnail
        sourceDuration.value = meta.duration
        hasAudio.value = true
        placeForSource()
        if (id) patchUpload(id, { width: meta.width, height: meta.height, duration: meta.duration })
      }
    }
    if (id) {
      void persistMeta()
      void uploadProjectFile(id, file)
    }
  }

  async function addSourceFiles(files: File[]) {
    if (!files.length) return
    if (!hydrated.value) await init()
    const accepted: { file: File; kind: 'image' | 'video' }[] = []
    for (const file of files) {
      const kind = await sourceKind(file)
      if (kind) accepted.push({ file, kind })
    }
    if (!accepted.length) return

    const fillCurrent = !mediaKind.value && Boolean(projectId.value)
    if (fillCurrent) {
      const [first, ...rest] = accepted
      if (!first) return
      await attachSourceToActive(first.file, first.kind)
      for (const item of rest) await createDetachedProject(item.file, item.kind)
      return
    }

    await flushPersist()
    const created: string[] = []
    for (const item of accepted) created.push(await createDetachedProject(item.file, item.kind))
    const openId = created[created.length - 1]
    if (openId) await openProject(openId)
  }

  async function createDetachedProject(file: File, kind: 'image' | 'video'): Promise<string> {
    const id = crypto.randomUUID()
    const now = Date.now()
    const defaults = defaultProject()
    const previewUrl = URL.createObjectURL(file)
    let sourceWidth = 0
    let sourceHeight = 0
    let thumbnail: string | null = null
    let sourceDuration: number | null = null
    let hasSourceAudio = false
    if (kind === 'image') {
      const meta = await readImageFile(previewUrl)
      if (meta) {
        sourceWidth = meta.width
        sourceHeight = meta.height
        thumbnail = meta.thumbnail
      }
    } else {
      const meta = await readVideoFile(previewUrl)
      if (meta) {
        sourceWidth = meta.width
        sourceHeight = meta.height
        thumbnail = meta.thumbnail
        sourceDuration = meta.duration
        hasSourceAudio = true
      }
    }
    URL.revokeObjectURL(previewUrl)

    const payload: SavedScreensaverProject = {
      ...defaults,
      version: 3,
      id,
      createdAt: now,
      updatedAt: now,
      name: projectNameFromFile(file),
      mode: kind === 'image' ? 'static' : 'loop',
      mediaKind: kind,
      fileName: file.name,
      width: sourceWidth,
      height: sourceHeight,
      sourceDuration,
      hasAudio: hasSourceAudio,
      thumbnail,
      fps: kind === 'image' ? (renderingMode.value === 'optimized-cfr' ? DEFAULT_CFR_FPS : profileFps(profile.value)) : 30,
      profile: profile.value,
      encoder: encoder.value,
      renderingMode: kind === 'image' ? renderingMode.value : 'fast-vfr',
      cfrQuality: cfrQuality.value,
      composition:
        kind === 'image'
          ? compositionForImageUpload(
              'contain',
              sourceWidth || 1,
              sourceHeight || 1,
              defaults.outputWidth,
              defaults.outputHeight,
              defaults.backgroundColor,
            )
          : compositionForFit(
              'contain',
              sourceWidth || 1,
              sourceHeight || 1,
              defaults.outputWidth,
              defaults.outputHeight,
              defaults.backgroundColor,
            ),
      subscribeAnimation: sanitizeSubscribeAnimation(defaultSubscribeAnimationWithPreference()),
    }
    await projectLibrary.saveScreensaverProjectRecord(payload)
    await projectLibrary.saveScreensaverRenderState(id, draftRender())
    await projectLibrary.saveScreensaverProjectFile(id, 'source', file)
    rememberId(sourceIds, id)
    rememberUpload(id, {
      state: 'uploading',
      progress: 0,
      error: null,
      fileName: file.name,
      fileSize: file.size,
      width: sourceWidth,
      height: sourceHeight,
      duration: sourceDuration,
    })
    upsertSummary(summaryFrom(payload, draftRender()))
    void uploadProjectFile(id, file)
    return id
  }

  async function hasBlockingSource(): Promise<boolean> {
    if (hydrated.value) return mediaKind.value === 'image' || mediaKind.value === 'video'
    const library = await projectLibrary.loadScreensaverLibrary()
    const id = library.activeId
    if (!id) return false
    const stored = await projectLibrary.loadScreensaverProjectFile(id, 'source')
    if (stored?.blob) return true
    const saved = library.projects.find((project) => project.id === id)
    return saved?.mediaKind === 'image' || saved?.mediaKind === 'video'
  }

  async function acceptExternalImage(file: File): Promise<void> {
    await addSourceFiles([file])
  }

  async function uploadProjectFile(id: string, file: File) {
    const previous = sourceUploads.value[id]
    rememberUpload(id, {
      state: 'uploading',
      progress: previous?.progress ?? 0,
      error: null,
      fileName: file.name,
      fileSize: file.size,
      width: previous?.width || (id === projectId.value ? width.value : 0),
      height: previous?.height || (id === projectId.value ? height.value : 0),
      duration: previous?.duration ?? (id === projectId.value ? sourceDuration.value : null),
    })
    if (id === projectId.value) {
      uploadState.value = 'uploading'
      uploadError.value = null
    }
    try {
      if (!serverOnline.value) await platform.refreshServer()
      if (!serverOnline.value) throw new Error('The renderer is offline.')
      const result = await api.uploadScreensaverMedia(file, (fraction) => {
        patchUpload(id, { progress: fraction })
        if (id === projectId.value) uploadProgress.value = fraction
      })
      patchUpload(id, {
        state: 'ready',
        progress: 1,
        error: null,
        width: result.width,
        height: result.height,
        duration: result.duration,
      })
      if (id === projectId.value) {
        serverId.value = result.id
        mediaKind.value = result.kind
        width.value = result.width
        height.value = result.height
        sourceDuration.value = result.duration
        hasAudio.value = result.hasAudio
        uploadState.value = 'ready'
        uploadProgress.value = 1
        return
      }
      const saved = await projectLibrary.loadScreensaverProjectRecord(id)
      if (!saved?.id) return
      const updated: SavedScreensaverProject = {
        ...saved,
        serverId: result.id,
        mediaKind: result.kind,
        width: result.width,
        height: result.height,
        sourceDuration: result.duration,
        hasAudio: result.hasAudio,
      }
      await projectLibrary.saveScreensaverProjectRecord(updated)
      const summary = projects.value.find((item) => item.id === id)
      if (summary) {
        upsertSummary({
          ...summary,
          mediaKind: result.kind,
          serverId: result.id,
          sourceWidth: result.width,
          sourceHeight: result.height,
          sourceDuration: result.duration,
        })
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upload failed.'
      patchUpload(id, { state: 'error', error: message })
      if (id === projectId.value) {
        uploadState.value = 'error'
        uploadError.value = message
      }
      toast(message)
    }
  }

  async function resumeUpload() {
    const id = projectId.value
    if (!sourceFile || !id) {
      uploadState.value = 'error'
      return
    }
    if (serverId.value && (await api.clipExists(serverId.value))) {
      uploadState.value = 'ready'
      uploadProgress.value = 1
      rememberUpload(id, {
        state: 'ready',
        progress: 1,
        error: null,
        fileName: fileName.value,
        fileSize: sourceFile.size,
        width: width.value,
        height: height.value,
        duration: sourceDuration.value,
      })
      return
    }
    serverId.value = null
    await uploadProjectFile(id, sourceFile)
  }

  function removeSource() {
    clearSourceUrls()
    sourceFile = null
    mediaKind.value = null
    serverId.value = null
    fileName.value = ''
    sourceFileSize.value = null
    width.value = 0
    height.value = 0
    sourceDuration.value = null
    hasAudio.value = false
    thumbnail.value = null
    uploadState.value = 'empty'
    uploadError.value = null
    if (projectId.value) {
      forgetId(sourceIds, projectId.value)
      forgetUpload(projectId.value)
      void idb.deleteScreensaverKeys([idb.screensaverSourceKey(projectId.value)]).catch(() => undefined)
    }
  }

  function resetToDefaults(): void {
    const defaults = defaultProject()
    name.value = defaults.name
    mode.value = defaults.mode
    mediaKind.value = defaults.mediaKind
    serverId.value = defaults.serverId
    fileName.value = defaults.fileName
    sourceFileSize.value = null
    width.value = defaults.width
    height.value = defaults.height
    sourceDuration.value = defaults.sourceDuration
    hasAudio.value = defaults.hasAudio
    thumbnail.value = defaults.thumbnail
    outputWidth.value = defaults.outputWidth
    outputHeight.value = defaults.outputHeight
    fps.value = defaults.fps
    durationSeconds.value = defaults.durationSeconds
    durationPresetKey.value = defaults.durationPresetKey
    fit.value = defaults.fit
    loopType.value = defaults.loopType
    crossfadeSeconds.value = defaults.crossfadeSeconds
    audioMode.value = defaults.audioMode
    audioVolume.value = defaults.audioVolume
    audioFadeIn.value = defaults.audioFadeIn
    audioFadeOut.value = defaults.audioFadeOut
    loopAudio.value = defaults.loopAudio
    backgroundColor.value = defaults.backgroundColor
    audioFileName.value = defaults.audioFileName
    audioFileSize.value = defaults.audioFileSize ?? null
    audioDurationSec.value = defaults.audioDurationSec ?? null
    audioAssetId.value = defaults.audioAssetId ?? null
    applySoundEffectSettings(defaults.soundEffects)
    audioAvailability.value = 'idle'
    audioUploadProgress.value = 0
    audioError.value = null
    // Keep Global Settings output prefs; reset only project-local state.
    fps.value = renderingMode.value === 'optimized-cfr' ? DEFAULT_CFR_FPS : profileFps(profile.value)
    composition.value = defaultComposition()
    history.value = [cloneComposition(composition.value)]
    historyIndex.value = 0
    uploadProgress.value = 0
    uploadError.value = null
    compareAdjustments.value = false
    cropEditing.value = false
    frameImage.value = null
    autoStill.value = null
    autoMotion.value = null
    subscribeAnimation.value = defaultSubscribeAnimationWithPreference()
    refreshSubscribeChannelOptions()
    void hydrateSubscribeChannel()
  }

  function refreshSubscribeChannelOptions(): void {
    subscribeChannelOptions.value = listSubscribeChannelPreferences()
  }

  async function syncSubscribeChannelsFromServer(): Promise<void> {
    try {
      const remote = await api.listSubscribeAnimationChannels()
      mergeSubscribeChannelsFromServer(
        remote.map((channel) => ({
          channelId: channel.channelId,
          channelName: channel.channelName,
          channelUrl: channel.channelUrl,
          subscriberCount: channel.subscriberCount,
          avatarUrl: channel.avatarUrl,
          updatedAt: channel.updatedAt,
        })),
      )
      refreshSubscribeChannelOptions()
    } catch {
      refreshSubscribeChannelOptions()
    }
  }

  function isPristineDraft(): boolean {
    if (mediaKind.value || audioFileName.value) return false
    if (projectRender.value.status !== 'draft') return false
    return name.value.trim() === defaultProject().name
  }

  async function newProject(): Promise<void> {
    if (!hydrated.value) return
    await flushPersist()
    if (isPristineDraft()) {
      applyingProject = true
      detachMedia()
      resetToDefaults()
      frameNotice.value = null
      applyingProject = false
      await persistMeta()
      return
    }
    const id = crypto.randomUUID()
    const now = Date.now()
    applyingProject = true
    detachMedia()
    resetToDefaults()
    projectId.value = id
    createdAt.value = now
    updatedAt.value = now
    projectRender.value = draftRender()
    frameNotice.value = null
    applyingProject = false
    await persistMeta()
    await projectLibrary.saveScreensaverRenderState(id, projectRender.value).catch(() => undefined)
  }

  function clearSourceUrls() {
    if (objectUrl.value) URL.revokeObjectURL(objectUrl.value)
    objectUrl.value = null
  }

  function setDurationPreset(key: string, seconds: number) {
    durationPresetKey.value = key
    durationSeconds.value = seconds
  }

  function setCustomDurationMinutes(minutes: number) {
    durationPresetKey.value = 'custom'
    durationSeconds.value = Math.round(minutes * 60)
  }

  function setResolution(widthValue: number, heightValue: number) {
    outputWidth.value = widthValue
    outputHeight.value = heightValue
  }

  function clearBackgroundAudioInMemory() {
    if (audioUrl.value && audioUrl.value.startsWith('blob:')) URL.revokeObjectURL(audioUrl.value)
    audioFile = null
    audioHasLocalFile.value = false
    audioUrl.value = null
    audioFileName.value = null
    audioFileSize.value = null
    audioDurationSec.value = null
  }

  async function setAudioFile(file: File) {
    const problem = validateScreensaverAudioFile(file)
    if (problem) {
      toast(problem)
      return
    }
    if (file.size > SCREENSAVER_AUDIO_MAX_BYTES) {
      toast(`Background audio must be ${Math.round(SCREENSAVER_AUDIO_MAX_BYTES / (1024 * 1024 * 1024))} GiB or smaller.`)
      return
    }
    audioUploadAbort?.abort()
    const abort = new AbortController()
    audioUploadAbort = abort
    const previousAssetId = audioAssetId.value
    audioAvailability.value = 'uploading'
    audioUploadProgress.value = 0
    audioError.value = null
    audioMode.value = 'upload'
    try {
      if (!serverOnline.value) await platform.refreshServer()
      if (!serverOnline.value) throw new Error('The renderer is offline.')
      const uploaded = await api.uploadScreensaverAudio(
        file,
        (fraction) => {
          audioUploadProgress.value = fraction
        },
        abort.signal,
      )
      if (abort.signal.aborted) return
      clearBackgroundAudioInMemory()
      audioFile = file
      audioHasLocalFile.value = true
      audioUrl.value = URL.createObjectURL(file)
      audioFileName.value = uploaded.name || file.name
      audioFileSize.value = uploaded.size
      audioDurationSec.value = uploaded.duration
      audioAssetId.value = uploaded.id
      audioAvailability.value = 'available'
      audioUploadProgress.value = 1
      if (projectId.value) {
        if (file.size <= AUDIO_IDB_CACHE_MAX_BYTES) {
          try {
            await projectLibrary.saveScreensaverProjectFile(projectId.value, 'audio', file)
            rememberId(audioIds, projectId.value)
          } catch {
            forgetId(audioIds, projectId.value)
            toast('Could not cache audio locally. It stays on the server for this project.', 'info')
          }
        } else {
          forgetId(audioIds, projectId.value)
          void idb.deleteScreensaverKeys([idb.screensaverAudioKey(projectId.value)]).catch(() => undefined)
        }
      }
      if (previousAssetId && previousAssetId !== uploaded.id) {
        await maybeReleaseAudioAsset(previousAssetId)
      }
      toast('Background audio ready.', 'success')
    } catch (error) {
      if (abort.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
        audioAvailability.value = previousAssetId || audioFile ? 'available' : 'idle'
        return
      }
      const message = error instanceof Error ? error.message : 'Audio upload failed.'
      audioError.value = message
      audioAvailability.value = 'error'
      toast(message)
    } finally {
      if (audioUploadAbort === abort) audioUploadAbort = null
    }
  }

  function audioRefProjects() {
    const rows = projects.value.map((item) => ({
      id: item.id,
      audioAssetId: item.id === projectId.value ? audioAssetId.value : item.audioAssetId,
      soundEffects:
        item.id === projectId.value ? currentSoundEffects() : normalizeScreensaverSoundEffects(item.soundEffects),
      soundEffectAssetId: item.soundEffectAssetId,
    }))
    if (projectId.value && !rows.some((item) => item.id === projectId.value)) {
      rows.push({
        id: projectId.value,
        audioAssetId: audioAssetId.value,
        soundEffects: currentSoundEffects(),
        soundEffectAssetId: null as string | null,
      })
    }
    return rows
  }

  /** Delete a server audio asset only when no remaining project (or render retain) needs it. */
  async function maybeReleaseAudioAsset(
    assetId: string | null | undefined,
    exceptProjectId?: string | null,
  ): Promise<void> {
    if (!assetId) return
    if (!canDeleteAudioAsset(audioRefProjects(), assetId, { exceptProjectId })) return
    await api.deleteScreensaverAudio(assetId).catch(() => undefined)
  }

  /** Assign a server audio asset (e.g. transferred from Audio Looper) without re-uploading bytes. */
  async function assignAudioAsset(
    asset: api.ScreensaverAudioAsset,
    options: { replaceConfirm?: boolean } = {},
  ): Promise<boolean> {
    const hasExisting =
      audioMode.value === 'upload' &&
      (audioAvailability.value === 'available' || Boolean(audioAssetId.value) || Boolean(audioFileName.value))
    if (hasExisting && options.replaceConfirm !== false) {
      const ok = await studioConfirm({
        title: t('common.confirm'),
        description: t('screensaver.audio.replaceLooperConfirm'),
        confirmLabel: t('common.confirm'),
        cancelLabel: t('common.cancel'),
      })
      if (!ok) return false
    }
    const previousAssetId = audioAssetId.value
    const activeId = projectId.value
    clearBackgroundAudioInMemory()
    audioAssetId.value = asset.id
    audioFileName.value = asset.name
    audioFileSize.value = asset.size
    audioDurationSec.value = asset.duration
    audioUrl.value = api.screensaverAudioUrl(asset.id)
    audioHasLocalFile.value = false
    audioMode.value = 'upload'
    audioAvailability.value = 'available'
    audioError.value = null
    audioUploadProgress.value = 1
    if (activeId) {
      forgetId(audioIds, activeId)
      void idb.deleteScreensaverKeys([idb.screensaverAudioKey(activeId)]).catch(() => undefined)
    }
    await persistMeta().catch(() => undefined)
    if (previousAssetId && previousAssetId !== asset.id) {
      await maybeReleaseAudioAsset(previousAssetId)
    }
    return true
  }

  /**
   * Attach one shared audio asset to many Screensaver projects without copying bytes.
   * Skips projects that are currently rendering/queued so active job snapshots stay intact.
   */
  async function assignAudioAssetToProjects(
    asset: api.ScreensaverAudioAsset,
    projectIds: string[],
    options: { createNew?: boolean } = {},
  ): Promise<AssignAudioAssetResult> {
    const result: AssignAudioAssetResult = { ok: [], failed: [], skipped: [] }
    const uniqueIds = [...new Set(projectIds.filter(Boolean))]

    if (options.createNew) {
      try {
        await newProject()
        const assigned = await assignAudioAsset(asset, { replaceConfirm: false })
        if (assigned && projectId.value) result.ok.push(projectId.value)
        else result.failed.push({ id: 'new', name: 'New project', reason: 'Could not attach audio.' })
      } catch (error) {
        result.failed.push({
          id: 'new',
          name: 'New project',
          reason: error instanceof Error ? error.message : 'Could not create project.',
        })
      }
    }

    for (const id of uniqueIds) {
      const summary = projects.value.find((item) => item.id === id)
      const name = summary?.name || 'Screensaver project'
      try {
        if (summary && isLiveRenderStatus(summary.render.status)) {
          result.skipped.push({
            id,
            name,
            reason: 'Project is rendering or queued.',
          })
          continue
        }
        if (id === projectId.value) {
          const assigned = await assignAudioAsset(asset, { replaceConfirm: false })
          if (assigned) result.ok.push(id)
          else result.failed.push({ id, name, reason: 'Could not attach audio.' })
          continue
        }

        const saved = await projectLibrary.loadScreensaverProjectRecord(id)
        if (!saved?.id) {
          result.failed.push({ id, name, reason: 'Project is no longer available.' })
          continue
        }
        const previousAssetId = saved.audioAssetId ?? null
        const now = Date.now()
        const updated: SavedScreensaverProject = {
          ...saved,
          audioMode: 'upload',
          audioAssetId: asset.id,
          audioFileName: asset.name,
          audioFileSize: asset.size,
          audioDurationSec: asset.duration,
          updatedAt: now,
        }
        updated.configFingerprint = fingerprintForSaved(updated, null)
        await projectLibrary.saveScreensaverProjectRecord(updated)
        forgetId(audioIds, id)
        void idb.deleteScreensaverKeys([idb.screensaverAudioKey(id)]).catch(() => undefined)
        const render = summary?.render ?? (await projectLibrary.loadScreensaverRenderState(id)) ?? draftRender()
        upsertSummary(summaryFrom(updated, render))
        if (previousAssetId && previousAssetId !== asset.id) {
          await maybeReleaseAudioAsset(previousAssetId)
        }
        result.ok.push(id)
      } catch (error) {
        result.failed.push({
          id,
          name,
          reason: error instanceof Error ? error.message : 'Could not attach audio.',
        })
      }
    }

    return result
  }

  function openSoundSettings(): void {
    settingsInspector.value = 'sound'
    shellTabRequest.value = 'settings'
  }

  function consumeShellTabRequest(): 'source' | 'preview' | 'settings' | null {
    const next = shellTabRequest.value
    shellTabRequest.value = null
    return next
  }

  function clearAudio() {
    audioUploadAbort?.abort()
    audioUploadAbort = null
    const previousAssetId = audioAssetId.value
    const activeId = projectId.value
    clearBackgroundAudioInMemory()
    audioAssetId.value = null
    audioAvailability.value = 'idle'
    audioUploadProgress.value = 0
    audioError.value = null
    if (audioMode.value === 'upload') audioMode.value = 'none'
    if (activeId) {
      forgetId(audioIds, activeId)
      void idb.deleteScreensaverKeys([idb.screensaverAudioKey(activeId)]).catch(() => undefined)
    }
    void (async () => {
      await persistMeta().catch(() => undefined)
      if (previousAssetId) await maybeReleaseAudioAsset(previousAssetId)
    })()
  }

  function setSoundEffectsEnabled(enabled: boolean) {
    soundEffectsEnabled.value = enabled
    if (projectId.value) syncSummarySoundEffects(projectId.value)
  }

  function addSoundEffectEntry() {
    if (!canAddSoundEffectLayer(soundEffectItems.value)) {
      toast('You can add up to 8 sound effects.')
      return
    }
    const item = newSoundEffectItem()
    soundEffectItems.value = [...soundEffectItems.value, item]
    soundEffectRuntime.value[item.id] = createEmptySoundEffectRuntime()
    if (projectId.value) syncSummarySoundEffects(projectId.value)
    void persistMeta()
  }

  function removeSoundEffectEntry(entryId: string) {
    soundEffectUploadAborts.get(entryId)?.abort()
    soundEffectUploadAborts.delete(entryId)
    const removed = soundEffectItems.value.find((item) => item.id === entryId)
    soundEffectItems.value = soundEffectItems.value.filter((item) => item.id !== entryId)
    const runtime = { ...soundEffectRuntime.value }
    delete runtime[entryId]
    soundEffectRuntime.value = runtime
    void (async () => {
      await persistMeta().catch(() => undefined)
      if (removed?.audioFileId) await maybeReleaseAudioAsset(removed.audioFileId)
      if (projectId.value) syncSummarySoundEffects(projectId.value)
    })()
  }

  function setSoundEffectEntryEnabled(entryId: string, enabled: boolean) {
    const idx = soundEffectItems.value.findIndex((item) => item.id === entryId)
    if (idx < 0) return
    soundEffectItems.value[idx] = { ...soundEffectItems.value[idx]!, enabled }
    if (projectId.value) syncSummarySoundEffects(projectId.value)
    void persistMeta()
  }

  function setSoundEffectEntryVolume(entryId: string, volume: number) {
    const idx = soundEffectItems.value.findIndex((item) => item.id === entryId)
    if (idx < 0) return
    const next = Number(volume)
    soundEffectItems.value[idx] = {
      ...soundEffectItems.value[idx]!,
      volume: Number.isFinite(next) ? Math.max(0, Math.min(100, Math.round(next))) : soundEffectItems.value[idx]!.volume,
    }
    void persistMeta()
  }

  async function addSoundEffectFromLibraryEntry(entry: {
    id: string
    name: string
    fileSize: number
    duration: number
    bitrate: number
    sampleRate: number
    channels: number
  }) {
    if (duplicateAssetId(soundEffectItems.value, entry.id)) return
    if (!canAddSoundEffectLayer(soundEffectItems.value)) {
      toast('You can add up to 8 sound effects.')
      return
    }
    if (!soundEffectsEnabled.value) {
      soundEffectsEnabled.value = true
      if (projectId.value) syncSummarySoundEffects(projectId.value)
    }
    const layer = newSoundEffectItem()
    soundEffectItems.value = [...soundEffectItems.value, layer]
    soundEffectRuntime.value[layer.id] = createEmptySoundEffectRuntime()
    await selectSoundEffectAssetForEntry(layer.id, {
      id: entry.id,
      name: entry.name,
      size: entry.fileSize,
      duration: entry.duration,
      bitrate: entry.bitrate,
      sampleRate: entry.sampleRate,
      channels: entry.channels,
    })
  }

  function removeSoundEffectByAssetId(assetId: string) {
    const row = soundEffectItems.value.find((item) => item.audioFileId === assetId)
    if (row) removeSoundEffectEntry(row.id)
  }

  async function selectSoundEffectAssetForEntry(
    entryId: string,
    asset: {
      id: string
      name: string
      size: number
      duration: number
      bitrate?: number
      sampleRate?: number
      channels?: number
    },
  ) {
    if (duplicateAssetId(soundEffectItems.value, asset.id, entryId)) {
      toast('That sound effect is already in the list.')
      return
    }
    const idx = soundEffectItems.value.findIndex((item) => item.id === entryId)
    if (idx < 0) return
    const previousAssetId = soundEffectItems.value[idx]?.audioFileId ?? null
    soundEffectItems.value[idx] = {
      ...soundEffectItems.value[idx]!,
      audioFileId: asset.id,
      fileName: asset.name,
    }
    soundEffectRuntime.value[entryId] = {
      ...(soundEffectRuntime.value[entryId] ?? createEmptySoundEffectRuntime()),
      availability: 'available',
      url: api.screensaverAudioUrl(asset.id),
      fileSize: asset.size,
      durationSec: Number.isFinite(asset.duration) && asset.duration > 0 ? asset.duration : null,
      bitrate: asset.bitrate != null && asset.bitrate > 0 ? asset.bitrate : null,
      sampleRate: asset.sampleRate != null && asset.sampleRate > 0 ? asset.sampleRate : null,
      channels: asset.channels != null && asset.channels > 0 ? asset.channels : null,
      uploadProgress: 1,
      error: null,
    }
    if (projectId.value) syncSummarySoundEffects(projectId.value)
    await persistMeta().catch(() => undefined)
    if (previousAssetId && previousAssetId !== asset.id) await maybeReleaseAudioAsset(previousAssetId)
  }

  async function setSoundEffectFileForEntry(entryId: string, file: File) {
    const problem = validateScreensaverAudioFile(file)
    if (problem) {
      toast(problem)
      return
    }
    soundEffectUploadAborts.get(entryId)?.abort()
    const abort = new AbortController()
    soundEffectUploadAborts.set(entryId, abort)
    const idx = soundEffectItems.value.findIndex((item) => item.id === entryId)
    if (idx < 0) return
    const previousAssetId = soundEffectItems.value[idx]?.audioFileId ?? null
    soundEffectRuntime.value[entryId] = {
      ...(soundEffectRuntime.value[entryId] ?? createEmptySoundEffectRuntime()),
      availability: 'uploading',
      uploadProgress: 0,
      error: null,
    }
    try {
      if (!serverOnline.value) await platform.refreshServer()
      if (!serverOnline.value) throw new Error('The renderer is offline.')
      const uploaded = await api.uploadScreensaverAudio(
        file,
        (fraction) => {
          const runtime = soundEffectRuntime.value[entryId] ?? createEmptySoundEffectRuntime()
          soundEffectRuntime.value[entryId] = { ...runtime, uploadProgress: fraction }
        },
        abort.signal,
      )
      if (abort.signal.aborted) return
      if (uploaded.hasRecipe) throw new Error('Sound effects need a single audio file, not a playlist recipe.')
      if (duplicateAssetId(soundEffectItems.value, uploaded.id, entryId)) {
        throw new Error('That sound effect is already in the list.')
      }
      soundEffectItems.value[idx] = {
        ...soundEffectItems.value[idx]!,
        audioFileId: uploaded.id,
        fileName: uploaded.name || file.name,
      }
      soundEffectRuntime.value[entryId] = {
        availability: 'available',
        url: api.screensaverAudioUrl(uploaded.id),
        fileSize: uploaded.size,
        durationSec: Number.isFinite(uploaded.duration) && uploaded.duration > 0 ? uploaded.duration : null,
        bitrate: uploaded.bitrate ?? null,
        sampleRate: uploaded.sampleRate > 0 ? uploaded.sampleRate : null,
        channels: uploaded.channels > 0 ? uploaded.channels : null,
        uploadProgress: 1,
        error: null,
      }
      if (projectId.value) syncSummarySoundEffects(projectId.value)
      await persistMeta().catch(() => undefined)
      if (previousAssetId && previousAssetId !== uploaded.id) await maybeReleaseAudioAsset(previousAssetId)
    } catch (error) {
      if (abort.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
        soundEffectRuntime.value[entryId] = {
          ...(soundEffectRuntime.value[entryId] ?? createEmptySoundEffectRuntime()),
          availability: previousAssetId ? 'available' : 'idle',
        }
        return
      }
      const message = error instanceof Error ? error.message : 'Audio upload failed.'
      soundEffectRuntime.value[entryId] = {
        ...(soundEffectRuntime.value[entryId] ?? createEmptySoundEffectRuntime()),
        availability: 'error',
        error: message,
      }
      toast(message)
    } finally {
      if (soundEffectUploadAborts.get(entryId) === abort) soundEffectUploadAborts.delete(entryId)
    }
  }

  function placeForSource() {
    const frameId = composition.value.frameId
    const placed =
      mediaKind.value === 'image'
        ? compositionForImageUpload(fit.value, width.value, height.value, outputWidth.value, outputHeight.value, backgroundColor.value)
        : compositionForFit(fit.value, width.value, height.value, outputWidth.value, outputHeight.value, backgroundColor.value)
    composition.value = {
      ...placed,
      frameId,
    }
    history.value = [cloneComposition(composition.value)]
    historyIndex.value = 0
  }

  function replaceComposition(value: ScreensaverComposition) {
    composition.value = clampComposition({ ...composition.value, ...value, adjustments: { ...composition.value.adjustments, ...value.adjustments }, background: { ...composition.value.background, ...value.background }, crop: { ...composition.value.crop, ...value.crop } })
  }

  function replaceSubscribeAnimation(value: Partial<SubscribeAnimationSettings>) {
    subscribeAnimation.value = sanitizeSubscribeAnimation({ ...subscribeAnimation.value, ...value })
  }

  /** Apply the localStorage-selected channel, then warm avatar + animation cache. */
  async function hydrateSubscribeChannel(): Promise<void> {
    await syncSubscribeChannelsFromServer()
    const selectedId = getSelectedSubscribeChannelId()
    const pref = selectedId ? selectSubscribeChannelPreference(selectedId) : null
    if (pref) {
      subscribeAnimation.value = applyChannelPreferenceToSettings(subscribeAnimation.value, pref)
    }
    refreshSubscribeChannelOptions()
    const current = subscribeAnimation.value
    if (!current.channelId) return
    try {
      const meta = await api.fetchSubscribeAnimationChannel(current.channelId)
      const local = readSubscribeChannelPreference(current.channelId)
      const serverUpdated = meta?.updatedAt ?? 0
      const localUpdated = local?.updatedAt ?? 0
      if (meta && serverUpdated >= localUpdated) {
        const next = sanitizeSubscribeAnimation({
          ...current,
          channelName: meta.channelName ?? current.channelName,
          channelUrl: meta.channelUrl ?? current.channelUrl,
          channelAvatarUrl: meta.avatarUrl ?? current.channelAvatarUrl,
          channelSubscriberCount: meta.subscriberCount ?? current.channelSubscriberCount,
        })
        subscribeAnimation.value = next
        // Keep the same selected channel; only refresh stored metadata.
        rememberSubscribeChannelFromSettings(next)
      } else if (local) {
        subscribeAnimation.value = applyChannelPreferenceToSettings(current, local)
      }
    } catch {
      // Keep the selected localStorage channel as-is.
    }
    refreshSubscribeChannelOptions()
    await preloadSubscribeChannelAvatar(
      subscribeAnimation.value.channelAvatarUrl,
      subscribeAnimation.value.channelId,
    )
    await refreshSubscribeCacheKey()
    void ensureSelectedSubscribeAnimationPrepared(8)
  }

  async function selectSubscribeChannel(channelId: string): Promise<void> {
    const pref = selectSubscribeChannelPreference(channelId)
    if (!pref) {
      toast('That channel is no longer saved.', 'info')
      refreshSubscribeChannelOptions()
      return
    }
    // Persist selection immediately so refresh / New project restore this channel.
    rememberSubscribeChannelFromSettings(
      applyChannelPreferenceToSettings(subscribeAnimation.value, pref),
    )
    subscribeAnimation.value = applyChannelPreferenceToSettings(subscribeAnimation.value, pref)
    refreshSubscribeChannelOptions()
    void persistMeta()
    await hydrateSubscribeChannel()
  }

  async function refreshSubscribeCacheKey(): Promise<string | null> {
    try {
      const { key } = await resolveCurrentSubscribeCacheKey(subscribeAnimation.value, outputWidth.value)
      subscribeCacheKey.value = key
      const status = await api.fetchSubscribeAnimationCacheStatus(key)
      if (status.ready) markSubscribeCacheReady(key)
      return key
    } catch {
      return null
    }
  }

  async function ensureSelectedSubscribeAnimationPrepared(priority = 5): Promise<void> {
    if (!subscribeAnimation.value.enabled) return
    if (mediaKind.value && mediaKind.value !== 'image') return
    if (isDynamicSubscribeAnimationStyle(subscribeAnimation.value.style) && !subscribeAnimation.value.channelId) {
      await refreshSubscribeCacheKey()
      return
    }
    try {
      await queueSubscribeAnimationPrepare(subscribeAnimation.value, outputWidth.value, { priority })
      await refreshSubscribeCacheKey()
    } catch {
      // Background prep failures are non-blocking.
    }
  }

  async function refreshSubscribeCacheStats(): Promise<void> {
    try {
      subscribeCacheStats.value = await api.fetchSubscribeAnimationCacheStats()
      await syncSubscribeChannelsFromServer()
    } catch {
      subscribeCacheStats.value = null
      refreshSubscribeChannelOptions()
    }
  }

  async function prepareStaticSubscribeAnimations(): Promise<void> {
    subscribeCacheBusy.value = true
    try {
      await prepareDefaultStaticAnimations(SUBSCRIBE_ANIMATION_STATIC_CACHE_WIDTH)
      await refreshSubscribeCacheStats()
      toast('Static subscribe animations are preparing in the background.', 'info')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not prepare static animations.')
    } finally {
      subscribeCacheBusy.value = false
    }
  }

  async function rebuildSelectedSubscribeAnimation(): Promise<void> {
    subscribeCacheBusy.value = true
    try {
      await rebuildSubscribeAnimation(subscribeAnimation.value, outputWidth.value)
      await refreshSubscribeCacheKey()
      await refreshSubscribeCacheStats()
      toast('Selected subscribe animation is rebuilding.', 'info')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not rebuild the animation cache.')
    } finally {
      subscribeCacheBusy.value = false
    }
  }

  async function clearSubscribeAnimationCacheScope(scope: 'all' | 'static' | 'channel'): Promise<void> {
    const descriptionByScope = {
      all: t('screensaver.subscribeCache.clearAll'),
      static: t('screensaver.subscribeCache.clearStatic'),
      channel: t('screensaver.subscribeCache.clearChannel'),
    } as const
    const ok = await studioConfirm({
      title: t('common.confirm'),
      description: descriptionByScope[scope],
      confirmLabel: t('common.confirm'),
      cancelLabel: t('common.cancel'),
      destructive: true,
    })
    if (!ok) return
    if (scope === 'channel' && !subscribeAnimation.value.channelId) {
      toast('Fetch a YouTube channel first.', 'info')
      return
    }
    subscribeCacheBusy.value = true
    try {
      await api.clearSubscribeAnimationCache({
        scope,
        channelId: scope === 'channel' ? subscribeAnimation.value.channelId ?? undefined : undefined,
      })
      subscribeCacheKey.value = null
      await refreshSubscribeCacheKey()
      await refreshSubscribeCacheStats()
      toast('Subscribe animation cache cleared.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not clear the cache.')
    } finally {
      subscribeCacheBusy.value = false
    }
  }

  async function fetchSubscribeChannelFromUrl(rawUrl?: string) {
    const target = (rawUrl ?? subscribeAnimation.value.channelUrl).trim()
    if (!target) {
      toast('Paste a YouTube channel or video link first.', 'info')
      return
    }
    subscribeChannelLookupLoading.value = true
    try {
      const { settings, lookup } = await registerSubscribeChannelFromYoutubeUrl(target, {
        channelCardTheme: subscribeAnimation.value.channelCardTheme,
        prepareCacheWidth:
          subscribeAnimation.value.style === 'channel-card' ? outputWidth.value : null,
      })
      replaceSubscribeAnimation({
        channelUrl: settings.channelUrl,
        channelId: settings.channelId,
        channelName: settings.channelName || subscribeAnimation.value.channelName,
        channelAvatarUrl: settings.channelAvatarUrl,
        channelSubscriberCount: settings.channelSubscriberCount,
      })
      refreshSubscribeChannelOptions()
      toast(lookup.channelName ? `Loaded ${lookup.channelName}.` : 'Channel info updated.', 'success')
      if (settings.channelId && subscribeAnimation.value.style === 'channel-card') {
        void ensureSelectedSubscribeAnimationPrepared(10)
      }
    } catch (error) {
      if (subscribeAnimation.value.channelId) {
        toast(
          error instanceof Error
            ? `${error.message} Keeping the selected channel.`
            : 'Could not refresh YouTube. Keeping the selected channel.',
          'info',
        )
        void ensureSelectedSubscribeAnimationPrepared(10)
      } else {
        toast(error instanceof Error ? error.message : 'Could not load channel info.')
      }
    } finally {
      subscribeChannelLookupLoading.value = false
    }
  }

  onSubscribeChannelsChanged(() => {
    refreshSubscribeChannelOptions()
    // Prefer the project’s current channel; fall back to the registry default.
    const projectId = subscribeAnimation.value.channelId
    const pref = projectId
      ? readSubscribeChannelPreference(projectId)
      : readSubscribeChannelPreference(getSelectedSubscribeChannelId())
    if (!pref) return
    const next = applyChannelPreferenceToSettings(subscribeAnimation.value, pref)
    subscribeAnimation.value = next
    void preloadSubscribeChannelAvatar(next.channelAvatarUrl, next.channelId)
    void refreshSubscribeCacheKey().then(() => {
      if (next.enabled && next.style === 'channel-card') void ensureSelectedSubscribeAnimationPrepared(8)
    })
  })

  watch(
    () => subscribeAnimation.value.channelAvatarUrl,
    (url) => {
      void preloadSubscribeChannelAvatar(url, subscribeAnimation.value.channelId)
    },
  )

  watch(
    () => [
      subscribeAnimation.value.enabled,
      subscribeAnimation.value.style,
      subscribeAnimation.value.sizePercent,
      subscribeAnimation.value.edgeDistance,
      subscribeAnimation.value.channelId,
      subscribeAnimation.value.channelName,
      subscribeAnimation.value.channelSubscriberCount,
      subscribeAnimation.value.channelCardTheme,
      subscribeAnimation.value.channelAvatarUrl,
      outputWidth.value,
    ],
    () => {
      void refreshSubscribeCacheKey().then(() => {
        if (subscribeAnimation.value.enabled) void ensureSelectedSubscribeAnimationPrepared(5)
      })
    },
  )

  function commitComposition() {
    const next = cloneComposition(composition.value)
    const stack = history.value.slice(0, historyIndex.value + 1)
    const last = stack[stack.length - 1]
    if (last && JSON.stringify(last) === JSON.stringify(next)) return
    stack.push(next)
    history.value = stack.slice(-50)
    historyIndex.value = history.value.length - 1
  }

  function undo() {
    if (historyIndex.value <= 0) return
    historyIndex.value -= 1
    composition.value = cloneComposition(history.value[historyIndex.value]!)
  }

  function redo() {
    if (historyIndex.value >= history.value.length - 1) return
    historyIndex.value += 1
    composition.value = cloneComposition(history.value[historyIndex.value]!)
  }

  function fitContain() {
    const placement = placementForFit('contain', width.value || 1, height.value || 1, outputWidth.value, outputHeight.value, composition.value.crop)
    fit.value = 'contain'
    replaceComposition({ ...composition.value, ...placement })
    commitComposition()
  }

  function fitCover() {
    const placement = placementForFit('cover', width.value || 1, height.value || 1, outputWidth.value, outputHeight.value, composition.value.crop)
    fit.value = 'cover'
    replaceComposition({ ...composition.value, ...placement, background: { ...composition.value.background, mode: 'color' } })
    commitComposition()
  }

  function centerHorizontal() {
    replaceComposition({ ...composition.value, x: (1 - composition.value.width) / 2 })
    commitComposition()
  }

  function centerVertical() {
    replaceComposition({ ...composition.value, y: (1 - composition.value.height) / 2 })
    commitComposition()
  }

  function resetTransform() {
    replaceComposition({
      ...composition.value,
      ...placementForFit('contain', width.value || 1, height.value || 1, outputWidth.value, outputHeight.value, composition.value.crop),
      rotation: 0,
      flipH: false,
      flipV: false,
      opacity: 1,
    })
    commitComposition()
  }

  function setCropAspect(aspect: CropAspect, sourceW: number, sourceH: number) {
    if (aspect === 'free') {
      replaceComposition({ ...composition.value, cropAspect: aspect })
      commitComposition()
      return
    }
    const ratio = aspectRatio(aspect, sourceW, sourceH, composition.value.customAspectW, composition.value.customAspectH)
    if (!ratio || sourceW < 1 || sourceH < 1) {
      replaceComposition({ ...composition.value, cropAspect: aspect })
      commitComposition()
      return
    }
    replaceComposition({ ...composition.value, cropAspect: aspect, crop: cropForAspect(ratio * (sourceH / sourceW)) })
    commitComposition()
  }

  function resetCrop() {
    replaceComposition({ ...composition.value, crop: { x: 0, y: 0, w: 1, h: 1 }, cropAspect: 'free' })
    commitComposition()
  }

  function cropRatio(sourceW: number, sourceH: number): number | null {
    return aspectRatio(composition.value.cropAspect, sourceW, sourceH, composition.value.customAspectW, composition.value.customAspectH)
  }

  function setProfile(next: ScreensaverProfile) {
    profile.value = next
    if (effectiveRenderingMode.value === 'fast-vfr') fps.value = profileFps(next)
  }

  function setRenderingMode(next: ScreensaverRenderMode) {
    renderingMode.value = next
    if (next === 'optimized-cfr') {
      if (!(SCREENSAVER_CFR_FPS as readonly number[]).includes(fps.value)) fps.value = DEFAULT_CFR_FPS
      // Optimized CFR is static-image only; video/loop exports use effectiveRenderingMode → fast-vfr.
    } else if (!(SCREENSAVER_FPS as readonly number[]).includes(fps.value)) {
      fps.value = profileFps(profile.value)
    }
  }

  function setCfrQuality(next: ScreensaverCfrQuality) {
    cfrQuality.value = next
  }

  function resetAdjustments() {
    replaceComposition({ ...composition.value, adjustments: defaultComposition().adjustments })
    commitComposition()
  }

  function setFit(next: ScreensaverFit) {
    fit.value = next
    if (next === 'blur') {
      const placement = placementForFit('contain', width.value || 1, height.value || 1, outputWidth.value, outputHeight.value, composition.value.crop)
      replaceComposition({ ...composition.value, ...placement, background: { ...composition.value.background, mode: 'blur', blur: 100 } })
    } else if (next === 'cover') {
      fitCover()
      return
    } else {
      const placement = placementForFit('contain', width.value || 1, height.value || 1, outputWidth.value, outputHeight.value, composition.value.crop)
      replaceComposition({ ...composition.value, ...placement, background: { ...composition.value.background, mode: 'color' } })
    }
    commitComposition()
  }

  async function loadEncoders() {
    try {
      const catalog = await api.screensaverEncoders()
      encoderOptions.value = catalog.encoders
      autoStill.value = catalog.autoStill
      autoMotion.value = catalog.autoMotion
    } catch {
      encoderOptions.value = []
    }
  }

  async function loadFrameOverlay(): Promise<HTMLImageElement | null> {
    const id = composition.value.frameId
    if (id === 'none') return null
    if (frameImage.value) return frameImage.value
    return loadHtmlImage(frameImageUrl(id))
  }

  function setPreviewRenderer(mode: PreviewRendererMode): void {
    previewRenderer.value = mode
    if (mode === 'webgl2') {
      try {
        sessionStorage.removeItem('ribo-screensaver-webgl-failed')
      } catch {
        // ignore
      }
    }
  }

  function setPreviewRendererActive(backend: ScreensaverRendererBackend | 'none'): void {
    previewRendererActive.value = backend
  }

  function setPreviewInteracting(active: boolean): void {
    previewInteracting.value = active
    if (active) {
      window.clearTimeout(previewInteractTimer)
      return
    }
    window.clearTimeout(previewInteractTimer)
    previewInteractTimer = window.setTimeout(() => {
      previewInteracting.value = false
    }, 150)
  }

  async function buildExportBlobsForSnapshot(
    snapshot: ScreensaverExportSnapshot,
  ): Promise<{ compositionBlob: Blob | null; frameBlob: Blob | null; maskBlob: Blob | null }> {
    const frame =
      snapshot.frameId !== 'none' ? await loadHtmlImage(frameImageUrl(snapshot.frameId)) : null
    let compositionBlob: Blob | null = null
    if (snapshot.mediaKind === 'image' && snapshot.objectUrl) {
      const image = await loadHtmlImage(snapshot.objectUrl)
      const bitmap = await createImageBitmap(image)
      compositionBlob = await composeExportPng({
        bitmap,
        width: snapshot.outputWidth,
        height: snapshot.outputHeight,
        composition: snapshot.composition,
        frame,
      })
    }
    let frameBlob: Blob | null = null
    if (snapshot.mediaKind === 'video' && snapshot.frameId !== 'none' && isBuiltinFrameId(snapshot.frameId)) {
      const url = resolveBuiltinFrameUrl(snapshot.frameId)
      if (url) {
        const response = await fetch(url)
        if (response.ok) frameBlob = await response.blob()
      }
    }
    return { compositionBlob, frameBlob, maskBlob: null }
  }

  function enqueueScreensaverExportJob(input: {
    capturedProjectId: string
    displayName: string
    downloadFilename: string
    fingerprint: string
    kind: 'image' | 'video'
    snapshot: ScreensaverExportSnapshot
    projectJson: Record<string, unknown>
    snapshotAnimSettings: SubscribeAnimationSettings
    snapshotAudioFile: File | null
    snapshotAudioAssetId: string | null
    revokeObjectUrl?: string | null
  }): boolean {
    const {
      capturedProjectId,
      displayName,
      downloadFilename,
      fingerprint,
      kind,
      snapshot,
      projectJson,
      snapshotAnimSettings,
      snapshotAudioFile,
      snapshotAudioAssetId,
      revokeObjectUrl,
    } = input

    const queued = exportQueue.enqueue({
      app: 'screensaver',
      displayName,
      downloadFilename,
      projectId: capturedProjectId,
      onTrack: (trackId) => adoptTrack(capturedProjectId, trackId),
      toast,
      onError: (text) => toast(text, 'error'),
      submit: async (signal, onUpdate) => {
        try {
          const animationEnabled =
            snapshotAnimSettings.enabled && (kind === 'image' || kind === 'video')
          const reportPrepare = (
            steps: { composition: number; animation: number; upload: number },
            message: string,
            stage: string,
          ) => {
            onUpdate({
              phase: 'preparing',
              progress: screensaverPrepareUiProgress(animationEnabled, steps),
              message,
              stage,
            })
          }

          reportPrepare({ composition: 0, animation: 0, upload: 0 }, 'Preparing composition', 'Preparing composition')
          if (snapshotAudioAssetId) {
            const meta = await api.fetchScreensaverAudioMeta(snapshotAudioAssetId)
            if (!meta) {
              throw new Error('The background audio file is no longer available. Choose the audio again before exporting.')
            }
          }
          reportPrepare({ composition: 0.35, animation: 0, upload: 0 }, 'Preparing composition', 'Preparing composition')
          const blobs = await buildExportBlobsForSnapshot(snapshot)
          if (signal.aborted) throw new DOMException('The export was cancelled.', 'AbortError')
          reportPrepare({ composition: 1, animation: 0, upload: 0 }, 'Composition ready', 'Preparing composition')

          let animationFrameBlobs: Blob[] | null = null
          if (animationEnabled) {
            await preloadSubscribeChannelAvatar(
              snapshotAnimSettings.channelAvatarUrl,
              snapshotAnimSettings.channelId,
            )
            reportPrepare(
              { composition: 1, animation: 0.05, upload: 0 },
              'Resolving subscribe animation cache.',
              'Preparing animation',
            )
            const prepared = await getOrRenderSubscribeAnimation(
              snapshotAnimSettings,
              snapshot.outputWidth,
              (done, total) => {
                const fraction = total > 0 ? done / total : 1
                reportPrepare(
                  { composition: 1, animation: Math.max(0.05, fraction), upload: 0 },
                  `Rendering subscribe animation (${done}/${total}).`,
                  'Preparing animation',
                )
              },
              signal,
            )
            if (signal.aborted) throw new DOMException('The export was cancelled.', 'AbortError')
            if (prepared.cacheKey) {
              projectJson.animationCacheKey = prepared.cacheKey
              animationFrameBlobs = null
              reportPrepare(
                { composition: 1, animation: 1, upload: 0 },
                'Subscribe animation cache ready.',
                'Preparing animation',
              )
            } else {
              animationFrameBlobs = prepared.frames
              const animBytes = (animationFrameBlobs ?? []).reduce((sum, blob) => sum + blob.size, 0)
              if (animBytes > SUBSCRIBE_ANIMATION_UPLOAD_BUDGET_BYTES) {
                throw new Error('Subscribe animation frames are too large. Lower the size and try again.')
              }
              reportPrepare(
                { composition: 1, animation: 1, upload: 0 },
                'Subscribe animation frames ready.',
                'Preparing animation',
              )
            }
          }
          return submitScreensaverExport({
            ...blobs,
            animationFrameBlobs,
            projectJson,
            audioFile: snapshotAudioFile,
            animationEnabled,
            signal,
            onUpdate,
          })
        } finally {
          if (revokeObjectUrl) URL.revokeObjectURL(revokeObjectUrl)
        }
      },
    })

    if (queued) exportFingerprints.set(capturedProjectId, fingerprint)
    else if (revokeObjectUrl) URL.revokeObjectURL(revokeObjectUrl)
    return queued
  }

  async function startExport() {
    if (exportBlocker.value) return
    if (outputWidth.value >= 3840 && durationSeconds.value >= 2 * 3600) {
      toast('4K exports over two hours can produce very large files and long renders.', 'info')
    }
    const filename = name.value.trim() || 'screensaver'
    const mediaId = serverId.value
    const kind = mediaKind.value
    if (!mediaId || !kind) return
    const downloadFilename = buildExportDownloadName({
      projectName: filename,
      appName: 'Screensaver',
      resolution: `${outputWidth.value}x${outputHeight.value}`,
      extension: 'mp4',
    })

    const snapshot: ScreensaverExportSnapshot = {
      filename,
      mediaId,
      mediaKind: kind,
      objectUrl: objectUrl.value,
      outputWidth: outputWidth.value,
      outputHeight: outputHeight.value,
      composition: cloneComposition(composition.value),
      frameId: composition.value.frameId,
    }
    const animSettings = structuredClone(toRaw(subscribeAnimation.value))
    const projectJson = buildExportProjectJson()
    const snapshotAudioFile = audioMode.value === 'upload' && !audioAssetId.value ? audioFile : null
    const snapshotAudioAssetId = audioMode.value === 'upload' ? audioAssetId.value : null
    if (snapshotAudioAssetId) projectJson.audioAssetId = snapshotAudioAssetId

    enqueueScreensaverExportJob({
      capturedProjectId: projectId.value,
      displayName: filename,
      downloadFilename,
      fingerprint: currentExportFingerprint.value,
      kind,
      snapshot,
      projectJson,
      snapshotAnimSettings: animSettings,
      snapshotAudioFile,
      snapshotAudioAssetId,
    })
  }

  function remainingExportQueueSlots(): number {
    const activeOrWaiting = exportQueue.jobs.value.filter(
      (job) => isActiveExportPhase(job.state.phase) || job.state.phase === 'idle',
    ).length
    return Math.max(0, MAX_SCREENSAVER_EXPORT_JOBS - activeOrWaiting)
  }

  function projectAlreadyQueued(id: string): boolean {
    return exportQueue.jobs.value.some(
      (job) => job.projectId === id && (isActiveExportPhase(job.state.phase) || job.state.phase === 'idle'),
    )
  }

  function collectExportAllCandidates(): ExportAllCandidate[] {
    return projectCards.value.map((card) => {
      const isActive = card.id === projectId.value
      const audioBusy =
        isActive &&
        (audioAvailability.value === 'uploading' || audioAvailability.value === 'validating')
      const audioAvailable = isActive
        ? audioAvailability.value === 'available' && Boolean(audioAssetId.value || audioFile)
        : Boolean(card.audioAssetId) || audioIds.value.includes(card.id)
      const savedMode = isActive ? mode.value : undefined
      const savedRenderingMode = isActive ? effectiveRenderingMode.value : undefined
      const summary = projects.value.find((item) => item.id === card.id)
      return {
        id: card.id,
        name: card.name,
        mediaKind: card.mediaKind,
        serverId: card.serverId,
        sourceMissing: card.sourceMissing,
        uploadReady: card.upload.state === 'ready' && Boolean(card.serverId),
        renderStatus: card.render.status,
        mode: (savedMode ?? 'static') as 'static' | 'loop',
        renderingMode: savedRenderingMode ?? (card.mediaKind === 'video' ? 'fast-vfr' : renderingMode.value),
        durationSeconds: card.durationSeconds,
        audioMode: card.audioMode,
        audioAvailable: card.audioMode !== 'upload' || audioAvailable,
        audioBusy,
        soundEffectUnavailable:
          isActive && soundEffectExportBlocker(currentSoundEffects(), soundEffectRuntime.value) !== null,
        frameMissing: card.frameMissing,
        subscribeAnimation: isActive ? subscribeAnimation.value : undefined,
        duplicateExport: Boolean(
          exportFingerprints.get(card.id) &&
            (isActive
              ? currentExportFingerprint.value === exportFingerprints.get(card.id)
              : summary?.configFingerprint && summary.configFingerprint === exportFingerprints.get(card.id)),
        ),
        alreadyQueuedInClient: projectAlreadyQueued(card.id),
      }
    })
  }

  async function enrichExportCandidate(candidate: ExportAllCandidate): Promise<ExportAllCandidate> {
    if (candidate.id === projectId.value) return candidate
    const saved = await projectLibrary.loadScreensaverProjectRecord(candidate.id)
    if (!saved) return candidate
    const audioAvailable =
      saved.audioMode !== 'upload' ||
      Boolean(saved.audioAssetId) ||
      audioIds.value.includes(candidate.id)
    let audioBusy = false
    if (saved.audioMode === 'upload' && saved.audioAssetId) {
      try {
        const meta = await api.fetchScreensaverAudioMeta(saved.audioAssetId)
        if (!meta) {
          return { ...candidate, audioAvailable: audioIds.value.includes(candidate.id), mode: saved.mode, renderingMode: saved.renderingMode ?? 'fast-vfr', subscribeAnimation: saved.subscribeAnimation }
        }
      } catch {
        audioBusy = false
      }
    }
    const fingerprint = fingerprintForSaved(saved, null)
    const soundEffects = normalizeScreensaverSoundEffects(saved.soundEffects)
    let soundEffectUnavailable = false
    if (soundEffects.enabled) {
      const active = soundEffects.items.filter((item) => item.enabled)
      if (active.some((item) => !item.audioFileId)) {
        soundEffectUnavailable = true
      } else {
        for (const item of active) {
          if (!item.audioFileId) continue
          try {
            const effect = await api.fetchScreensaverAudioMeta(item.audioFileId)
            if (!effect || effect.hasRecipe) soundEffectUnavailable = true
          } catch {
            soundEffectUnavailable = true
          }
        }
      }
    }
    return {
      ...candidate,
      mode: saved.mode,
      renderingMode: saved.renderingMode ?? 'fast-vfr',
      durationSeconds: saved.durationSeconds,
      audioMode: saved.audioMode,
      audioAvailable,
      audioBusy,
      subscribeAnimation: saved.subscribeAnimation,
      soundEffectUnavailable,
      duplicateExport: Boolean(fingerprint && exportFingerprints.get(candidate.id) === fingerprint),
      frameMissing: frameIsMissing(saved.composition?.frameId ?? 'none'),
    }
  }

  async function buildExportAllPlan(): Promise<{
    eligible: ExportAllDecision[]
    skipped: Extract<ExportAllDecision, { kind: 'skipped' }>[]
  }> {
    const base = collectExportAllCandidates()
    const enriched: ExportAllCandidate[] = []
    for (const candidate of base) {
      enriched.push(await enrichExportCandidate(candidate))
    }
    return planExportAll(enriched, { remainingQueueSlots: remainingExportQueueSlots() })
  }

  async function startExportForSavedProject(
    id: string,
    downloadFilename: string,
  ): Promise<boolean> {
    if (id === projectId.value) {
      if (exportBlocker.value) return false
      const filename = name.value.trim() || 'screensaver'
      const mediaId = serverId.value
      const kind = mediaKind.value
      if (!mediaId || !kind) return false
      const snapshot: ScreensaverExportSnapshot = {
        filename,
        mediaId,
        mediaKind: kind,
        objectUrl: objectUrl.value,
        outputWidth: outputWidth.value,
        outputHeight: outputHeight.value,
        composition: cloneComposition(composition.value),
        frameId: composition.value.frameId,
      }
      const animSettings = structuredClone(toRaw(subscribeAnimation.value))
      const projectJson = buildExportProjectJson()
      const snapshotAudioFile = audioMode.value === 'upload' && !audioAssetId.value ? audioFile : null
      const snapshotAudioAssetId = audioMode.value === 'upload' ? audioAssetId.value : null
      if (snapshotAudioAssetId) projectJson.audioAssetId = snapshotAudioAssetId
      return enqueueScreensaverExportJob({
        capturedProjectId: id,
        displayName: filename,
        downloadFilename,
        fingerprint: currentExportFingerprint.value,
        kind,
        snapshot,
        projectJson,
        snapshotAnimSettings: animSettings,
        snapshotAudioFile,
        snapshotAudioAssetId,
      })
    }

    const saved = await projectLibrary.loadScreensaverProjectRecord(id)
    if (!saved?.id || !saved.serverId || !saved.mediaKind) return false
    if (isLiveRenderStatus((projects.value.find((item) => item.id === id)?.render ?? draftRender()).status)) {
      return false
    }
    if (projectAlreadyQueued(id)) return false

    let objectUrlForExport: string | null = null
    let revokeObjectUrl: string | null = null
    let snapshotAudioFile: File | null = null
    if (saved.mediaKind === 'image') {
      const source =
        id === projectId.value && sourceFile
          ? sourceFile
          : await projectLibrary.loadScreensaverProjectFile(id, 'source').then((stored) =>
              stored ? new File([stored.blob], stored.name, { type: stored.type || 'application/octet-stream' }) : null,
            )
      if (!source) return false
      objectUrlForExport = URL.createObjectURL(source)
      revokeObjectUrl = objectUrlForExport
    }

    if (saved.audioMode === 'upload' && !saved.audioAssetId) {
      const audio = await projectLibrary.loadScreensaverProjectFile(id, 'audio')
      if (audio) snapshotAudioFile = new File([audio.blob], audio.name, { type: audio.type || 'audio/mpeg' })
    }

    const savedComposition = saved.composition
      ? clampComposition(saved.composition)
      : compositionForFit(
          saved.fit,
          saved.width || 1,
          saved.height || 1,
          saved.outputWidth,
          saved.outputHeight,
          saved.backgroundColor,
        )
    const animSettings = saved.subscribeAnimation
      ? sanitizeSubscribeAnimation(saved.subscribeAnimation)
      : defaultSubscribeAnimation()
    const projectJson = buildExportProjectJsonFromSaved(saved)
    const snapshotAudioAssetId = saved.audioMode === 'upload' ? saved.audioAssetId ?? null : null
    if (snapshotAudioAssetId) projectJson.audioAssetId = snapshotAudioAssetId
    const fingerprint = fingerprintForSaved(saved, snapshotAudioFile)

    const snapshot: ScreensaverExportSnapshot = {
      filename: saved.name.trim() || 'screensaver',
      mediaId: saved.serverId,
      mediaKind: saved.mediaKind,
      objectUrl: objectUrlForExport,
      outputWidth: saved.outputWidth,
      outputHeight: saved.outputHeight,
      composition: savedComposition,
      frameId: savedComposition.frameId,
    }

    return enqueueScreensaverExportJob({
      capturedProjectId: id,
      displayName: saved.name.trim() || 'screensaver',
      downloadFilename,
      fingerprint,
      kind: saved.mediaKind,
      snapshot,
      projectJson,
      snapshotAnimSettings: animSettings,
      snapshotAudioFile,
      snapshotAudioAssetId,
      revokeObjectUrl,
    })
  }

  async function exportAllProjects(projectIds?: string[]): Promise<{
    submitted: number
    started: number
    queued: number
    skipped: number
  }> {
    if (!serverOnline.value) {
      toast('The renderer is offline.', 'info')
      return { submitted: 0, started: 0, queued: 0, skipped: 0 }
    }
    await flushPersist()
    const plan = await buildExportAllPlan()
    const selected =
      projectIds && projectIds.length > 0
        ? plan.eligible.filter((item) => projectIds.includes(item.id))
        : plan.eligible
    const deselected = plan.eligible.length - selected.length
    const filenames = uniqueDownloadFilenames(selected.map((item) => item.name))
    const hadActiveBefore = exportQueue.jobs.value.some(
      (job) => isActiveExportPhase(job.state.phase) || job.state.phase === 'idle',
    )
    let submitted = 0
    for (let index = 0; index < selected.length; index += 1) {
      const item = selected[index]!
      const ok = await startExportForSavedProject(item.id, filenames[index] || `${item.name}.mp4`)
      if (ok) submitted += 1
    }
    const started = !hadActiveBefore && submitted > 0 ? 1 : 0
    const queued = Math.max(0, submitted - started)
    const skipped = plan.skipped.length + deselected + (selected.length - submitted)
    const notice = exportAllNotificationMessage({ submitted, started, queued, skipped })
    toast(notice.text, notice.tone)
    return { submitted, started, queued, skipped }
  }

  function cancelExport() {
    exportQueue.cancelFrontActive()
  }

  function exportWithCpu() {
    encoder.value = 'cpu'
    void startExport()
  }

  function exportStateFromSaved(render: ScreensaverRenderState): ExportState {
    const base = idleExport()
    if (render.status === 'draft') return base
    const phase =
      render.status === 'queued'
        ? 'queued'
        : render.status === 'rendering'
          ? 'rendering'
          : render.status === 'completed'
            ? 'done'
            : render.status === 'failed'
              ? 'error'
              : 'cancelled'
    return {
      ...base,
      phase,
      progress: render.progress,
      message:
        render.error ||
        (phase === 'done' ? 'Export complete.' : phase === 'error' ? 'Export failed.' : phase === 'cancelled' ? 'Export cancelled.' : 'Rendering…'),
      error: render.status === 'failed' ? render.error : null,
      downloadUrl: render.outputMissing ? null : render.outputUrl,
      jobId: render.jobId,
    }
  }

  async function openProject(id: string): Promise<boolean> {
    consumePendingScreensaverProject(id)
    if (id === projectId.value) {
      if (!projects.value.some((item) => item.id === id)) await persistMeta()
      return true
    }
    if (!projects.value.some((item) => item.id === id)) {
      const saved = await projectLibrary.loadScreensaverProjectRecord(id)
      if (!saved?.id) {
        toast('That screensaver project is no longer available.')
        return false
      }
      const render = (await projectLibrary.loadScreensaverRenderState(id)) ?? draftRender()
      upsertSummary(summaryFrom(saved, render))
    }
    await flushPersist()
    const opened = await loadProjectIntoEditor(id)
    if (!opened) {
      toast('That screensaver project is no longer available.')
      return false
    }
    const summary = projects.value.find((item) => item.id === id)
    if (summary) {
      const next = await refreshRenderRecord(id, summary.render)
      upsertSummary({ ...summary, render: next })
      projectRender.value = next
      void projectLibrary.saveScreensaverRenderState(id, next).catch(() => undefined)
    }
    return true
  }

  async function renameProject(id: string, rawName: string): Promise<void> {
    const nextName = rawName.trim().slice(0, 80)
    if (!nextName) {
      toast('Enter a project name.', 'info')
      return
    }
    if (id === projectId.value) {
      name.value = nextName
      return
    }
    const saved = await projectLibrary.loadScreensaverProjectRecord(id)
    if (!saved?.id) {
      toast('That screensaver project is no longer available.')
      return
    }
    const updated = { ...saved, name: nextName, updatedAt: Date.now() }
    await projectLibrary.saveScreensaverProjectRecord(updated)
    const summary = projects.value.find((item) => item.id === id)
    if (summary) upsertSummary({ ...summary, name: nextName, updatedAt: updated.updatedAt })
  }

  const copiedSettingsRevision = ref(0)
  const hasCopiedProjectSettings = computed(() => {
    copiedSettingsRevision.value
    return getCopiedProjectSettings() != null
  })

  function applyPastedSettingsToEditor(saved: SavedScreensaverProject) {
    applyingProject = true
    try {
      mode.value = saved.mode
      outputWidth.value = saved.outputWidth
      outputHeight.value = saved.outputHeight
      fps.value = saved.fps
      durationSeconds.value = saved.durationSeconds
      durationPresetKey.value = saved.durationPresetKey
      fit.value = saved.fit
      loopType.value = saved.loopType
      crossfadeSeconds.value = saved.crossfadeSeconds
      audioMode.value = saved.audioMode
      audioVolume.value = saved.audioVolume
      audioFadeIn.value = saved.audioFadeIn
      audioFadeOut.value = saved.audioFadeOut
      loopAudio.value = saved.loopAudio
      applySoundEffectSettings(saved.soundEffects)
      backgroundColor.value = saved.backgroundColor
      composition.value = saved.composition
        ? clampComposition(saved.composition)
        : compositionForFit(saved.fit, saved.width, saved.height, saved.outputWidth, saved.outputHeight, saved.backgroundColor)
      subscribeAnimation.value = saved.subscribeAnimation
        ? sanitizeSubscribeAnimation(saved.subscribeAnimation)
        : defaultSubscribeAnimationWithPreference()
      if (subscribeAnimation.value.channelId) rememberSubscribeChannelFromSettings(subscribeAnimation.value)
      history.value = [cloneComposition(composition.value)]
      historyIndex.value = 0
      invalidateCompletedExport()
    } finally {
      applyingProject = false
    }
    void refreshSoundEffectMeta()
    void syncFrameImage(composition.value.frameId)
    void ensureSelectedSubscribeAnimationPrepared(5)
  }

  async function copyProjectSettings(id: string): Promise<void> {
    if (id === projectId.value) await flushPersist()
    const saved = await projectLibrary.loadScreensaverProjectRecord(id)
    if (!saved?.id) {
      toast('That screensaver project is no longer available.')
      return
    }
    const snapshot = extractSettingsSnapshot(saved)
    setCopiedProjectSettings(snapshot)
    copiedSettingsRevision.value += 1
    toast('Project settings copied.', 'success')
  }

  async function pasteProjectSettings(targetIds: readonly string[]): Promise<void> {
    const snapshot = getCopiedProjectSettings()
    if (!snapshot || targetIds.length === 0) return
    const uniqueIds = [...new Set(targetIds)]
    let applied = 0
    for (const id of uniqueIds) {
      if (id === projectId.value) await flushPersist()
      const saved = await projectLibrary.loadScreensaverProjectRecord(id)
      if (!saved?.id) continue
      const previousSfx = collectSoundEffectAssetIds(normalizeScreensaverSoundEffects(saved.soundEffects))
      const updated = applySettingsSnapshot(saved, snapshot)
      const now = Date.now()
      updated.updatedAt = now
      updated.configFingerprint = fingerprintForSaved(
        updated,
        id === projectId.value && updated.audioMode === 'upload' ? audioFile : null,
      )
      await projectLibrary.saveScreensaverProjectRecord(updated)
      const summary = projects.value.find((item) => item.id === id)
      const render = summary?.render ?? (await projectLibrary.loadScreensaverRenderState(id)) ?? draftRender()
      upsertSummary(summaryFrom(updated, render))
      if (id === projectId.value) {
        applyPastedSettingsToEditor(updated)
        await persistMeta()
      }
      const nextSfx = new Set(collectSoundEffectAssetIds(normalizeScreensaverSoundEffects(updated.soundEffects)))
      for (const id of previousSfx) {
        if (!nextSfx.has(id)) await maybeReleaseAudioAsset(id)
      }
      applied += 1
    }
    if (applied === 0) {
      toast('No projects received the pasted settings.')
      return
    }
    toast(
      applied === 1 ? 'Settings pasted into 1 project.' : `Settings pasted into ${applied} projects.`,
      'success',
    )
  }

  async function duplicateProject(id: string, options?: { openAfter?: boolean }): Promise<string | null> {
    const openAfter = options?.openAfter !== false
    if (id === projectId.value) await flushPersist()
    const saved = await projectLibrary.loadScreensaverProjectRecord(id)
    if (!saved?.id) {
      toast('That screensaver project is no longer available.')
      return null
    }
    const copyId = crypto.randomUUID()
    const now = Date.now()
    const payload: SavedScreensaverProject = {
      ...saved,
      id: copyId,
      name: `Copy of ${saved.name.trim() || 'Screensaver'}`.slice(0, 80),
      createdAt: now,
      updatedAt: now,
    }
    await projectLibrary.saveScreensaverProjectRecord(payload)
    const storedSource = await projectLibrary.loadScreensaverProjectFile(id, 'source')
    if (storedSource) {
      const file = new File([storedSource.blob], storedSource.name, { type: storedSource.type })
      await projectLibrary.saveScreensaverProjectFile(copyId, 'source', file)
      rememberId(sourceIds, copyId)
    }
    const storedAudio = await projectLibrary.loadScreensaverProjectFile(id, 'audio')
    if (storedAudio) {
      const file = new File([storedAudio.blob], storedAudio.name, { type: storedAudio.type })
      await projectLibrary.saveScreensaverProjectFile(copyId, 'audio', file)
      rememberId(audioIds, copyId)
    }
    const render = draftRender()
    await projectLibrary.saveScreensaverRenderState(copyId, render)
    upsertSummary(summaryFrom(payload, render))
    if (openAfter) await openProject(copyId)
    return copyId
  }

  async function deleteProject(id: string): Promise<void> {
    const summary = projects.value.find((item) => item.id === id)
    if (summary?.render && isLiveRenderStatus(summary.render.status)) {
      toast('This project is still rendering. Wait until it finishes before deleting it.', 'info')
      return
    }
    const releasedAssetId =
      id === projectId.value ? audioAssetId.value : summary?.audioAssetId ?? null
    const releasedSoundEffectIds =
      id === projectId.value
        ? collectSoundEffectAssetIds(currentSoundEffects())
        : collectSoundEffectAssetIds(normalizeScreensaverSoundEffects(summary?.soundEffects))
    await projectLibrary.deleteScreensaverProjectData(id)
    forgetId(sourceIds, id)
    forgetId(audioIds, id)
    forgetUpload(id)
    editStamps.delete(id)
    projects.value = projects.value.filter((item) => item.id !== id)
    exportFingerprints.delete(id)
    await maybeReleaseAudioAsset(releasedAssetId, id)
    for (const effectId of releasedSoundEffectIds) {
      if (effectId && effectId !== releasedAssetId) await maybeReleaseAudioAsset(effectId, id)
    }
    if (id !== projectId.value) return
    const next = [...projects.value].sort((a, b) => b.updatedAt - a.updatedAt)[0]
    if (next) {
      await loadProjectIntoEditor(next.id)
      return
    }
    const now = Date.now()
    applyingProject = true
    detachMedia()
    resetToDefaults()
    projectId.value = crypto.randomUUID()
    createdAt.value = now
    updatedAt.value = now
    projectRender.value = draftRender()
    frameNotice.value = null
    applyingProject = false
    await persistMeta()
    await projectLibrary.saveScreensaverRenderState(projectId.value, projectRender.value).catch(() => undefined)
  }

  async function deleteAllProjects(): Promise<void> {
    const removable = projects.value.filter(
      (item) => (item.mediaKind === 'image' || item.mediaKind === 'video') && !isLiveRenderStatus(item.render.status),
    )
    const keptLive = projects.value.some(
      (item) => (item.mediaKind === 'image' || item.mediaKind === 'video') && isLiveRenderStatus(item.render.status),
    )
    if (removable.length === 0) {
      if (keptLive) toast('Projects that are still rendering were kept.', 'info')
      return
    }
    const removed = new Set(removable.map((item) => item.id))
    const releasedAssets: { assetId: string; projectId: string }[] = []
    for (const item of removable) {
      const assetId = item.id === projectId.value ? audioAssetId.value : item.audioAssetId
      const effectIds =
        item.id === projectId.value
          ? collectSoundEffectAssetIds(currentSoundEffects())
          : collectSoundEffectAssetIds(normalizeScreensaverSoundEffects(item.soundEffects))
      if (assetId) releasedAssets.push({ assetId, projectId: item.id })
      for (const effectId of effectIds) {
        if (effectId && effectId !== assetId) releasedAssets.push({ assetId: effectId, projectId: item.id })
      }
      await projectLibrary.deleteScreensaverProjectData(item.id)
      forgetId(sourceIds, item.id)
      forgetId(audioIds, item.id)
      forgetUpload(item.id)
      editStamps.delete(item.id)
      exportFingerprints.delete(item.id)
    }
    const activeRemoved = removed.has(projectId.value)
    projects.value = projects.value.filter((item) => !removed.has(item.id))
    for (const entry of releasedAssets) {
      await maybeReleaseAudioAsset(entry.assetId, entry.projectId)
    }
    if (keptLive) toast('Projects that are still rendering were kept.', 'info')
    if (!activeRemoved) return
    const next = [...projects.value]
      .filter((item) => item.mediaKind === 'image' || item.mediaKind === 'video')
      .sort((a, b) => b.updatedAt - a.updatedAt)[0]
    if (next) {
      await loadProjectIntoEditor(next.id)
      return
    }
    const now = Date.now()
    applyingProject = true
    detachMedia()
    resetToDefaults()
    projectId.value = crypto.randomUUID()
    createdAt.value = now
    updatedAt.value = now
    projectRender.value = draftRender()
    frameNotice.value = null
    applyingProject = false
    await persistMeta()
    await projectLibrary.saveScreensaverRenderState(projectId.value, projectRender.value).catch(() => undefined)
  }

  async function fetchProjectOutputBlob(
    id: string,
  ): Promise<{ blob: Blob; filename: string } | null> {
    const summary = projects.value.find((item) => item.id === id)
    const render = id === projectId.value ? projectRender.value : summary?.render
    if (!render?.outputUrl || render.outputMissing) return null
    if (render.jobId) {
      try {
        const job = await api.fetchJob(render.jobId)
        if (!job || job.status !== 'done') {
          const missing = { ...render, outputMissing: true }
          if (summary) upsertSummary({ ...summary, render: missing })
          if (id === projectId.value) projectRender.value = missing
          void projectLibrary.saveScreensaverRenderState(id, missing).catch(() => undefined)
          return null
        }
      } catch {
        return null
      }
    }
    try {
      const response = await fetch(render.outputUrl)
      if (!response.ok) return null
      const blob = await response.blob()
      const filename = render.outputFilename || `${summary?.name || name.value || 'screensaver'}.mp4`
      return { blob, filename }
    } catch {
      return null
    }
  }

  async function downloadAllProjectOutputs(): Promise<void> {
    const ready = projectCards.value.filter(
      (item) =>
        item.render.outputUrl &&
        !item.outputMissing &&
        item.render.status === 'completed' &&
        !item.downloadedUnchanged,
    )
    if (!ready.length) {
      toast('No rendered videos are ready to download.', 'info')
      return
    }
    const pending: { name: string; data: Uint8Array; id: string }[] = []
    for (const item of ready) {
      const fetched = await fetchProjectOutputBlob(item.id)
      if (!fetched) continue
      pending.push({
        name: fetched.filename,
        data: new Uint8Array(await fetched.blob.arrayBuffer()),
        id: item.id,
      })
    }
    if (!pending.length) {
      toast('Could not download any videos.', 'info')
      return
    }
    const names = uniqueZipEntryNames(pending.map((entry) => entry.name))
    const zip = buildStoredZipBlob(
      pending.map((entry, index) => ({
        name: names[index] ?? entry.name,
        data: entry.data,
      })),
    )
    triggerBlobDownload(zip, 'screensaver-projects.zip')
    for (const entry of pending) {
      await markProjectDownloaded(entry.id)
    }
    const count = pending.length
    toast(`Downloaded ZIP with ${count} video${count === 1 ? '' : 's'}.`, 'success')
  }

  async function downloadProjectOutput(id: string): Promise<boolean> {
    const summary = projects.value.find((item) => item.id === id)
    const render = id === projectId.value ? projectRender.value : summary?.render
    if (!render?.outputUrl || render.outputMissing) {
      toast('The rendered video is no longer available.')
      return false
    }
    if (render.jobId) {
      try {
        const job = await api.fetchJob(render.jobId)
        if (!job || job.status !== 'done') {
          const missing = { ...render, outputMissing: true }
          if (summary) upsertSummary({ ...summary, render: missing })
          if (id === projectId.value) projectRender.value = missing
          void projectLibrary.saveScreensaverRenderState(id, missing).catch(() => undefined)
          toast('The rendered video is no longer available.')
          return false
        }
      } catch {
        toast('The renderer is offline.', 'info')
        return false
      }
    }
    triggerDownload(render.outputUrl, render.outputFilename || `${summary?.name || name.value || 'screensaver'}.mp4`)
    await markProjectDownloaded(id)
    return true
  }

  async function markProjectDownloaded(id: string): Promise<void> {
    let fingerprint = ''
    if (id === projectId.value) fingerprint = currentExportFingerprint.value
    if (!fingerprint) {
      const saved = await projectLibrary.loadScreensaverProjectRecord(id)
      if (saved?.configFingerprint) fingerprint = saved.configFingerprint
      else if (saved) {
        const stored =
          saved.audioMode === 'upload' ? await projectLibrary.loadScreensaverProjectFile(id, 'audio') : null
        const uploadAudio = stored
          ? new File([stored.blob], stored.name, { type: stored.type || 'audio/mpeg' })
          : null
        fingerprint = fingerprintForSaved(saved, uploadAudio)
      }
    }
    if (!fingerprint) return
    const summary = projects.value.find((item) => item.id === id)
    const renderBase = id === projectId.value ? projectRender.value : summary?.render
    if (!renderBase) return
    const render = { ...renderBase, downloadedFingerprint: fingerprint }
    if (id === projectId.value) projectRender.value = render
    if (summary) upsertSummary({ ...summary, render, configFingerprint: fingerprint })
    void projectLibrary.saveScreensaverRenderState(id, render).catch(() => undefined)
  }

  async function retryProject(id: string): Promise<void> {
    const summary = projects.value.find((item) => item.id === id)
    if (summary && isLiveRenderStatus(summary.render.status)) {
      toast('This project is already rendering.', 'info')
      return
    }
    const opened = await openProject(id)
    if (!opened) return
    if (exportBlocker.value) {
      toast(exportBlocker.value, 'info')
      return
    }
    await startExport()
  }

  function downloadExport() {
    const url = exportState.value.downloadUrl
    if (!url) return
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${name.value.trim() || 'screensaver'}.mp4`
    anchor.click()
    toast('Download started.', 'info')
    void markProjectDownloaded(projectId.value)
  }

  function getSourceFile(): File | null {
    return sourceFile
  }

  onScreensaverRender((event) => {
    if (!libraryReady) return
    applyRenderEvent(event)
  })

  onScreensaverProjectOpen((id) => {
    if (!libraryReady) return
    void openProject(id)
  })

  return {
    hydrated,
    projectId,
    projects: projectCards,
    activeProjectCard,
    frameNotice,
    name,
    mode,
    mediaKind,
    serverId,
    fileName,
    sourceFileSize,
    width,
    height,
    sourceDuration,
    hasAudio,
    thumbnail,
    objectUrl,
    uploadState,
    uploadProgress,
    uploadError,
    outputWidth,
    outputHeight,
    fps,
    profile,
    encoder,
    renderingMode,
    effectiveRenderingMode,
    cfrQuality,
    composition,
    frames,
    frameUploading,
    frameImage,
    compareAdjustments,
    cropEditing,
    previewInteracting,
    setPreviewInteracting,
    previewRenderer,
    previewRendererActive,
    setPreviewRenderer,
    setPreviewRendererActive,
    encoderOptions,
    autoStill,
    autoMotion,
    SCREENSAVER_PROFILES,
    SCREENSAVER_RENDER_MODES,
    SCREENSAVER_CFR_QUALITY_PRESETS,
    SCREENSAVER_CFR_FPS,
    SCREENSAVER_FPS,
    durationSeconds,
    durationPresetKey,
    durationLabel,
    fit,
    loopType,
    crossfadeSeconds,
    audioMode,
    audioVolume,
    audioFadeIn,
    audioFadeOut,
    loopAudio,
    backgroundColor,
    audioUrl,
    audioFileName,
    audioFileSize,
    audioDurationSec,
    audioAssetId,
    audioAvailability,
    audioUploadProgress,
    audioError,
    showAudioStatusBox,
    settingsInspector,
    shellTabRequest,
    openSoundSettings,
    consumeShellTabRequest,
    subscribeAnimation,
    subscribeChannelLookupLoading,
    subscribeChannelOptions,
    selectSubscribeChannel,
    subscribeAnimationCacheStatus,
    subscribeCacheStats,
    subscribeCacheBusy,
    exportState,
    exporting,
    activeExportCount,
    exportBlocker,
    sizeEstimate,
    DURATION_PRESETS,
    SCREENSAVER_OUTPUTS,
    init,
    newProject,
    addSourceFiles,
    openProject,
    renameProject,
    duplicateProject,
    copyProjectSettings,
    pasteProjectSettings,
    hasCopiedProjectSettings,
    deleteProject,
    deleteAllProjects,
    downloadProjectOutput,
    downloadAllProjectOutputs,
    retryProject,
    pickSource,
    hasBlockingSource,
    acceptExternalImage,
    assignAudioAsset,
    assignAudioAssetToProjects,
    buildExportAllPlan,
    exportAllProjects,
    removeSource,
    setDurationPreset,
    setCustomDurationMinutes,
    setResolution,
    setProfile,
    setRenderingMode,
    setCfrQuality,
    setFit,
    replaceComposition,
    replaceSubscribeAnimation,
    fetchSubscribeChannelFromUrl,
    prepareStaticSubscribeAnimations,
    rebuildSelectedSubscribeAnimation,
    clearSubscribeAnimationCacheScope,
    refreshSubscribeCacheStats,
    commitComposition,
    uploadFrames,
    selectFrame,
    removeFrame,
    undo,
    redo,
    fitContain,
    fitCover,
    centerHorizontal,
    centerVertical,
    resetTransform,
    setCropAspect,
    resetCrop,
    cropRatio,
    resetAdjustments,
    setAudioFile,
    clearAudio,
    soundEffectsEnabled,
    soundEffectItems,
    soundEffectRuntime,
    addSoundEffectEntry,
    addSoundEffectFromLibraryEntry,
    removeSoundEffectByAssetId,
    removeSoundEffectEntry,
    setSoundEffectEntryEnabled,
    setSoundEffectEntryVolume,
    selectSoundEffectAssetForEntry,
    setSoundEffectFileForEntry,
    setSoundEffectsEnabled,
    startExport,
    cancelExport,
    exportWithCpu,
    downloadExport,
    getSourceFile,
  }
})
