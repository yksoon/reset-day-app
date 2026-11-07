import { useColorScheme, type ViewStyle } from 'react-native';

import type { ConsumableCategory } from '@/types/consumable';

/** 토스/당근 스타일 카드 UI 디자인 토큰 */

const light = {
  primary: '#3182F6',
  primarySoft: '#E8F3FF',
  onPrimary: '#FFFFFF',
  background: '#F2F4F6',
  card: '#FFFFFF',
  cardPressed: '#F9FAFB',
  input: '#F2F4F6',
  border: '#E5E8EB',
  text: '#191F28',
  textSecondary: '#4E5968',
  textTertiary: '#8B95A1',
  disclosure: '#8B95A1',
  success: '#00B368',
  successSoft: '#E5F8EF',
  warning: '#FF8A00',
  warningSoft: '#FFF3E0',
  danger: '#F04452',
  dangerSoft: '#FEECEE',
  overlay: 'rgba(0, 0, 0, 0.45)',
  adBackground: '#E9ECEF',
  adText: '#8B95A1',
  shadow: '#000000',
};

export type ThemeColors = typeof light;

const dark: ThemeColors = {
  primary: '#4C96FF',
  primarySoft: '#1C2B44',
  onPrimary: '#FFFFFF',
  background: '#101013',
  card: '#1D1D22',
  cardPressed: '#26262C',
  input: '#2A2A31',
  border: '#2F2F37',
  text: '#F2F3F5',
  textSecondary: '#B0B8C1',
  textTertiary: '#7E8792',
  disclosure: '#7E8792',
  success: '#2FD08A',
  successSoft: '#163327',
  warning: '#FF9F2E',
  warningSoft: '#3A2A14',
  danger: '#FF5C69',
  dangerSoft: '#3D1C20',
  overlay: 'rgba(0, 0, 0, 0.65)',
  adBackground: '#25252B',
  adText: '#7E8792',
  shadow: '#000000',
};

export const palette = { light, dark } as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const fontSize = {
  /** 공정위 대가성 문구 전용 (11px) */
  caption: 11,
  xs: 12,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  display: 28,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;

export const layout = {
  /** 모바일 배너(320x50) 높이 */
  bannerHeight: 50,
  fabSize: 56,
  iconCircle: 44,
  maxContentWidth: 640,
  /** 최소 터치 영역 (iOS HIG 44pt). hitSlop 대신 버튼 자체 크기로 확보한다 */
  touchTarget: 44,
} as const;

export const motion = {
  /**
   * iOS는 Alert/모달이 닫히는 애니메이션 중에 새 모달·Alert를 띄우면 무시될 수 있어,
   * 연속으로 띄울 때 이만큼 기다린다.
   */
  modalTransitionMs: 400,
} as const;

/** 카테고리별 포인트 컬러 (라이트/다크 공용) */
export const categoryColors: Record<ConsumableCategory, string> = {
  욕실: '#3DA9FC',
  주방: '#FF8A3D',
  '생활/가전': '#8B5CF6',
  자동차: '#14B8A6',
  기타: '#94A3B8',
};

export function cardShadow(isDark: boolean): ViewStyle {
  if (isDark) return {};
  return {
    shadowColor: light.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  };
}

export function useAppTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { colors: isDark ? palette.dark : palette.light, isDark };
}
