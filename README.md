# Ribo Studio

Repository: [ibrahimbilal/ribo-studio](https://github.com/ibrahimbilal/ribo-studio).

A local web platform for video production. It hosts independent editor apps in one shell:

- **Shorts** (`/shorts`) — two 9:16 editors in one route:
  - **Ranking** — clip compilations: upload or link titles, order and trim, style banner and ranks, export MP4 (the original Ribo editor).
  - **Image Motion** — stills with pan motion, crossfade transitions, and optional music; export MP4.
- **Screensaver** (`/screensaver`) — long-form 16:9 ambient videos from a single image or looping video clip, frames, adjustments, optional playlist audio, multi-layer sound effects, and optional subscribe animation.
- **Thumbnail Studio** (`/thumbnails`) — browser-only YouTube thumbnails: upload an image or pull one from Screensaver, place resolution and duration badges, download PNG or JPEG (no FFmpeg).
- **Image Upscaler** (`/upscale`) — PNG, JPEG, and WebP to exact Full HD, 2K, 4K, or 8K pixels. Standard is Lanczos3 on the local server. Optional **AI Lite** uses a local Real-ESRGAN NCNN Vulkan build plus the `upscayl-lite-4x` model under `tools/realesrgan/` (no separate Upscayl app). Run `npm run setup:ai-lite` to fetch artifacts. Details: `docs/image-upscaler.md`.
- **Audio Looper** (`/looper`) — repeat one or more short audio files to an exact duration (1 minute to 12 hours) as MP3, WAV, or FLAC. Simple mode uses FFmpeg stream looping; Seamless mode equal-power crossfades between repeats (playlist-aware).
- **StoryFlow** (`/storyflow`) — multi-scene stories on a canvas (several aspect ratios): images, video layers, text, shapes, Animate.css effects, project-timeline narration, background music, scene transitions, and MP4 export (client frame capture plus server FFmpeg).

There are no accounts and no cloud project storage. The Vue client talks to an Express renderer with bundled FFmpeg. Thumbnail Studio runs entirely in the browser.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- About 1 GB free for dependencies and temporary media
- Ports `5173` (dev client) and `3001` (API) in local development

FFmpeg and ffprobe ship with the server package (`ffmpeg-static`, `ffprobe-static`).

## Setup

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173).

On Windows, `npm run launch` starts the same dev stack and opens the browser once Vite is ready. Optional **`Ribo Studio.exe`** in the repo root (build with `npm run build:launcher`) wraps the same flow; Node and npm must still be on `PATH`.

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | API + Vite dev server with hot reload |
| `npm run launch` | Dev stack + open browser (Windows-friendly) |
| `npm run build:prod` / `npm run start:prod` | Production client build + server bundle |
| `npm run typecheck` | Client and server TypeScript |
| `npm run test:screensaver` | Short static-image screensaver render + ffprobe check |
| `npm run test:ranking` | Two-clip ranking render + ffprobe check |
| `npm run test:image-motion` | Image Motion shared contracts + short FFmpeg render check |
| `npm run test:thumbnail` | Thumbnail document contract tests |
| `npm run test:storyflow` | StoryFlow document, animation, voiceover, and export paint tests |
| `npm run test:upscaler` | Upscaler engines, batch, ZIP, and HTTP checks. AI runs only if `RIBO_AI_UPSCALER_INTEGRATION=1` |
| `npm run test:audio-looper` | Audio Looper contract tests, HTTP rejection, and short FFmpeg loop/crossfade checks |
| `npm run frames:thumbs -w client` | Regenerate 150px Screensaver picker thumbs after editing `client/src/assets/frames/*.png` |

More scripts (benchmarks, visual tests) are listed in `.cursor/skills/ribo-project/run.md` and `docs/ai/PROJECT_MAP.md`.

## Architecture

```
client/src/
  App.vue                 Platform shell (collapsible labeled sidebar, header breadcrumb, export status, notifications, toasts)
  components/shadcn/      shadcn-vue primitives; `components/studio/` Ribo composites; `style.css` design tokens
  app/router.ts           Routes: /, /shorts, /screensaver, /thumbnails, /upscale, /looper, /storyflow
  apps/ranking-videos/    Ranking Shorts editor
  apps/image-motion-shorts/ Image Motion Shorts editor (mode on /shorts)
  apps/frame-screensaver/ Screensaver editor
  apps/thumbnail-studio/  Thumbnail editor (canvas + badge SVGs)
  apps/image-upscaler/    Image upscaler UI. Lanczos3 is `server/src/imageUpscaler.ts`; optional AI Lite is `server/src/realesrganEngine.ts`
  apps/audio-looper/      Audio Looper editor
  apps/storyflow-studio/  StoryFlow scene editor
  stores/platform.ts      Renderer health, global toasts, navigation UI
  stores/project.ts       Ranking project state
server/src/
  index.ts                HTTP API
  jobs.ts                 Single FFmpeg render queue (ranking, image-motion, screensaver, audio-looper, storyflow)
  render.ts               Ranking FFmpeg pipeline
  renderImageMotion.ts    Image Motion FFmpeg pipeline
  renderScreensaver.ts    Screensaver FFmpeg pipeline
  renderAudioLooper.ts    Audio Looper FFmpeg pipeline
  renderStoryflow.ts      StoryFlow FFmpeg mux after client frame upload
  audioLooperRoutes.ts    POST /api/audio-looper/export
  storyflowExportRoutes.ts POST /api/storyflow/export
shared/
  frame.ts, timeline.ts   Ranking layout and timing
  imageMotion*.ts         Image Motion project and timeline
  screensaver.ts          Screensaver resolutions, durations, limits
  thumbnailProject.ts     Thumbnail document and export sizes
  audioLooper.ts          Audio Looper formats, duration limits, loop settings
  storyflow*.ts           StoryFlow scenes, animations, voiceover, export
```

### Routes

- `/` — Dashboard with app cards
- `/shorts` — Shorts editor (Ranking and Image Motion modes)
- `/screensaver` — Screensaver editor
- `/thumbnails` — Thumbnails
- `/upscale` — Image Upscaler
- `/looper` — Audio Looper
- `/storyflow` — StoryFlow editor

Direct URLs and refresh work in production; Express serves `client/dist` with SPA fallback.

### Persistence

- **Shorts (Ranking)** — IndexedDB `ribo` v2, key `meta/ranking-videos` (migrated from legacy `meta/current`). Clip files and music unchanged.
- **Shorts (Image Motion)** — IndexedDB `image-motion` store (project meta, still blobs, optional music).
- **Screensaver** — IndexedDB `screensaver` store (`project`, `source`, `audio`). Shorts **New project** does not clear screensaver data.
- **Thumbnail Studio** — multi-project library for the current SPA session (cleared on full page load via session cleanup).
- **Image Upscaler** — not persisted; batch lives in memory for the session.
- **Audio Looper** — duration, loop, fade, volume, and format in `localStorage` (`vf-audio-looper-settings`). Source files stay in memory only (no stale filesystem paths).
- **StoryFlow** — IndexedDB `storyflow` (projects) and `storyflow-audio` (narration blobs); survives full page reload.

### Rendering

One FFmpeg job runs at a time globally. Ranking Shorts, Image Motion Shorts, Screensaver, Audio Looper, and StoryFlow share `GET/POST /api/jobs/:id` for progress, cancel, and download. Each of those apps can queue up to 12 exports. Active Shorts and Screensaver exports show progress in the header export-status control; completed jobs also appear in the header notification panel. Duration checks allow ±max(0.25s, 1% of target) capped at 1.5s. Image Upscaler uses a separate job path under `/api/image-upscaler/*` (not the FFmpeg queue).

Screensaver limits (also enforced on the server):

- Output: 1920×1080, 2560×1440, or 3840×2160; 1, 24, 30, or 60 fps
- Duration: 30 minutes to 10 hours (presets or custom minutes in the UI)
- Source: one image (static) or one video (loop); optional background audio

## Shorts

Use the mode bar on `/shorts` to switch between **Ranking** and **Image Motion**. Both export 9:16 MP4 through the shared FFmpeg queue; previews use a fitted canvas without CSS scale transforms.

### Ranking

Upload clips (or link titles only), order and trim, style banner and ranks, preview, export MP4. Queue multiple exports from one project; the server encodes one job at a time. See `docs/ai/PROJECT_MAP.md` and `.cursor/skills/ribo-project/ranking.md` for file-level detail.

### Image Motion

1. Add still images (upload or **Send to Image Motion** from Screensaver).
2. Set duration per image, pan motion, and crossfade transitions between segments.
3. Optionally add background music.
4. Export MP4 with the same encoding method options as Screensaver (from Global Settings).

Total timeline length is the sum of image durations (crossfades do not shorten the export). See `docs/ai/PROJECT_MAP.md` and `.cursor/skills/ribo-project/ranking.md` (Image Motion Shorts section).

## Screensaver

1. Upload a JPG, PNG, WebP, MP4, MOV, or WebM file.
2. Place the image on the canvas: drag, scale from the corners, rotate, and crop. The original file is kept. Fit, fill, and center change the export. The zoom slider only changes the view.
3. Pick a frame from the bundled PNG set or upload your own. Bundled frames ship in `client/src/assets/frames/`; the picker uses smaller thumbs, preview and export use the full PNG. Uploaded frames are stored on the server (40 MB max). Click a thumbnail to lay it over the picture; transparent areas stay open. Click it again to clear it.
4. Adjust brightness, contrast, saturation, exposure, temperature, tint, highlights, shadows, sharpness, blur, grayscale, and sepia. Each slider resets on its own, or reset them all. Before/after compares with the adjustments off.
5. Choose duration, resolution, a profile, and an encoding method. New static images use Static Art at 1 fps. Auto uses a hardware encoder only after a short timed test beats libx264. If a hardware encoder you picked cannot start, the job stops and offers CPU.
6. Optionally add playlist audio and up to eight looping sound-effect layers (built-in ambience library plus uploads).
7. Export MP4. Progress appears in the header while encoding; download starts after the file is checked.

Static images are drawn once at the output size and then looped. A matching H.264 video with no crop, frame, or color change is copied instead of re-encoded. Undo is Ctrl+Z or Cmd+Z. Redo is Ctrl+Shift+Z or Cmd+Shift+Z. Arrow keys nudge the image when the canvas is focused.

Long 4K exports can still take a long time. The size estimate is an extrapolation from short local encodes, not a bitrate guarantee. Measured times are in `.cursor/skills/ribo-project/screensaver.md`.

## Thumbnail Studio

1. Open an image (PNG, JPEG, or WebP) or use **Create Thumbnail** from Screensaver.
2. Toggle resolution and duration badges, pick catalog labels, style, size, and position (drag or presets).
3. **Download Thumbnail** as PNG or JPEG at 720p, 1080p, or 4K. No server render.

Transfers from Screensaver can pre-fill badge text from output resolution and duration. Badge artwork is SVG under `client/src/assets/thumbnail-badges/`.

## Audio Looper

1. Drop or choose one or more MP3, WAV, FLAC, M4A, AAC, or OGG files (max 512 MB each, up to 30 tracks in playlist mode). The editor shows duration, size, and a waveform when the file is small enough to decode safely in the browser.
2. Pick a target length: 30 minutes through 12 hours, or enter custom minutes (same duration range as Screensaver; 60 seconds minimum).
3. Choose **Simple** (repeat and trim to the exact length) or **Seamless** (equal-power crossfade between repeats). Crossfade is 0.01–5s and must stay under half the source length.
4. Optional fade in/out (0–30s) and volume (0–200%). Export MP3 (128–320 kbps), 16-bit WAV, or FLAC.
5. Export queues on the shared FFmpeg renderer. Progress, cancel, and download live in the header (notifications when finished).

If the source is already longer than the target, the file is trimmed rather than looped. Seamless joins are meant for ambient beds; they will not hide cuts in speech or strongly rhythmic music.

Manual check: open `/looper`, drop a few-second WAV, export 10s in Simple (set `RIBO_AUDIO_LOOPER_TEST=1` on the server to allow targets under 60s), confirm the header download extension matches the format, then repeat with Seamless and listen at the first join.

Playlist mode can crossfade between multiple tracks. **Send to Screensaver** transfers sources and loop settings as a server-side audio recipe without requiring a lossy intermediate export.

## StoryFlow

1. Create scenes on the canvas (aspect ratio and 1080p/4K export size in project settings): images, uploaded video layers, text, and shapes; per-scene background color or cover-fit wallpaper.
2. Edit the multi-scene timeline (duration, clips, zoom/seek). Animate elements with entrance and exit presets (Animate.css-backed timeline).
3. Add narration clips on the project timeline (record in the browser or import audio) and optional background music.
4. Preview with play, pause, and seek; adjust scene transitions between scenes.
5. Export MP4: the client captures frames, then the server muxes video and audio via `POST /api/storyflow/export`.

Projects and narration audio persist in IndexedDB across reloads. See `docs/ai/PROJECT_MAP.md` and `docs/ai/FEATURES.md` (StoryFlow section).

## Adding another app

1. Add a route in `client/src/app/router.ts` and an entry in `client/src/app/navigation.ts`.
2. Create `client/src/apps/<app-name>/` with its own view, store, and components.
3. Add API routes under a dedicated prefix (e.g. `/api/my-app/...`) if server rendering is needed.
4. Register new job types in `server/src/jobs.ts` if the app exports video.

## Migration from single-app RIBO

- Saved ranking projects load automatically (`current` → `ranking-videos`).
- Bookmark `/shorts` instead of `/` for the editor. Old `/ranking-videos` redirects.
- No change to ranking export API (`POST /api/export`).

## Limitations

- One FFmpeg render queue for the whole platform (ranking, image-motion, screensaver, audio-looper, storyflow).
- Audio Looper Seamless mode is an equal-power overlap of the source tail and head, not a promise of inaudible joins on arbitrary music or speech.
- Server temp files expire on the existing schedule (`server/tmp`).
- Smooth video loops encode one crossfaded cycle and then copy it when that file is valid; otherwise the export falls back and says so.
- Stream copy is only used for H.264 yuv420p sources that already match the output and have no crop, rotation, frame, or color change.
- 1 fps is the default for new static images. Some players want 24 or 30; both are still available.
- Video color adjustments use FFmpeg filters with the same slider values. A moving preview can differ slightly from the file because the canvas blur is not `gblur`. Static exports are the editor bitmap.
- Preview does not play the full multi-hour timeline; duration is applied at export.
- Auto will not silently replace an encoder you picked. It does fall back to CPU when Auto itself fails.
