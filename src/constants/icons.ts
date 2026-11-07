import {
  AirVent,
  Bath,
  BatteryFull,
  Brush,
  CarFront,
  Droplets,
  Eye,
  Fuel,
  Funnel,
  GlassWater,
  Leaf,
  Lightbulb,
  Package,
  Pill,
  Shirt,
  ShowerHead,
  Sparkles,
  SprayCan,
  Utensils,
  Wind,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';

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
};

export const DEFAULT_ICON_NAME = 'package';

export const ICON_NAMES = Object.keys(ICON_MAP);

export function getIconComponent(iconName: string): LucideIcon {
  return ICON_MAP[iconName] ?? ICON_MAP[DEFAULT_ICON_NAME];
}
