# Changelog

All notable user-facing changes to Ribo Studio are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Authoritative version: root `package.json` `"version"`.
Detailed agent-oriented development notes: `docs/ai/CHANGELOG.md`.

## [Unreleased]

### Changed

- StoryFlow: removed Kenney Toon characters from the bundled catalog.

## [1.20.1] — 2026-12-21

### Changed

- Ranking banner/clip colors and Screensaver canvas background color use shared hex controls (swatch plus validated hex field) instead of bare native color inputs.

## [1.20.0] — 2026-12-21

### Fixed

- Context menus: project and timeline right-click actions respond to clicks again (shadcn/Reka menu item events).
- Dialogs and alert dialogs: footer buttons, confirm/cancel, and close work again; content stacks above the overlay.
- Delete confirmations: Confirm no longer races with cancel and clears IDs before the delete handler runs.

### Changed

- Shell: labeled Workspace / Creative tools sidebar with collapse, header breadcrumb, and restyled dashboard (hero, brand-tinted banner, tool cards) while keeping existing routes and tools.
- Studio chrome: StoryFlow, Shorts, Screensaver, Thumbnails, Upscaler, Looper, and Global Settings use shared surface tokens and shadcn-based controls (selects, dialogs, switches) instead of mixed zinc borders and native pickers.
- Shorts: Ranking and Image Motion previews use a fitted canvas without CSS scale, matching the Image Motion canvas player.
- Export status for Shorts and Screensaver moves to the header (icon and detail panel, like notifications); the icon appears only while an export is in progress or recently finished.

## [1.19.0] — 2026-12-15

### Added

- **StoryFlow** (`/storyflow`): multi-scene canvas editor with images, video layers, text, and shapes; per-scene background color and cover-fit wallpaper; projects persist in the browser across reload.
- **StoryFlow:** multi-scene timeline (clip edit, scene duration resize, zoom/seek), Animate.css entrance/exit presets, scene transitions, and aspect-ratio / resolution export options (including 16:9, 9:16, and 4K where available).
- **StoryFlow:** voiceover record/import with mic device settings and countdown; project-level narration clips on the timeline; optional background music; MP4 export via client frame capture and server FFmpeg.

### Changed

- **StoryFlow** replaces the former explainer module name end-to-end (route, store, shared contracts, IndexedDB); legacy `/explainer` URLs redirect. Older single-voiceover projects migrate to the project narration-clip model.
- Shorts: App header title and icon follow the active Ranking / Image Motion mode.

## [1.18.0] — 2026-12-01

### Added

- Screensaver: fullscreen preview for the canvas (native Fullscreen API, with an in-app immersive fallback when the browser blocks it).

### Fixed

- Shell: Switching apps during an export no longer leaves a blank black main view or Vue `insertBefore` console errors — export status UI no longer teleports into the same `main` node as `RouterView`.
- Screensaver: Optimized CFR image exports with subscribe animation stay on the fast segment mux, including silent video and sound-effect exports.
- Screensaver: looping-video preview keeps the subscribe-animation overlay updating while playback runs.

## [1.17.1] — 2026-11-30

### Changed

- Audio Looper: maximum upload size per track raised from 100 MB to 512 MB.

## [1.17.0] — 2026-11-30

### Added

- Screensaver: Sound Effects Library accepts multiple files in one upload or drop.
- Screensaver: built-in ambience sound effects in `client/src/assets/SFX/`, grouped by category in the library (Rain, Fireplace, Nature, Wind, Water, Winter, Ambient).

### Changed

- Screensaver: background-audio and sound-effect volume sliders live on the canvas preview bars; settings keep fades and loop only.
- Screensaver: library **+** / **−** adds or removes project layers (preview bars under the canvas); the redundant “This project” layer list in settings was removed.
- Screensaver: sound-effect preview bars can play at the same time instead of stopping each other.

## [1.16.0] — 2026-11-29

### Added

- Screensaver: multiple simultaneous sound-effect layers (up to 8), each with its own volume and enable switch, mixed under the playlist for the full export.
- Screensaver: Sound Effects Library in Settings — upload once, tag by category, reuse across projects.

### Changed

- Screensaver: older projects with a single sound effect migrate automatically to the new multi-layer format.

## [1.15.0] — 2026-11-29

### Added

- Screensaver: optional sound-effect layer. Pick one file from the audio library, set its own volume, and export it as a loop under the playlist.

### Changed

- Audio Looper nav/source icon uses SixteenthNotes; Screensaver playlist and sound-effect UI use SixteenthNotes / AudioLines; project cards show a sound-effect indicator when enabled.

## [1.14.0] — 2026-11-29

### Added

- Screensaver: subscribe animation can be exported on looping video projects (hybrid segment path), not only static images.

### Changed

- Screensaver video loops that run at least twice the source length encode one filtered playthrough and copy it for the rest of the export, including long gaps between subscribe animations.

## [1.13.2] — 2026-11-29

### Changed

- Global Settings modal: category navigation restored to the pre-1.13.0 left sidebar with icon + label (studio app rails unchanged).

## [1.13.1] — 2026-11-29

### Fixed

- Image Motion: selecting a still in the library seeks the preview playhead to that segment’s start.

### Changed

- Shell chrome: version label sits under Settings in the sidebar; temp-storage control hides on very small screens; tighter menu/nav icon buttons; Looper **Send to Screensaver** uses the MonitorPlay icon.

## [1.13.0] — 2026-11-28

### Added

- Desktop settings **icon rails** across studio apps (Shorts Ranking / Image Motion, Screensaver, Thumbnails, Audio Looper, Image Upscaler) via `AppSettingsTabs` rail mode; Shorts mode switch also uses a vertical icon rail.
- Image Upscaler: engine chooser moved to a dedicated rail (`UpscaleEngineRail`); Scale Factor shows the resolved source → output size for the selected image.

### Changed

- Settings inspector tabs support bar/rail/responsive variants with icons; Global Settings and editor panels use the shared pattern.
- Lucide icons package updated (`@lucide/vue`).

## [1.12.0] — 2026-11-28

### Added

- Expanded bundled decorative frame pack for Screensaver and Thumbnail Studio (named styles such as museum classic, baroque, oak, and gallery edges), replacing the previous numbered set.
- Shared frame picker UI (`AppFramePickerList`) used by Screensaver Settings and Thumbnail Controls.

### Changed

- Thumbnail badge settings extracted into `ThumbnailBadgeSettings` for clearer settings layout.

## [1.11.0] — 2026-11-26

### Added

- Thumbnail Studio: frame picker (bundled and uploaded PNGs, shared with Screensaver), composition toolbar on the preview canvas (fit, crop, zoom, undo), and project cards aligned with Screensaver (checkboxes and status pills).
- Shared project-card context menu (`AppStudioContextMenu`) used by Screensaver and Thumbnails; Thumbnail cards support right-click actions, multi-select, and copy/paste project settings.
- Image Upscaler: batch context menu with select-all / deselect-all, source info, and copy/paste upscale settings.
- Screensaver and Thumbnail project context menus: **Select all** / **Deselect all**.

### Changed

- Screensaver and Thumbnails: **Download all** saves a single ZIP instead of multiple separate files.

## [1.10.0] — 2026-11-24

### Added

- Screensaver project list: select projects with checkboxes, right-click for a context menu, and copy/paste export/editor settings between projects (including bulk paste).

### Fixed

- Subscribe animation cache uploads no longer fail at large output sizes (frame upload limit aligned with screensaver export); channel avatars load before cache frames render and display via the local avatar proxy in settings.
- YouTube channel avatars are stored under `server/tmp/subscribe-animation-cache/` on register/refresh; UI and subscribe animation preparation load them from disk instead of waiting on YouTube on every view.

## [1.9.0] — 2026-11-18

### Added

- Remember the last-visited settings tab separately for each app (Shorts Ranking, Image Motion, Screensaver, Thumbnails, Audio Looper) and Global Settings.

### Fixed

- Export elapsed time no longer counts while a job is queued; the timer starts when status moves to preparing/rendering.

## [1.8.1] — 2026-11-18

### Fixed

- Subscribe Animation dynamic (channel-card) cache keeps only the newest entry per YouTube channel after Fetch or re-render (older light/dark/size variants are replaced).
- YouTube channel **Refresh** now persists updated name/avatar/subscribers to the server cache (and no longer gets overwritten by stale server data on reopen); Screensaver refresh applies the selected channel.

## [1.8.0] — 2026-11-17

### Added

- Screensaver subscribe animation: optional **repeat every** N minutes or hours during export (Optimized CFR and Fast VFR).

### Changed

- Screensaver subscribe animation default start time is **20 seconds** (was 3 seconds).

## [1.7.0] — 2026-11-17

### Added

- **Language** preference in Global Settings → General with translations for widely used languages (English, Chinese, Hindi, Spanish, Arabic, French, Bengali, Portuguese, Russian, Urdu, Indonesian, German, Japanese) across settings, the app shell, and all editors (Shorts, Screensaver, Thumbnails, Image Upscaler, Audio Looper); RTL languages set document direction.

### Fixed

- RTL layout for Arabic and Urdu: shell, settings, toasts, drawer, and shared chrome use logical spacing/borders so UI mirrors correctly when `dir="rtl"`.
- Subscribe Animation static cache keeps one entry per style (changing size/resolution replaces the previous cache instead of stacking duplicates).

## [1.6.1] — 2026-11-17

### Fixed

- Toast borders and success/error text use theme tokens so light mode no longer keeps dark-only toast colors.

## [1.6.0] — 2026-11-17

### Added

- Header **theme toggle** — one-click light/dark switch (persists via Appearance settings; System remains available in Global Settings).
- **Global Settings** — sidebar Settings opens an application-wide modal (General, Appearance, Performance, Storage & Cache, Export, Integrations, Backup & Restore, About) with persistent preferences, Subscribe Animation cache management, storage overview, and system information.
- **Appearance** — Light / Dark / System theme, accent colors, interface density, and UI animation toggle (application chrome only; never affects exports or canvas timelines). Light theme uses semantic shell/panel tokens so dashboard cards, sidebar, and header stay readable.
- **Integrations** — centralized YouTube channel registry (add by URL / ID / @handle, default channel, refresh, remove with project-reference warnings), public metadata status, and external engine detection (FFmpeg / FFprobe / upscalers).
- **Backup & Restore** — export/import versioned settings JSON with category selection, merge or replace-category modes, preview, safe rollback, and preference reset (projects, media, caches, channels, and credentials are preserved).
- Global Screensaver output prefs: Rendering mode, Quality/Profile, Preview rendering, and Encoding method (shared across projects; also editable from Screensaver Settings).

### Fixed

- Dark theme shell colors and icon-action contrast so dashboard, sidebar, header, and preview wells stay readable after the Appearance rollout.

### Changed

- Desktop sidebar stays as a fixed icon rail; app names appear as tooltips on the right on hover/focus.
- Screensaver Rendering mode / Quality / Preview rendering / Encoding method are no longer per-project; Global Settings is the source of truth (video/loop exports still force Fast VFR).
- Dynamic channel-card cache keeps one entry per channel theme (Light/Dark); Fetching updated channel data replaces the previous same-theme cache.
- YouTube channel management lives in Global Settings → Integrations; Screensaver Settings uses the shared channel selector (Storage & Cache still manages animation caches).
- Encoding method in Global Settings applies to Screensaver and both Shorts apps (Ranking and Image Motion).

## [1.5.0] — 2026-11-16

### Added

- Header notifications: **Clear all** dismisses finished export rows (in-progress renders stay until cancelled).
- Screensaver: compact audio player at the bottom of the preview when a project has background audio; Looper playlists use one full-duration seek bar with track boundary markers.
- Audio Looper **Send to Screensaver**: choose **Same order for all projects** or **Unique order for each project** when sending a multi-track playlist.
- Header control (left of notifications) shows temp folder size and clears disposable server temp files on click; subscribe animation cache is kept.

### Fixed

- Screensaver preview audio player no longer jumps to the start when seeking (audio download now supports HTTP Range).
- Screensaver preview audio for Looper→Screensaver recipes now plays the full playlist instead of only the first track.

### Changed

- Screensaver **Export all** queues projects from shortest duration to longest.
- Screensaver Create Thumbnail no longer offers **Link to source**; new thumbnails are always a snapshot.
- Export status opens as a floating overlay so expanding it no longer shrinks the studio work area.
- Closing the app/tab now deletes idle Screensaver background audio under `server/tmp/audio-assets/`, and Screensaver / Thumbnail Studio projects no longer return after a full reopen (those libraries reset on each page load).
- Screensaver Optimized CFR (and eligible Hybrid) exports use **Single-Pass Direct Mux**: assemble cached video segments straight into the final MP4 without a full-duration `cfr-video.mp4` / `video-only.mp4` intermediate, and skip full-duration `looped.mp3` when Encode-Once direct period looping is safe. Reduces temporary disk use and logical I/O on long 4K exports. Disable with `RIBO_SINGLE_PASS_DIRECT_MUX=0` (legacy multi-pass fallback remains automatic on failure).

## [1.4.0] — 2026-11-15

### Added

- Audio Looper: **Audio Compatibility** panel — see which tracks can stream-copy together, why processing is required, and keep/remove incompatible tracks before export.
- Screensaver: Encode-Once Loop-Copy for eligible Looper→Screensaver exports — encode one verified audio period, then packet-copy the rest (much faster long exports; preserves source bitrate policy). Disable with `RIBO_ENCODE_ONCE_LOOP_COPY=0` if needed.
- Audio Looper: colored format badges (MP3 / WAV / FLAC / …) on track cards.

## [1.3.0] — 2026-11-14

### Added

- Audio Looper: **Send to Screensaver** multi-select — attach one shared audio asset to many Screensaver projects without duplicating large files.
- Screensaver: **Export all** submits eligible saved projects to the existing render queue (per-project snapshots, queue positions, skip already-exporting).

## [1.2.0] — 2026-11-14

### Added

- Screensaver: persistent Subscribe Animation cache (transparent PNG sequences on disk, shared across projects; static templates + per–YouTube-channel dynamic channel-card assets). Background prep, cache status in Settings, and export reuse via `animationCacheKey` without re-rendering when inputs are unchanged.

## [1.1.0] — 2026-11-14

### Added

- Ranking clip sidebar: **Delete all** button with confirm dialog (same pattern as Image Motion / Upscaler lists).
- Audio Looper: **Send to Screensaver** transfers original tracks and loop settings (no intermediate lossy export); Screensaver encodes or stream-copies once into the video.
- Screensaver: durable background-audio asset store (`/api/screensaver/audio*`) with upload progress and FLAC support.
- Source-Quality-First audio processing: stream copy when compatible, source-aware bitrates when re-encoding, and export labels for Original Stream Preserved / Lossless Processing / High-Quality Re-encoding.

### Fixed

- Audio Looper: stream-copy exports that slightly miss the target duration are trimmed or re-looped with packet copy first; lossy re-encode is only a last resort.
- Looper→Screensaver: plain MP3/AAC stream-copy is no longer forced through a WAV intermediate and AAC re-encode; compatible transfers keep `STREAM_COPY` with `lossyEncodeCount=0`.
- Screensaver: background audio re-encode now honors high bitrates (e.g. 320 kbps) instead of landing near ~220–290 kbps with FFmpeg’s native AAC encoder; Looper→Screensaver no longer applies volume/fades twice.
- Audio Looper: channel handling preserves Mono/Stereo correctly (mono-only projects stay mono; stereo playlists stay stereo with L/R separation); large uploads get channel labels via ffprobe when the waveform decode is skipped.

### Changed

- Screensaver: new projects default to background audio **100% volume** and **no fades** (was 70% / 2s–3s), so plain MP3/AAC can stream-copy into the export.
- Screensaver mux no longer hardcodes AAC 192 kbps; plain AAC/MP3 background audio can stream-copy into MP4.
- Audio Looper avoids unnecessary re-encoding (conditional filters; MP3 playlist stream copy when codecs/rates/channels match).
- Screensaver background audio limit raised to **1 GiB** (centralized in `shared/screensaverAudio.ts`); export prefers `audioAssetId` over multipart re-upload.
- Screensaver missing-audio warning only appears when availability is confirmed `missing` (not while uploading/validating or when a valid in-memory/server asset exists).
- Optimized CFR 4K60 size estimate aligned with measured ~3 Mbit/s photographic stills (≈5+ GB / 4 h class), not the old 1 fps still baseline.
- Audio Looper: **Shuffle** is an icon-only control in the tracks header (left of Delete all); **Restore order** removed.
- Renamed remaining internal `vvr` / `VVR_*` identifiers to `ribo` / `RIBO_*` (packages, IndexedDB, env keys, Cursor skills/rules). Existing browser data and `VVR_*` env values migrate once onto the new names.
- Windows launcher output renamed from `Video factory.exe` to **`Ribo Studio.exe`** (`npm run build:launcher`).

### Removed

- Hostinger upload/deploy tooling (`hostinger-ribo-deploy` skill/rule, `npm run pack:hostinger`, `scripts/make-deploy-archive.mjs`, `archiver`).

## [1.0.0] — 2026-11-13

First official stable release of **Ribo Studio** (repository [ibrahimbilal/ribo-studio](https://github.com/ibrahimbilal/ribo-studio)).

This rebaseline establishes SemVer **1.0.0** as the product baseline. It is a branding and release-process milestone, not a rewrite of the application or its development history. Git commits, branches, and any existing tags remain unchanged. At 1.0.0, compatibility-sensitive identifiers still used the legacy `vvr` prefix (`vvr-app`, IndexedDB `vvr`, `vvr-app.zip`, `VVR_*`); those were renamed afterward (see Unreleased).

### Changed

- Product display name: **Video's Factory** → **Ribo Studio** (UI shell, docs, and repository identity).
- Official SemVer baseline set to **1.0.0**. Earlier `package.json` values such as `3.0.0` were arbitrary development metadata only — no matching Git release tag or GitHub Release existed for them.
- Version & release management: Keep a Changelog, `scripts/release.mjs` (`npm run release:*`), sidebar version label via Vite `__APP_VERSION__`, and the `release-manager` skill.
- AI context docs under `docs/ai/`; deep project map split into `.cursor/skills/ribo-project/` topic files.

### Included applications (verified at baseline)

| App | Route | What ships in 1.0.0 |
| --- | --- | --- |
| Dashboard | `/` | Multi-app shell entry; cards from nav items |
| Shorts — Ranking | `/shorts` | Vertical 9:16 ranking compilations (clips, titles, transitions, audio); FFmpeg export |
| Shorts — Image Motion | `/shorts` | Stills → pan motion, transitions, optional music; FFmpeg export |
| Screensaver | `/screensaver` | Long-form 16:9 ambient from image or looping clip; frames/adjustments; Fast VFR or Optimized CFR; multi-project IndexedDB |
| Thumbnail Studio | `/thumbnails` | Browser-only 16:9 YouTube thumbnails with resolution/duration badges; PNG/JPEG; no FFmpeg |
| Image Upscaler | `/upscale` | Exact Full HD / 2K / 4K / 8K; Lanczos3 standard; optional local Real-ESRGAN AI Lite |
| Audio Looper | `/looper` | Exact-length ambient beds from one or more tracks; Simple loop or Seamless crossfade; MP3/WAV/FLAC |

### Platform capabilities included

- Local-only workspace: Vue client + Express/FFmpeg server; no accounts or cloud project storage.
- Shared export job queue, notifications, cancel/download, and reload recovery for active renders.
- Cross-app transfers where implemented (e.g. Screensaver → Thumbnail / Image Motion).

### Legacy metadata (not official releases)

Root `package.json` previously listed **3.0.0** during development. That number was never published as an annotated Git tag (`v3.0.0`) or GitHub Release. It must not be treated as a prior official Ribo Studio release.

Full pre-baseline engineering notes remain in `docs/ai/CHANGELOG.md` and the Git commit history.
