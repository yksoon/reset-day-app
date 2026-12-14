import {
  AirVent,
  Bath,
  BatteryFull,
  BookOpen,
  Brush,
  Cloud,
  CreditCard,
  CarFront,
  Droplets,
  Dumbbell,
  Eye,
  Fuel,
  Funnel,
  Gamepad2,
  GlassWater,
  Leaf,
  Lightbulb,
  Music,
  Newspaper,
  Package,
  Pill,
  Play,
  Repeat,
  Shirt,
  ShowerHead,
  Smartphone,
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
  card: CreditCard,
  news: Newspaper,
  game: Gamepad2,
  book: BookOpen,
  fitness: Dumbbell,
  phone: Smartphone,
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

/** 구독 폼에서 고르는 아이콘 (일반 아이콘만, 브랜드 로고 금지) */
export const SUBSCRIPTION_ICON_KEYS: readonly string[] = [
  'repeat',
  'tv',
  'play',
  'music',
  'cloud',
  'card',
  'news',
  'game',
  'book',
  'fitness',
  'phone',
];

/** 소모품 폼에서 고르는 아이콘 (구독 전용 아이콘 제외) */
export const CONSUMABLE_ICON_KEYS: readonly string[] = ICON_NAMES.filter(
  (key) => !SUBSCRIPTION_ICON_KEYS.includes(key),
);

/**
 * 폼에 보일 아이콘 목록. 저장된 항목이 반대쪽 세트의 아이콘을 쓰면 선택 상태가 보이도록 끝에 덧붙인다.
 */
export function getFormIconKeys(isSubscription: boolean, currentKey?: string): string[] {
  const base = isSubscription ? SUBSCRIPTION_ICON_KEYS : CONSUMABLE_ICON_KEYS;
  return currentKey && ICON_MAP[currentKey] && !base.includes(currentKey)
    ? [...base, currentKey]
    : [...base];
}

export function getIconComponent(iconName: string): LucideIcon {
  return ICON_MAP[iconName] ?? ICON_MAP[DEFAULT_ICON_NAME];
}
