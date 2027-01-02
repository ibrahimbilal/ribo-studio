import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  BellIcon,
  Briefcase01Icon,
  Calendar01Icon,
  Camera01Icon,
  CancelCircleIcon,
  ChartLineData01Icon,
  CheckmarkCircle01Icon,
  CloudIcon,
  Coins01Icon,
  CpuIcon,
  Database01Icon,
  FavouriteIcon,
  GitBranchIcon,
  Globe02Icon,
  Home01Icon,
  InformationCircleIcon,
  LaptopIcon,
  LockIcon,
  Message01Icon,
  MonitorIcon,
  PlayCircleIcon,
  RefreshCwIcon,
  Search01Icon,
  Settings01Icon,
  Share01Icon,
  Shield01Icon,
  SmartphoneIcon,
  StarIcon,
  Target01Icon,
  TriangleAlertIcon,
  UserGroupIcon,
  WifiIcon,
  ZapIcon,
} from '@hugeicons/core-free-icons'
import { serializeStoryflowHugeiconSvg, type StoryflowHugeiconIcon } from './storyflowHugeiconSvg'

export const STORYFLOW_BUILTIN_HUGEICONS: Record<string, StoryflowHugeiconIcon> = {
  laptop: LaptopIcon,
  smartphone: SmartphoneIcon,
  monitor: MonitorIcon,
  wifi: WifiIcon,
  cloud: CloudIcon,
  database: Database01Icon,
  cpu: CpuIcon,

  'arrow-right': ArrowRight01Icon,
  'arrow-left': ArrowLeft01Icon,
  'arrow-up': ArrowUp01Icon,
  'arrow-down': ArrowDown01Icon,
  refresh: RefreshCwIcon,
  'git-branch': GitBranchIcon,

  briefcase: Briefcase01Icon,
  'chart-line': ChartLineData01Icon,
  coins: Coins01Icon,
  target: Target01Icon,
  users: UserGroupIcon,
  calendar: Calendar01Icon,

  share: Share01Icon,
  message: Message01Icon,
  heart: FavouriteIcon,
  camera: Camera01Icon,
  'play-circle': PlayCircleIcon,
  globe: Globe02Icon,

  star: StarIcon,
  settings: Settings01Icon,
  search: Search01Icon,
  home: Home01Icon,
  lock: LockIcon,
  bell: BellIcon,

  'check-circle': CheckmarkCircle01Icon,
  'x-circle': CancelCircleIcon,
  'alert-triangle': TriangleAlertIcon,
  info: InformationCircleIcon,
  bolt: ZapIcon,
  shield: Shield01Icon,
}

export const STORYFLOW_BUILTIN_ICON_IDS = Object.keys(STORYFLOW_BUILTIN_HUGEICONS)

export function storyflowBuiltinHugeicon(iconId: string): StoryflowHugeiconIcon | null {
  return STORYFLOW_BUILTIN_HUGEICONS[iconId] ?? null
}

export function storyflowBuiltinIconSvg(iconId: string, strokeWidth = 2): string | null {
  const icon = storyflowBuiltinHugeicon(iconId)
  if (!icon) return null
  return serializeStoryflowHugeiconSvg(icon, { strokeWidth })
}