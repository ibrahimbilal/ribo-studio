import type { Component } from 'vue'
import {
  AudioWaveform,
  BarChart3,
  Boxes,
  Image as ImageIcon,
  LayoutGrid,
  Mic,
  Music2,
  Pencil,
  Shapes,
  Sparkles,
  Type,
  Users,
  Video,
  Wallpaper,
} from '@lucide/vue'
import type { MessageKey } from '../../../i18n'

export const STORYFLOW_ASSET_ADD_MODES = [
  'image',
  'video',
  'shape',
  'text',
  'music',
  'voice',
  'background',
  'icons',
  'charts',
  'characters',
  'effects',
  'soundFx',
  'objects',
  'doodles',
] as const

export type StoryflowAssetAddMode = (typeof STORYFLOW_ASSET_ADD_MODES)[number]

export type StoryflowAssetButtonAction =
  | 'dialog'
  | 'focusVoiceover'
  | 'focusMusic'
  | 'comingSoon'
  | 'addText'

export type StoryflowAssetGridEntry =
  | {
      kind: 'button'
      mode: StoryflowAssetAddMode
      icon: Component
      labelKey: MessageKey
      action: StoryflowAssetButtonAction
    }

/** Column order per assets mockup (3 columns, top to bottom). */
export const STORYFLOW_ASSET_TYPE_GRID: StoryflowAssetGridEntry[] = [
  { kind: 'button', mode: 'shape', icon: Shapes, labelKey: 'storyflow.assets.typeShape', action: 'dialog' },
  { kind: 'button', mode: 'video', icon: Video, labelKey: 'storyflow.assets.typeVideo', action: 'dialog' },
  { kind: 'button', mode: 'image', icon: ImageIcon, labelKey: 'storyflow.assets.typeImage', action: 'dialog' },
  { kind: 'button', mode: 'voice', icon: Mic, labelKey: 'storyflow.assets.typeVoice', action: 'focusVoiceover' },
  { kind: 'button', mode: 'music', icon: Music2, labelKey: 'storyflow.assets.typeMusic', action: 'focusMusic' },
  { kind: 'button', mode: 'text', icon: Type, labelKey: 'storyflow.assets.typeText', action: 'addText' },
  { kind: 'button', mode: 'icons', icon: LayoutGrid, labelKey: 'storyflow.assets.typeIcons', action: 'comingSoon' },
  { kind: 'button', mode: 'characters', icon: Users, labelKey: 'storyflow.assets.typeCharacters', action: 'comingSoon' },
  { kind: 'button', mode: 'soundFx', icon: AudioWaveform, labelKey: 'storyflow.assets.typeSoundFx', action: 'comingSoon' },
  { kind: 'button', mode: 'charts', icon: BarChart3, labelKey: 'storyflow.assets.typeCharts', action: 'comingSoon' },
  { kind: 'button', mode: 'background', icon: Wallpaper, labelKey: 'storyflow.assets.typeBackgrounds', action: 'dialog' },
  { kind: 'button', mode: 'objects', icon: Boxes, labelKey: 'storyflow.assets.typeObjects', action: 'comingSoon' },
  { kind: 'button', mode: 'effects', icon: Sparkles, labelKey: 'storyflow.assets.typeEffects', action: 'comingSoon' },
  { kind: 'button', mode: 'doodles', icon: Pencil, labelKey: 'storyflow.assets.typeDoodles', action: 'comingSoon' },
]

export function isComingSoonAssetMode(mode: StoryflowAssetAddMode): boolean {
  return (
    mode === 'icons' ||
    mode === 'charts' ||
    mode === 'characters' ||
    mode === 'effects' ||
    mode === 'soundFx' ||
    mode === 'objects' ||
    mode === 'doodles'
  )
}