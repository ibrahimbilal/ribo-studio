# Ribo Studio UI

Dark production workspace by default. Brand blue stays `#0078f8` (`--color-brand`) unless Global Settings Appearance selects another accent. Theme (`data-theme`), density (`data-density`), and UI animations (`data-ui-animations`) are applied on `documentElement` — chrome only; never export/canvas timelines. Inter is the application font. Overlay and badge artwork keep their own fonts and SVG assets.

Tokens and control classes live in `client/src/style.css`. **shadcn-vue** primitives live in `client/src/components/shadcn/` (CLI-owned; Hugeicons via `createHugeicon` + `@hugeicons/core-free-icons`). Ribo composites live in `client/src/components/studio/` (`AppDialog`, `StudioSelect`, `StudioInput`, `StudioFileUpload`, `AppAlertDialog`, export chrome, etc.). Neither layer imports Pinia stores.

shadcn semantic tokens (`--primary`, `--background`, …) are bridged from Ribo Appearance (`data-theme`, accent `--color-brand*`) in `client/src/lib/appearance.ts` and `client/src/lib/themeBridge.ts`. Legacy utilities (`bg-app`, `text-ink`, `text-subtle`, `.btn`) remain during migration; `.btn-primary` uses `--primary`.

## Tokens

Tailwind utilities come from `@theme`:

| Token | Utility | Use |
| --- | --- | --- |
| `--color-brand` | `bg-brand`, `text-brand` | Primary actions and active navigation |
| `--color-app` | `bg-app` | Application background |
| `--color-chrome` | `bg-chrome` | Sidebar, drawer, export rails |
| `--color-elevated` | `bg-elevated` | Cards and dialogs |
| `--color-elevated-hover` | `hover:bg-elevated-hover` | Dashboard card hover |
| `--color-inset` | `bg-inset` | Fields and rows inside a card |
| `--color-footer` | `bg-footer` | Ranking timeline bar |
| `--color-unread` | `bg-unread` | Unread notification row |

`--color-brand-hover`, `--color-brand-deep`, `--color-brand-on`, and `--color-brand-surface` stay compatible with existing components.

## Classes

Reuse these instead of copying color and radius values:

- `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-danger`, `.btn-success` — buttons, including focus and disabled states.
- `.field` — text, number, and select inputs.
- `.section-label` — section headings (12px, uppercase).
- `.panel` — elevated card with padding.
- `.studio-shell` / `.studio-panel` / `.studio-stage` — editor chrome using semantic tokens (`bg-app` / `bg-elevated` / `bg-inset` + `border-line`).
- `.focus-ring` — keyboard focus on links and custom buttons that are not `.btn`.
- `.dialog-backdrop`, `.dialog-card` — used by `AppDialog`.
- `.scrim` — full-editor “restoring” overlay.
- `.empty-state` — used by `AppEmptyState`.
- `.toast`, `.toast-error`, `.toast-success` — header toasts.
- `.toggle-switch` — used by `ToggleSwitch`.
- `.app-checkbox` — used by `AppCheckbox` (checked / indeterminate).
- `.app-radio` — used by `AppRadio` (brand circular radio).
- `.nav-link` / `.nav-link--active` — sidebar and mobile nav items; active gets a one-shot brand pulse.
- Labeled sidebar: Workspace / Creative tools groups in `AppSidebar.vue`; collapse uses `platform.sidebarCollapsed` (`vf-sidebar-collapsed`). Header breadcrumb is Workspace › current app.
- `.dash-enter` / `.dash-enter-delay-*` — dashboard card and hero entrance.
- `.page-enter-*` / `.page-leave-*` — `RouterView` transition in `App.vue`.
- `.drawer-scrim-enter` / `.drawer-panel-enter` — mobile nav open.
- `.notif-panel-enter` — header notification panel open.
- `.dialog-enter-*` / `.dialog-leave-*` — `AppDialog` backdrop fade and card rise.
- `.notif-item-*` — notification row enter/leave/move (`TransitionGroup name="notif-item"`); leave is fade-left with dark red background.
- `.settings-accordion__*` — expand/collapse used by `SettingsAccordion`.
- `.settings-reveal` / `.settings-reveal__inner` — toggle-driven expand/collapse (Thumbnail Show badge, Screensaver Enable subscribe animation).
- `.settings-tab` / `.settings-tab--active` — settings and mobile tab buttons.
- `.settings-pane-*` — settings tab pane enter/leave (`Transition name="settings-pane"`).

Motion tokens: `--ease-out-soft`, `--duration-fast` / `--duration-base` / `--duration-slow`. All of the above respect `prefers-reduced-motion: reduce`.

## Components

| Component | Use it for | Leave in the app |
| --- | --- | --- |
| `AppDialog` | Modal title, body slot, actions slot. Escape and the backdrop emit `cancel`. | What cancel and confirm do |
| `GlobalSettingsModal` (+ `components/settings/*`) | Application-wide settings shell with category nav | Preference logic lives in `stores/globalSettings.ts` |
| `AppMobileTabs` | Settings / Preview / Clips rows. `v-model` is the tab id. `hide-from` is `lg` or `xl`. | Which panels that id shows |
| `AppSettingsTabs` | Inspector tabs: `variant="rail"` is a full-height chrome column **outside** the settings panel (parent view); `variant="bar"` is the compact text strip inside the panel header on smaller breakpoints. Items need `id`, `label`, and Lucide `icon`. Rail tooltips open to the left. Props: `rail-from` `lg` \| `xl`. | Parent view owns rail + persisted tab; settings body gets `v-model` and optional `variant="bar"` in the header |
| `AppExportAction` | Primary export button, blocker text, optional hint, extra slot | Store handler, queue label, CPU fallback, status copy |
| `AppExportStatus` | Header export status (icon + dropdown panel, same chrome as notifications); icon only while an export is active on Shorts or Screensaver | — |
| `AppExportStatusPanel` | Export progress body: percent, bar, stat rows (used inside `AppExportStatus`) | Rows, progress, and tone from the active app export composable |
| `AppEmptyState` | shadcn `Empty`: required `#icon`, `title`, and `text` (description). `surface="panel"` (default) = white icon tile on gray chrome; `surface="dark"` = white copy + white icon tile on black preview; `surface="light"` = muted icon tile on white canvas. `fill` sizes to preview wells. | When the empty state is allowed to show |
| `AppPanel` | Titled elevated card | — |
| `AppCheckbox` | Brand checkbox with optional indeterminate state | Selection lists / select-all |
| `AppRadio` | Brand circular radio (`v-model` + `value`) | Exclusive option groups |

`SettingsAccordion` expands and collapses with a height + fade animation (chevron rotates). Do not reintroduce native `<details>` for settings sections.

Also reuse `FileDropZone`, `FileStatusBox`, `SliderField`, `ToggleSwitch`, `SettingsAccordion`, `ColorField` (swatch + hex text via `ColorHexControl`), `ColorInput` / `ColorHexControl` (Tailwind-styled native picker; hex field hidden when `concealed`; ghost `Button as="label"` with `relative cursor-pointer` for palette add), and `components/audio/` before adding a new control.

## What stays app-specific

Do not put these in a shared component:

- Canvas drawing, badge SVG layout, waveform drawing, and preview playback.
- Pinia stores, IndexedDB, and export submission.
- Column widths and scroll regions. Shorts, Screensaver, Thumbnail Studio, Image Upscaler, and Audio Looper do not share one editor grid.
- Preset controls. Duration chips, badge styles, ranking presets, and export resolutions are different interactions.

Audio Looper still hides Source Preview and Loop Plan until a file is loaded, and it keeps the custom waveform player.

A new tool should add a route, a `navItems` entry with `description` (the dashboard card is that list), and compose the classes and components above. Call the existing export or download function from the view. Do not change `server/src/` or `shared/` for a visual change.
