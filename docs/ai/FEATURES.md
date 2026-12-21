# Features

Verified product surfaces and where they live. Deep detail: `.cursor/skills/ribo-project/` topic files.

## Platform

- Multi-app shell with labeled (collapsible) sidebar, header breadcrumb, notifications, renderer health, New project — `App.vue`, `components/layout/`, `stores/platform.ts` (`sidebarCollapsed` persisted as `vf-sidebar-collapsed`).
- Header theme toggle — flips resolved light/dark via `patchAppearance` (System still in Appearance settings) — `AppThemeToggle.vue`.
- **Global Settings** — fixed icon-rail sidebar Settings button opens a category modal (General, Appearance, Performance, Storage & Cache, Export, Integrations, Backup & Restore, About) and restores the last-visited category. Schema `shared/globalSettings.ts` (v2 + appearance); client `stores/globalSettings.ts` + `localStorage`; server-enforced prefs `GET/PUT /api/global-settings` → `server/tmp/global-settings.json`. General includes interface **Language** (`general.language` / `APP_LANGUAGES` in `shared/globalSettings.ts`; applied via `client/src/lib/locale.ts` → `html[lang]` + `dir` for RTL). Client i18n in `client/src/i18n/` (`useI18n` / `messages/*` modules + locale overlays) covers Global Settings, shell/dashboard, and all app editors (Ranking, Image Motion, Screensaver, Thumbnails, Upscaler, Looper) for en/zh/hi/es/ar/fr/bn/pt/ru/ur/id/de/ja; missing overlay keys fall back to English. Shell/settings chrome uses logical CSS (`ms`/`me`/`ps`/`pe`/`start`/`end`/`border-e`) so ar/ur mirror correctly. Appearance (theme/accent/density/UI animations) is chrome-only via `client/src/lib/appearance.ts` + `index.html` boot script. Integrations: shared YouTube channel registry (`subscribeAnimationChannelPreference.ts`), public metadata lookup, external engine status. Backup envelope `shared/settingsBackup.ts` (no secrets/media). Storage overview `GET /api/storage/overview`; system info `GET /api/system/info` (+ `enginePaths`); open local folders `POST /api/system/open-path` (verified temp/cache only). Subscribe Animation cache inventory/clear/retention in Storage panel. Encoding method (`screensaver.encoder`) is shared by Screensaver and both Shorts apps.
- Last-visited **settings inspector tabs** are remembered per app (Ranking, Image Motion, Screensaver, Thumbnails, Looper) and Global Settings via `client/src/lib/settingsTabMemory.ts` / `usePersistedSettingsTab` (`localStorage` keys `ribo-settings-tab:*`). Desktop uses icon rails (`AppSettingsTabs` `variant="rail"`) outside the settings panel; smaller breakpoints keep the in-panel bar.
- Header temp-storage control — shows `server/tmp/` size (MB/GB, 2 decimals) and clears disposable temp on click; keeps subscribe-animation-cache — `AppTempStorageButton.vue`, `GET/POST /api/storage/temp*`.
- Dashboard hero, brand-tinted banner, and tool cards from `navItems` — `client/src/app/navigation.ts`, `views/DashboardView.vue`.
- FFmpeg export progress for Shorts and Screensaver in the header (`AppExportStatus.vue`); render-finished toasts / cancel / download / clear all — `AppNotifications.vue`, `renderNotifications.ts`, `managedExportJobs.ts`, `platform.clearAllNotifications` (honors Global Settings notification prefs).
- Studio UI built on shadcn-vue primitives (`client/src/components/shadcn/`) with Ribo composites (`client/src/components/studio/`), shared icons (`riboIcons.ts`), and alert-dialog confirms (`StudioAlertHost`, `studioConfirm`) instead of `window.confirm` for destructive actions.
- Reload recovery for active FFmpeg jobs — `persistedRenderJobs.ts`, `resumePersistedRenderJobs.ts`, `GET /api/jobs/active`.

## Shorts — Ranking

- Up to 30 clips (local or link title-only); reorder, trim, rank colors, play-at-end, delete all — `stores/project.ts`, `ClipSidebar.vue`, `SelectedClipPanel.vue`.
- Banner word spans + presets — `StylePanel.vue`, `lib/presets.ts`, `lib/title.ts`.
- Fitted canvas preview (no CSS scale) + MP4 export — `PreviewStage.vue`, `useFittedPreviewFrame.ts`, `drawPreviewVideo.ts`, `usePlayback.ts`, `drawOverlay.ts`, `exportJob.ts`, `server/src/render.ts`.
- Links never download video (`canDownload: false`).

## Shorts — Image Motion

- Still images → pan motion + transitions + optional music — `apps/image-motion-shorts/`, `shared/imageMotion*.ts`, `renderImageMotion.ts`. Preview canvas is fitted without CSS scale (`ImageMotionPreview.vue`, `useFittedPreviewFrame.ts`).
- Mode toggle with Ranking on `/shorts` — `ShortsModeBar.vue`, `RankingVideosView.vue`.

## Screensaver

- Long-form 16:9 from image or looping video; composition, named bundled frames + uploads (`AppFramePickerList.vue`, `defaultFrames.ts`), adjustments — `apps/frame-screensaver/`, `shared/screensaverComposition.ts`. Preview canvas supports fullscreen (native Fullscreen API with in-app immersive fallback) — `EditorCanvas.vue`.
- Export: Fast VFR or Optimized CFR — `renderScreensaver.ts`, `renderScreensaverHybrid.ts`, `screensaverCfr/`. Optimized CFR stills stay on the CFR segment mux when subscribe animation or sound effects are enabled (`screensaverExportRoute.ts`). Eligible CFR/Hybrid finals use **Single-Pass Direct Mux** (`shared/screensaverMuxStrategy.ts`, `docs/single-pass-direct-mux.md`): ffconcat → final MP4 without full-duration video intermediates; Encode-Once may loop the MP3 period at mux. Flag `RIBO_SINGLE_PASS_DIRECT_MUX` (default on).
- Optional subscribe animation overlay on static images and looping video (default start 20 s; optional repeat every N min/hours in export) with persistent PNG-sequence cache (static + per-channel dynamic) — `shared/screensaverSubscribeAnimation.ts`, `shared/subscribeAnimationCache*.ts`, `server/src/subscribeAnimationCache*.ts`, hybrid/CFR paths. Long video loops reuse one filtered playthrough when the export is at least twice the source length (`screensaverGraph.ts`).
- Multi-project IndexedDB library for the current SPA session — `screensaverProjectLibrary.ts` (cleared on full page load / app reopen via `sessionCleanup.ts`). Project list supports selection checkboxes, right-click context menu (select all / deselect all), and copy/paste export/editor settings (bulk paste) — `copyProjectSettings.ts`, `ScreensaverProjectContextMenu.vue`, shared `AppStudioContextMenu`.
- **Export All** — batch-submit eligible saved projects to the shared FFmpeg queue (immutable snapshots, no parallel encodes); queue order is shortest duration first — `exportAllPlan.ts`, `ScreensaverProjectList.vue`, screensaver store.
- **Download all** ready outputs as one ZIP — `storedZip.ts`, screensaver store.
- Create Thumbnail / Send to Image Motion — `createThumbnail.ts`, `sendToImageMotion.ts`.
- Background audio up to **1 GiB** via server audio-assets (`shared/screensaverAudio.ts`, `/api/screensaver/audio*`); multiple projects may share one `audioAssetId`. When a project has available upload audio, a compact player appears at the bottom of the preview stage (`ScreensaverPreviewAudio.vue`). Looper-plan recipes expose playlist tracks in audio meta + `GET /api/screensaver/audio/:id/track/:index`; the preview player uses one timeline for the full playlist duration with seek-bar markers at track boundaries (trims honored; export crossfade is not simulated).
- **Sound effects** — up to **8** optional looped layers under the playlist (`shared/screensaverSoundEffects.ts`, `ScreensaverSoundEffectsFields.vue`). Settings `{ enabled, items[] }` with per-layer `audioFileId` / volume / enable (default volume 30%); legacy single-layer projects migrate on load. Dedicated **Sound Effects Library** (`shared/soundEffectLibrary.ts`, `shared/bundledSoundEffects.ts`, bundled MP3s in `client/src/assets/SFX/`, `ScreensaverSoundEffectsLibrarySection.vue`, `/api/screensaver/sound-effects`) for built-in beds by category plus multi-file upload, tags, and reuse across projects. Built-in ids use `default:sfx-*`; server loads from disk on startup (`server/src/bundledSoundEffects.ts`). Export mixes active layers via `screensaverSoundEffectMix.ts` (`amix` + `alimiter`). Preview shows one bar per layer in `ScreensaverPreviewAudio.vue`.

## Thumbnail Studio

- Browser-only 16:9 badges (resolution + duration) — `apps/thumbnail-studio/`, `renderThumbnail.ts`.
- Frame picker (expanded named bundled pack + uploaded PNGs, shared with Screensaver via `AppFramePickerList.vue`), composition toolbar on the preview canvas (fit/crop/zoom/undo), badge settings — `ThumbnailControls.vue`, `ThumbnailBadgeSettings.vue`, `ThumbnailEditorCanvas.vue`, `thumbnailEditorSlice.ts`.
- Multi-project IndexedDB for the current SPA session (cleared on full page load / app reopen via `sessionCleanup.ts`). Project cards with checkboxes, status pills, context menu, and copy/paste settings — `ThumbnailProjectList.vue`, `copyProjectSettings.ts`.
- **Download all** ready outputs as one ZIP — `storedZip.ts`, thumbnail store.
- Transfer from Screensaver — `stageTransfer.ts`, `shared/thumbnailTransfer.ts`.
- No FFmpeg; PNG/JPEG download only.

## Image Upscaler

- Two-stage upscale (Sharp Lanczos3 default; optional Real-ESRGAN) then export fit — `apps/image-upscaler/`, `imageUpscaler*.ts`, `realesrgan*.ts`.
- Engine chooser on a desktop icon rail (`UpscaleEngineRail.vue`); Scale Factor shows resolved source → output size for the selected image.
- Batch, ZIP, re-export, Send to Screensaver — store + routes under `/api/image-upscaler/*`. Batch list context menu (select all, source info, copy/paste upscale settings) — `ImageBatchContextMenu.vue`, `copyUpscaleSettings.ts`.
- Not persisted to IndexedDB. Docs: `docs/image-upscaler.md`.


## StoryFlow (`/storyflow`)

- Module id **`storyflow`** (`storyflow-studio`, Pinia `storyflow`, shared `storyflow*`).
- Multi-scene canvas editor (DOM preview): images, video layers, text, shapes; per-scene background color + cover-fit wallpaper — `client/src/apps/storyflow-studio/`, `shared/storyflowProject.ts`.
- Project aspect ratios and export sizes (e.g. 16:9 / 9:16, 1080p / 4K) — `STORYFLOW_ASPECT_RATIOS`, export dialog.
- Multi-scene timeline with clip editing, scene duration resize, zoom/seek; project-level narration clips (`narrationClips` with global start offsets; legacy per-scene voiceovers migrate) — `StoryflowTimeline.vue`, `shared/storyflowTimeline.ts`, `shared/storyflowVoiceover.ts`.
- Per-element Animate.css entrance/exit presets (expanded library + context menus); scene/project preview play/pause/seek — `shared/storyflowAnimation*.ts`, `StoryflowPreviewControls.vue`.
- Voiceover: mic device settings, countdown, record/import (MP3/WAV/M4A/AAC/OGG/WebM), trim/volume; optional background music; unified audio playback — `StoryflowVoiceoverPanel.vue`, `shared/storyflowAudioTimeline.ts`.
- Scene transitions and MP4 export (client frame capture + server FFmpeg) — `shared/storyflowTransition.ts`, `shared/storyflowExport.ts`, `shared/storyflowPresentation.ts`, `server/src/renderStoryflow.ts`, `POST /api/storyflow/export`.
- Multi-project library in IndexedDB `storyflow` (persists across reload; not cleared by `sessionCleanup.ts`). Media blobs in `storyflow-audio` / shared assets — `storyflowProjectLibrary.ts`, `audioAssetStore.ts`.

## Audio Looper

- Loop audio to exact duration (Simple / Seamless; playlist crossfade) — `apps/audio-looper/`, `shared/audioLooper*.ts`, `shared/audioLooperChannels.ts`, `shared/audioProcessingPlan.ts`, `renderAudioLooper.ts`.
- Source-Quality-First planner: stream copy when compatible (honored end-to-end into Screensaver mux — no unconditional WAV), lossless PCM only when complex transforms need decode, source-aware bitrates when re-encoding (`streamCopy` / `lossyEncodeCount` / separate source vs stream bitrate logs).
- Screensaver MP4 execution planner (`shared/audioExecutionPlan.ts`): eligible long loops use **Encode-Once Loop-Copy** (one verified MP3 period + packet loop; AAC period looping blocked by continuity POC). Flag `RIBO_ENCODE_ONCE_LOOP_COPY` (default on; set `0`/`false` to force STANDARD). Period cache: `server/tmp/audio-period-cache/`. Report: `docs/encode-once-loop-copy-poc.md`.
- Audio Compatibility panel (`shared/audioCompatibility.ts`, `LooperCompatibilityPanel.vue`): groups tracks by stream signature (not bitrate), per-track indicators, settings vs file mismatch, Encode-Once eligibility, keep/remove incompatible actions — preview of the same planner used at export.
- Shares FFmpeg queue as `kind: 'audio-looper'`. Formats MP3/WAV/FLAC. Channel policy: mono-only → mono; stereo/mixed → stereo; multi-channel preserved on WAV/FLAC or downmixed for MP3. Probe: `POST /api/audio-looper/probe`.
- **Send to Screensaver** transfers original sources + settings as an audio recipe (`POST /api/screensaver/audio/from-looper-plan`) — no intermediate lossy export required; multi-select attaches one shared asset to many Screensaver projects. Playlists (≥2 tracks) can keep the **same order for all projects** or use a **unique order for each project** (first keeps current order; others clone via `POST /api/screensaver/audio/:id/clone-order` with hardlinked sources) (`LooperSendToScreensaver.vue`, `sendToScreensaver.ts`, `screensaverAudioRefs.ts`).

## Cross-cutting

| Feature | Location |
| --- | --- |
| Design system | `client/src/style.css`, `docs/ui-design-system.md` |
| File drop / status / toggles | `FileDropZone.vue`, `FileStatusBox.vue`, `ToggleSwitch.vue` |
| Audio fields | `client/src/components/audio/` |
| Card reorder drag | `composables/useCardReorder.ts` |
| URL / oEmbed import | `shared/urls.ts`, `server/src/oembed.ts` |
| Encoder probe | `server/src/encoders.ts`, `GET /api/encoders` |
