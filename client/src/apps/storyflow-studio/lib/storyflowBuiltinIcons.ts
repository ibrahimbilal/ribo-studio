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
}

const iconSvgModules = import.meta.glob('../assets/icons/**/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export const STORYFLOW_ICON_CATEGORY_IDS: StoryflowIconCategoryId[] = [
  'tech',
  'arrows',
  'business',
  'social',
  'ui',
  'alerts',
]

export const STORYFLOW_BUILTIN_ICONS: StoryflowBuiltinIconDef[] = [
  { id: 'laptop', category: 'tech', labelKey: 'storyflow.icons.items.laptop' },
  { id: 'smartphone', category: 'tech', labelKey: 'storyflow.icons.items.smartphone' },
  { id: 'monitor', category: 'tech', labelKey: 'storyflow.icons.items.monitor' },
  { id: 'wifi', category: 'tech', labelKey: 'storyflow.icons.items.wifi' },
  { id: 'cloud', category: 'tech', labelKey: 'storyflow.icons.items.cloud' },
  { id: 'database', category: 'tech', labelKey: 'storyflow.icons.items.database' },
  { id: 'cpu', category: 'tech', labelKey: 'storyflow.icons.items.cpu' },

  { id: 'arrow-right', category: 'arrows', labelKey: 'storyflow.icons.items.arrowRight' },
  { id: 'arrow-left', category: 'arrows', labelKey: 'storyflow.icons.items.arrowLeft' },
  { id: 'arrow-up', category: 'arrows', labelKey: 'storyflow.icons.items.arrowUp' },
  { id: 'arrow-down', category: 'arrows', labelKey: 'storyflow.icons.items.arrowDown' },
  { id: 'refresh', category: 'arrows', labelKey: 'storyflow.icons.items.refresh' },
  { id: 'git-branch', category: 'arrows', labelKey: 'storyflow.icons.items.gitBranch' },

  { id: 'briefcase', category: 'business', labelKey: 'storyflow.icons.items.briefcase' },
  { id: 'chart-line', category: 'business', labelKey: 'storyflow.icons.items.chartLine' },
  { id: 'coins', category: 'business', labelKey: 'storyflow.icons.items.coins' },
  { id: 'target', category: 'business', labelKey: 'storyflow.icons.items.target' },
  { id: 'users', category: 'business', labelKey: 'storyflow.icons.items.users' },
  { id: 'calendar', category: 'business', labelKey: 'storyflow.icons.items.calendar' },

  { id: 'share', category: 'social', labelKey: 'storyflow.icons.items.share' },
  { id: 'message', category: 'social', labelKey: 'storyflow.icons.items.message' },
  { id: 'heart', category: 'social', labelKey: 'storyflow.icons.items.heart' },
  { id: 'camera', category: 'social', labelKey: 'storyflow.icons.items.camera' },
  { id: 'play-circle', category: 'social', labelKey: 'storyflow.icons.items.playCircle' },
  { id: 'globe', category: 'social', labelKey: 'storyflow.icons.items.globe' },

  { id: 'star', category: 'ui', labelKey: 'storyflow.icons.items.star' },
  { id: 'settings', category: 'ui', labelKey: 'storyflow.icons.items.settings' },
  { id: 'search', category: 'ui', labelKey: 'storyflow.icons.items.search' },
  { id: 'home', category: 'ui', labelKey: 'storyflow.icons.items.home' },
  { id: 'lock', category: 'ui', labelKey: 'storyflow.icons.items.lock' },
  { id: 'bell', category: 'ui', labelKey: 'storyflow.icons.items.bell' },

  { id: 'check-circle', category: 'alerts', labelKey: 'storyflow.icons.items.checkCircle' },
  { id: 'x-circle', category: 'alerts', labelKey: 'storyflow.icons.items.xCircle' },
  { id: 'alert-triangle', category: 'alerts', labelKey: 'storyflow.icons.items.alertTriangle' },
  { id: 'info', category: 'alerts', labelKey: 'storyflow.icons.items.info' },
  { id: 'bolt', category: 'alerts', labelKey: 'storyflow.icons.items.bolt' },
  { id: 'shield', category: 'alerts', labelKey: 'storyflow.icons.items.shield' },
]

const iconById = new Map(STORYFLOW_BUILTIN_ICONS.map((item) => [item.id, item]))

function storyflowBuiltinIconAssetKey(category: StoryflowIconCategoryId, id: string): string {
  return `../assets/icons/${category}/${id}.svg`
}

export function storyflowBuiltinIconById(iconId: string): StoryflowBuiltinIconDef | null {
  return iconById.get(iconId) ?? null
}

export function storyflowBuiltinIconSvg(iconId: string): string | null {
  const def = storyflowBuiltinIconById(iconId)
  if (!def) return null
  return iconSvgModules[storyflowBuiltinIconAssetKey(def.category, def.id)] ?? null
}

export function storyflowIconsInCategory(category: StoryflowIconCategoryId): StoryflowBuiltinIconDef[] {
  return STORYFLOW_BUILTIN_ICONS.filter((item) => item.category === category)
}