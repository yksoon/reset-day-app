import { useColorScheme, type ViewStyle } from 'react-native';

import type { ConsumableCategory } from '@/types/consumable';

/**
 * 리셋데이 디자인 토큰 — Liquid Glass (글래스모피즘)
 * 은은한 컬러 오브(AmbientBackground) 위에 반투명 유리 표면(GlassSurface)을 얹는 구조.
 */

const light = {
  primary: '#2F7BF6',
  primarySoft: 'rgba(47, 123, 246, 0.12)',
  onPrimary: '#FFFFFF',
  background: '#E8EDF7',
  /** 불투명 표면이 꼭 필요한 곳 (거의 사용하지 않음) */
  card: '#FFFFFF',
  /** 카드 안의 입력창·보조 버튼·진행 바 트랙: 회색 대신 반투명 흰 유리 */
  input: 'rgba(255, 255, 255, 0.42)',
  border: 'rgba(20, 32, 56, 0.08)',
  text: '#131824',
  textSecondary: '#475266',
  textTertiary: '#838EA1',
  disclosure: '#8B95A5',
  success: '#0FA874',
  successSoft: 'rgba(15, 168, 116, 0.14)',
  warning: '#F57F00',
  warningSoft: 'rgba(245, 127, 0, 0.14)',
  danger: '#EE3F57',
  dangerSoft: 'rgba(238, 63, 87, 0.12)',
  overlay: 'rgba(12, 18, 34, 0.32)',
  adBackground: 'rgba(110, 124, 150, 0.14)',
  adText: '#838EA1',

  // ── Glass ─────────────────────────────
  /** iOS: BlurView 위에 얹는 반투명 막 — 낮은 알파 + 강한 블러 = 투명하지만 뒤가 뽀얗게 굴절되는 유리 */
  glassFill: 'rgba(255, 255, 255, 0.30)',
  glassFillPressed: 'rgba(255, 255, 255, 0.48)',
  /** 모달·다이얼로그처럼 가독성이 중요한 두꺼운 유리 */
  glassFillThick: 'rgba(255, 255, 255, 0.50)',
  /** Android 등 블러 미사용 환경의 폴백 (블러가 없으니 가독성을 위해 불투명도를 높임) */
  glassFillFallback: 'rgba(255, 255, 255, 0.66)',
  glassFillFallbackThick: 'rgba(255, 255, 255, 0.88)',
  /** 유리 가장자리의 빛 반사(Specular) 테두리 */
  glassBorder: 'rgba(255, 255, 255, 0.65)',
  /** 유리 안쪽 상단 하이라이트 그라데이션 시작 불투명도 */
  glassSpecular: 0.38,
  glassShadow: '#1B2A4A',
  /** 브랜드 컬러 유리 (FAB·선택된 칩) */
  glassTint: 'rgba(47, 123, 246, 0.62)',

  /** 배경 컬러 오브 — 블루 / 바이올렛 / 시안 / 코랄 / 스카이 / 민트 */
  orbs: ['#4F8DFF', '#9B6BFF', '#1FD1C8', '#FF7A6B', '#38BDF8', '#34E0A1'],
  orbOpacity: 0.78,
};

export type ThemeColors = typeof light;

const dark: ThemeColors = {
  primary: '#4C93FF',
  primarySoft: 'rgba(76, 147, 255, 0.18)',
  onPrimary: '#FFFFFF',
  background: '#080B12',
  card: '#171A23',
  input: 'rgba(255, 255, 255, 0.08)',
  border: 'rgba(255, 255, 255, 0.08)',
  text: '#F1F3F7',
  textSecondary: '#AEB7C4',
  textTertiary: '#7C8696',
  disclosure: '#7C8696',
  success: '#2FD08A',
  successSoft: 'rgba(47, 208, 138, 0.16)',
  warning: '#FF9F2E',
  warningSoft: 'rgba(255, 159, 46, 0.16)',
  danger: '#FF5C70',
  dangerSoft: 'rgba(255, 92, 112, 0.16)',
  overlay: 'rgba(0, 0, 0, 0.5)',
  adBackground: 'rgba(255, 255, 255, 0.06)',
  adText: '#7C8696',

  glassFill: 'rgba(30, 34, 48, 0.32)',
  glassFillPressed: 'rgba(48, 53, 70, 0.5)',
  glassFillThick: 'rgba(24, 27, 38, 0.62)',
  glassFillFallback: 'rgba(30, 34, 46, 0.8)',
  glassFillFallbackThick: 'rgba(24, 27, 37, 0.94)',
  glassBorder: 'rgba(255, 255, 255, 0.2)',
  glassSpecular: 0.1,
  glassShadow: '#000000',
  glassTint: 'rgba(76, 147, 255, 0.6)',

  /** 배경 컬러 오브 (네온) */
  orbs: ['#2E6BFF', '#7B4DFF', '#00C2C7', '#FF5A5F', '#1E9BFF', '#00D69A'],
  orbOpacity: 0.48,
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
  xxl: 28,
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
  display: 30,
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
  /** 플로팅 배너가 화면 하단(홈 인디케이터 위)에서 떠 있는 간격 */
  bannerFloatGap: 8,
  /** 넓은 화면에서 플로팅 배너 필 최대 폭 */
  bannerMaxWidth: 560,
  fabSize: 56,
  iconCircle: 44,
  /** 최소 터치 영역 (iOS HIG 44pt). hitSlop 대신 버튼 자체 크기로 확보한다 */
  touchTarget: 44,
  /** 이 폭 이상이면 Expanded 레이아웃 (폴드 펼침 / 태블릿) */
  expandedBreakpoint: 600,
  /** Expanded 모드 콘텐츠 최대 폭 */
  expandedMaxWidth: 960,
  /** 다이얼로그 최대 폭 */
  dialogWidth: 520,
  /** 힌지를 피해 한쪽 절반에 둘 때 필요한 최소 다이얼로그 폭 */
  dialogMinWidth: 340,
  /**
   * 2열 그리드 가운데 거터. 폴더블 힌지/접힘 영역(약 24~40pt)보다 넓게 잡아
   * 부분 접힘(Book pose)에서도 카드가 접히는 선에 걸치지 않게 한다.
   */
  foldSafeGap: 56,
} as const;

/** 유리 블러 강도 (expo-blur intensity, 1~100) */
export const glass = {
  card: 65,
  chip: 55,
  modal: 75,
  /** 상태바 뒤 블러 */
  statusBar: 60,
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

/** 유리 표면용 부드러운 그림자 (iOS). Android는 반투명 배경에 elevation이 지저분해 사용하지 않는다 */
export function glassShadow(colors: ThemeColors, isDark: boolean): ViewStyle {
  return {
    shadowColor: colors.glassShadow,
    // 막이 투명해진 만큼 그림자가 유리 너머로 비치지 않도록 은은하게
    shadowOpacity: isDark ? 0.3 : 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  };
}

export function useAppTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { colors: isDark ? palette.dark : palette.light, isDark };
}
