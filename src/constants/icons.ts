import {
  AirVent,
  Bath,
  BatteryFull,
  Brush,
  Cloud,
  CarFront,
  Droplets,
  Eye,
  Fuel,
  Funnel,
  GlassWater,
  Leaf,
  Lightbulb,
  Music,
  Package,
  Pill,
  Play,
  Repeat,
  Shirt,
  ShowerHead,
  Sparkles,
  SprayCan,
  Tv,
  Utensils,
  Wind,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';

import type { ConsumableCategory } from '@/types/consumable';

/** 품목 아이콘 키 → lucide 컴포넌트. 저장 데이터에는 키(문자열)만 기록한다. */
export const ICON_MAP: Record<string, LucideIcon> = {
  brush: Brush,
  shower: ShowerHead,
  sparkles: Sparkles,
  water: GlassWater,
  airvent: AirVent,
  eye: Eye,
  car: CarFront,
  fuel: Fuel,
  bath: Bath,
  droplets: Droplets,
  filter: Funnel,
  spray: SprayCan,
  utensils: Utensils,
  wind: Wind,
  lightbulb: Lightbulb,
  battery: BatteryFull,
  shirt: Shirt,
  pill: Pill,
  leaf: Leaf,
  wrench: Wrench,
  package: Package,
  // 구독 (브랜드 아이콘 대신 일반 아이콘)
  tv: Tv,
  play: Play,
  music: Music,
  cloud: Cloud,
  repeat: Repeat,
};

export const DEFAULT_ICON_NAME = 'package';

/** 카테고리 대표 아이콘 키 (카테고리별 묶어보기 섹션 헤더) */
export const CATEGORY_ICON_NAMES: Record<ConsumableCategory, string> = {
  욕실: 'bath',
  주방: 'utensils',
  '생활/가전': 'lightbulb',
  자동차: 'car',
  기타: 'package',
  구독: 'repeat',
};

export const ICON_NAMES = Object.keys(ICON_MAP);

export function getIconComponent(iconName: string): LucideIcon {
  return ICON_MAP[iconName] ?? ICON_MAP[DEFAULT_ICON_NAME];
}
