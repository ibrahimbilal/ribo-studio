import type { MessageKey } from '../../../i18n'

export type StoryflowIconCategoryId =
  | 'tech'
  | 'arrows'
  | 'business'
  | 'social'
  | 'ui'
  | 'alerts'

export interface StoryflowBuiltinIconDef {
  id: string
  category: StoryflowIconCategoryId
  labelKey: MessageKey
  /** SVG path `d` values (24×24 viewBox, stroke-friendly). */
  paths: string[]
}

export const STORYFLOW_ICON_CATEGORY_IDS: StoryflowIconCategoryId[] = [
  'tech',
  'arrows',
  'business',
  'social',
  'ui',
  'alerts',
]

export const STORYFLOW_BUILTIN_ICONS: StoryflowBuiltinIconDef[] = [
  { id: 'laptop', category: 'tech', labelKey: 'storyflow.icons.items.laptop', paths: ['M3 6h18v10H3z', 'M2 18h20'] },
  { id: 'smartphone', category: 'tech', labelKey: 'storyflow.icons.items.smartphone', paths: ['M8 3h8v18H8z', 'M11 18h2'] },
  { id: 'monitor', category: 'tech', labelKey: 'storyflow.icons.items.monitor', paths: ['M3 5h18v12H3z', 'M8 21h8', 'M12 17v4'] },
  { id: 'wifi', category: 'tech', labelKey: 'storyflow.icons.items.wifi', paths: ['M5 12.55a11 11 0 0 1 14.08 0', 'M8.53 16.11a6 6 0 0 1 6.95 0', 'M12 20h.01'] },
  { id: 'cloud', category: 'tech', labelKey: 'storyflow.icons.items.cloud', paths: ['M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z'] },
  { id: 'database', category: 'tech', labelKey: 'storyflow.icons.items.database', paths: ['M12 3c-4.97 0-9 1.79-9 4v10c0 2.21 4.03 4 9 4s9-1.79 9-4V7c0-2.21-4.03-4-9-4z', 'M3 7c0 2.21 4.03 4 9 4s9-1.79 9-4', 'M3 12c0 2.21 4.03 4 9 4s9-1.79 9-4'] },
  { id: 'cpu', category: 'tech', labelKey: 'storyflow.icons.items.cpu', paths: ['M9 3v2', 'M15 3v2', 'M9 19v2', 'M15 19v2', 'M3 9h2', 'M3 15h2', 'M19 9h2', 'M19 15h2', 'M7 7h10v10H7z'] },

  { id: 'arrow-right', category: 'arrows', labelKey: 'storyflow.icons.items.arrowRight', paths: ['M5 12h14', 'M13 6l6 6-6 6'] },
  { id: 'arrow-left', category: 'arrows', labelKey: 'storyflow.icons.items.arrowLeft', paths: ['M19 12H5', 'M11 6l-6 6 6 6'] },
  { id: 'arrow-up', category: 'arrows', labelKey: 'storyflow.icons.items.arrowUp', paths: ['M12 19V5', 'M6 11l6-6 6 6'] },
  { id: 'arrow-down', category: 'arrows', labelKey: 'storyflow.icons.items.arrowDown', paths: ['M12 5v14', 'M6 13l6 6 6-6'] },
  { id: 'refresh', category: 'arrows', labelKey: 'storyflow.icons.items.refresh', paths: ['M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5', 'M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16', 'M16 16h5v5'] },
  { id: 'git-branch', category: 'arrows', labelKey: 'storyflow.icons.items.gitBranch', paths: ['M6 3v12', 'M18 9a3 3 0 1 0-3-3', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M18 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 15h8'] },

  { id: 'briefcase', category: 'business', labelKey: 'storyflow.icons.items.briefcase', paths: ['M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', 'M4 7h16v12H4z', 'M4 12h16'] },
  { id: 'chart-line', category: 'business', labelKey: 'storyflow.icons.items.chartLine', paths: ['M3 3v18h18', 'M7 14l4-4 3 3 5-6'] },
  { id: 'coins', category: 'business', labelKey: 'storyflow.icons.items.coins', paths: ['M12 3v18', 'M17 6a4 4 0 1 0-8 0', 'M19 10a4 4 0 1 1-8 0'] },
  { id: 'target', category: 'business', labelKey: 'storyflow.icons.items.target', paths: ['M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0', 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0', 'M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'] },
  { id: 'users', category: 'business', labelKey: 'storyflow.icons.items.users', paths: ['M16 19v-2a4 4 0 0 0-8 0v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'] },
  { id: 'calendar', category: 'business', labelKey: 'storyflow.icons.items.calendar', paths: ['M8 3v2', 'M16 3v2', 'M4 9h16', 'M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'] },

  { id: 'share', category: 'social', labelKey: 'storyflow.icons.items.share', paths: ['M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7', 'M16 6l-4-4-4 4', 'M12 2v14'] },
  { id: 'message', category: 'social', labelKey: 'storyflow.icons.items.message', paths: ['M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 0 1 8-8h4a8 8 0 0 1 8 8z'] },
  { id: 'heart', category: 'social', labelKey: 'storyflow.icons.items.heart', paths: ['M12 20l-1.45-1.32C5.4 14.36 2 11.28 2 7.5A4.5 4.5 0 0 1 6.5 3c1.74 0 3.41 1 4.5 2.09C12.09 4 13.76 3 15.5 3 19.64 3 22 6.07 22 10.28c0 3.78-3.4 6.86-8.55 11.54L12 20z'] },
  { id: 'camera', category: 'social', labelKey: 'storyflow.icons.items.camera', paths: ['M4 8h3l2-3h6l2 3h3v11H4z', 'M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'] },
  { id: 'play-circle', category: 'social', labelKey: 'storyflow.icons.items.playCircle', paths: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M10 8l6 4-6 4z'] },
  { id: 'globe', category: 'social', labelKey: 'storyflow.icons.items.globe', paths: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M3 12h18', 'M12 3a15 15 0 0 1 0 18', 'M12 3a15 15 0 0 0 0 18'] },

  { id: 'star', category: 'ui', labelKey: 'storyflow.icons.items.star', paths: ['M12 3l2.4 7.4H22l-6 4.6 2.3 7-6.3-4.6L5.7 22l2.3-7-6-4.6h7.6z'] },
  { id: 'settings', category: 'ui', labelKey: 'storyflow.icons.items.settings', paths: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 8 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 8a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 8 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 8c.26 0 .51.09.71.26H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'] },
  { id: 'search', category: 'ui', labelKey: 'storyflow.icons.items.search', paths: ['M11 11m-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0', 'M16 16l4 4'] },
  { id: 'home', category: 'ui', labelKey: 'storyflow.icons.items.home', paths: ['M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z'] },
  { id: 'lock', category: 'ui', labelKey: 'storyflow.icons.items.lock', paths: ['M7 11V8a5 5 0 0 1 10 0v3', 'M6 11h12v10H6z'] },
  { id: 'bell', category: 'ui', labelKey: 'storyflow.icons.items.bell', paths: ['M12 3a5 5 0 0 1 5 5v4l2 2v1H5v-1l2-2V8a5 5 0 0 1 5-5z', 'M10 21h4'] },

  { id: 'check-circle', category: 'alerts', labelKey: 'storyflow.icons.items.checkCircle', paths: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M8 12l3 3 5-6'] },
  { id: 'x-circle', category: 'alerts', labelKey: 'storyflow.icons.items.xCircle', paths: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M15 9l-6 6', 'M9 9l6 6'] },
  { id: 'alert-triangle', category: 'alerts', labelKey: 'storyflow.icons.items.alertTriangle', paths: ['M12 4L2 20h20z', 'M12 10v4', 'M12 18h.01'] },
  { id: 'info', category: 'alerts', labelKey: 'storyflow.icons.items.info', paths: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 10v6', 'M12 8h.01'] },
  { id: 'bolt', category: 'alerts', labelKey: 'storyflow.icons.items.bolt', paths: ['M13 3L5 14h6l-1 7 9-13h-6z'] },
  { id: 'shield', category: 'alerts', labelKey: 'storyflow.icons.items.shield', paths: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'] },
]

const iconById = new Map(STORYFLOW_BUILTIN_ICONS.map((item) => [item.id, item]))

export function storyflowBuiltinIconById(iconId: string): StoryflowBuiltinIconDef | null {
  return iconById.get(iconId) ?? null
}

export function storyflowIconsInCategory(category: StoryflowIconCategoryId): StoryflowBuiltinIconDef[] {
  return STORYFLOW_BUILTIN_ICONS.filter((item) => item.category === category)
}