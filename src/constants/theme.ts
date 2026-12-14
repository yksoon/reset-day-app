import { useColorScheme, type ViewStyle } from 'react-native';

import { useSettingsStore } from '@/store/useSettingsStore';
import type { ConsumableCategory } from '@/types/consumable';

/**
 * 리셋데이 디자인 토큰 — Apple 순정 앱 스타일 Liquid Glass
 *
 * 배경은 깨끗한 화이트-실버(다크: 거의 검정) 단색 계열로 차분하게 두고,
 * 유리 효과는 "스크롤되는 콘텐츠가 떠 있는 투명 유리 컨트롤 뒤로 지나갈 때" 드러나게 한다.
 *  - 콘텐츠 카드: 가독성 우선의 반투명 화이트 (card)
 *  - 플로팅 컨트롤(FAB·캡슐 버튼·칩·광고 필): 맑은 투명 유리 (clear)
 */

const light = {
  primary: '#2F7BF6',
  primarySoft: 'rgba(47, 123, 246, 0.12)',
  /** 눌림 상태 · Soft 배경 위 글자(대비 AA 확보) */
  primaryPress: '#1F63D8',
  primaryStrong: '#1F5FD1',
  onPrimary: '#FFFFFF',
  /** 배경: 위는 거의 흰색, 아래로 갈수록 은은한 실버 */
  background: '#F4F5F7',
  backgroundTop: '#FAFAFC',
  /** 불투명 표면이 꼭 필요한 곳 (거의 사용하지 않음) */
  card: '#FFFFFF',
  /** 카드 안 보조 영역(입력창·통계 박스·보조 버튼·진행 바 트랙): iOS tertiarySystemFill 톤 */
  input: 'rgba(118, 118, 128, 0.08)',
  border: 'rgba(17, 24, 39, 0.08)',
  text: '#111827',
  textSecondary: '#4B5563',
  textTertiary: '#8E8E93',
  disclosure: '#8E8E93',
  /** 투명 유리 위 아이콘·글자 (FAB의 +, 캡슐 버튼 글자) */
  onGlass: '#111827',
  /** 선택된 칩: 메일 앱 '모든 메일' 칩 스타일 */
  chipSelected: '#1C1C1E',
  onChipSelected: '#FFFFFF',
  /** 칩 개수 뱃지: 비선택(유리 위 옅은 회색 필) / 선택(차콜 위 반투명 화이트) */
  chipBadge: 'rgba(118, 118, 128, 0.14)',
  chipBadgeSelected: 'rgba(255, 255, 255, 0.2)',
  /** 세그먼트 컨트롤 선택 썸 (iOS UISegmentedControl 톤) */
  segmentThumb: '#FFFFFF',
  /** 의미색: 기본(아이콘·막대) / Soft(틴트 배경) / Strong(Soft 배경 위 작은 글자, 대비 AA) */
  success: '#0FA874',
  successSoft: 'rgba(15, 168, 116, 0.14)',
  successStrong: '#0A7D57',
  warning: '#F57F00',
  warningSoft: 'rgba(245, 127, 0, 0.14)',
  warningStrong: '#A85400',
  danger: '#EE3F57',
  dangerSoft: 'rgba(238, 63, 87, 0.12)',
  dangerStrong: '#C42A41',
  overlay: 'rgba(12, 18, 34, 0.32)',
  adBackground: 'rgba(110, 124, 150, 0.14)',
  adText: '#838EA1',

  // ── Glass: 콘텐츠 카드 (가독성 우선) ─────────
  cardFill: 'rgba(255, 255, 255, 0.72)',
  cardFillPressed: 'rgba(255, 255, 255, 0.88)',
  /** 얇고 고급스러운 헤어라인 보더 */
  cardBorder: 'rgba(17, 24, 39, 0.06)',
  cardShadowOpacity: 0.05,
  /** Android(블러 없음) 카드 */
  cardFillFallback: 'rgba(255, 255, 255, 0.92)',

  // ── Glass: 플로팅 컨트롤 (맑은 투명 유리) ─────
  clearFill: 'rgba(255, 255, 255, 0.45)',
  clearFillPressed: 'rgba(255, 255, 255, 0.65)',
  /** 쨍한 화이트 하이라이트 테두리 */
  clearBorder: 'rgba(255, 255, 255, 0.85)',
  clearShadowOpacity: 0.12,
  clearFillFallback: 'rgba(255, 255, 255, 0.82)',
  /** 유리 안쪽 상단 하이라이트 그라데이션 시작 불투명도 */
  clearSpecular: 0.5,

  // ── Glass: 모달·다이얼로그 ───────────────────
  thickFill: 'rgba(250, 250, 252, 0.82)',
  thickFillFallback: 'rgba(250, 250, 252, 0.97)',

  glassShadow: '#000000',
  blurTint: 'light' as 'light' | 'dark',

  /** 온보딩 프리뷰 속 홈 화면 위젯 (실제 위젯처럼 라이트/다크 모두 딥 그린) */
  widgetPreviewBg: '#14402F',
  widgetPreviewBgEnd: '#0A2219',
  widgetPreviewText: '#FFFFFF',
  widgetPreviewMuted: 'rgba(255, 255, 255, 0.6)',
  widgetPreviewGlass: 'rgba(255, 255, 255, 0.12)',
  widgetPreviewRing: '#34D399',
  widgetPreviewTrack: 'rgba(255, 255, 255, 0.14)',

  /**
   * 카테고리 포인트 컬러 (아이콘·칩 점·선택 테두리). 서로 다른 색상환 구역에 둔다:
   * 욕실 스카이 블루 · 주방 오렌지 · 생활/가전 바이올렛 · 자동차 틸 · 기타 퓨셔/플럼.
   * 반투명 틴트는 `${color}22`(약 13%)처럼 hex 알파를 붙여 만든다 → 6자리 hex만 쓴다.
   */
  category: {
    욕실: '#3DA9FC',
    주방: '#FF8A3D',
    '생활/가전': '#8B5CF6',
    자동차: '#14B8A6',
    기타: '#C026D3',
    구독: '#F43F5E',
  } as Record<ConsumableCategory, string>,
};

export type ThemeColors = typeof light;

const dark: ThemeColors = {
  primary: '#4C93FF',
  primarySoft: 'rgba(76, 147, 255, 0.18)',
  primaryPress: '#7DB0FF',
  primaryStrong: '#7DB0FF',
  onPrimary: '#FFFFFF',
  background: '#0C0D10',
  backgroundTop: '#111216',
  card: '#1C1C1E',
  input: 'rgba(118, 118, 128, 0.2)',
  border: 'rgba(255, 255, 255, 0.08)',
  text: '#F5F5F7',
  textSecondary: '#AEAEB2',
  textTertiary: '#8E8E93',
  disclosure: '#8E8E93',
  onGlass: '#FFFFFF',
  /** 다크 배경에서는 차콜이 묻히므로 반전 (밝은 캡슐 + 검은 글씨) */
  chipSelected: '#F2F2F7',
  onChipSelected: '#1C1C1E',
  chipBadge: 'rgba(255, 255, 255, 0.14)',
  chipBadgeSelected: 'rgba(28, 28, 30, 0.12)',
  segmentThumb: '#636366',
  success: '#2FD08A',
  successSoft: 'rgba(47, 208, 138, 0.16)',
  successStrong: '#2FD08A',
  warning: '#FF9F2E',
  warningSoft: 'rgba(255, 159, 46, 0.16)',
  warningStrong: '#FFB257',
  danger: '#FF5C70',
  dangerSoft: 'rgba(255, 92, 112, 0.16)',
  dangerStrong: '#FF8394',
  overlay: 'rgba(0, 0, 0, 0.5)',
  adBackground: 'rgba(255, 255, 255, 0.06)',
  adText: '#7C8696',

  cardFill: 'rgba(28, 28, 30, 0.72)',
  cardFillPressed: 'rgba(44, 44, 46, 0.86)',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  cardShadowOpacity: 0.25,
  cardFillFallback: 'rgba(28, 28, 30, 0.94)',

  clearFill: 'rgba(58, 58, 60, 0.42)',
  clearFillPressed: 'rgba(72, 72, 74, 0.6)',
  clearBorder: 'rgba(255, 255, 255, 0.22)',
  clearShadowOpacity: 0.35,
  clearFillFallback: 'rgba(44, 44, 46, 0.86)',
  clearSpecular: 0.12,

  thickFill: 'rgba(28, 28, 30, 0.82)',
  thickFillFallback: 'rgba(28, 28, 30, 0.97)',

  glassShadow: '#000000',
  blurTint: 'dark',

  /** 온보딩 프리뷰 속 홈 화면 위젯 (실제 위젯처럼 라이트/다크 모두 딥 그린) */
  widgetPreviewBg: '#14402F',
  widgetPreviewBgEnd: '#0A2219',
  widgetPreviewText: '#FFFFFF',
  widgetPreviewMuted: 'rgba(255, 255, 255, 0.6)',
  widgetPreviewGlass: 'rgba(255, 255, 255, 0.12)',
  widgetPreviewRing: '#34D399',
  widgetPreviewTrack: 'rgba(255, 255, 255, 0.14)',

  /** 다크 배경에서 묻히지 않도록 '기타'만 한 단계 밝힌다 (나머지는 라이트와 같은 값) */
  category: {
    욕실: '#3DA9FC',
    주방: '#FF8A3D',
    '생활/가전': '#8B5CF6',
    자동차: '#14B8A6',
    기타: '#E879F9',
    구독: '#FB7185',
  },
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
  /** 온보딩 미니 앱 화면 프리뷰 전용 (실제 화면을 축소해 그린 글자) */
  micro: 9,
  tiny: 10,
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

/**
 * 타이포 스케일 — 굵은 위계(700~800)로 가독성을 확보한다. 화면은 fontSize를 직접 조합하지 말고
 * 가능하면 `Typography.tsx`(H1·H2·Body·Soft·Caption)나 이 스케일을 쓴다.
 */
export const type = {
  h1: { fontSize: fontSize.display, fontWeight: fontWeight.heavy, letterSpacing: -0.5 },
  h2: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  body: { fontSize: fontSize.md, lineHeight: 22, fontWeight: fontWeight.regular },
  soft: { fontSize: fontSize.sm, lineHeight: 19, fontWeight: fontWeight.regular },
  caption: { fontSize: fontSize.xs, lineHeight: 16, fontWeight: fontWeight.medium },
  button: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  buttonSmall: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  badge: { fontSize: fontSize.xs, fontWeight: fontWeight.bold },
  number: { fontWeight: fontWeight.heavy, fontVariant: ['tabular-nums'] },
} as const;

/** 터치 영역: 최소 44pt, 핵심 액션 48pt */
export const touch = { min: 44, comfy: 48 } as const;

export const layout = {
  /** 모바일 배너(320x50) 폭·높이 — 메인 화면 맨 아래 고정 광고 영역 */
  bannerWidth: 320,
  bannerHeight: 50,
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
  /** 플로팅 투명 유리 (FAB·캡슐 버튼) */
  clear: 65,
} as const;

export const motion = {
  /** 절제된 모션: 짧게(≤ 400ms). '동작 줄이기'가 켜져 있으면 useReduceMotion()으로 건너뛴다 */
  fadeInMs: 240,
  sheetMs: 220,
  toastMs: 3200,
  pressScale: 0.97,
  /**
   * iOS는 Alert/모달이 닫히는 애니메이션 중에 새 모달·Alert를 띄우면 무시될 수 있어,
   * 연속으로 띄울 때 이만큼 기다린다.
   */
  modalTransitionMs: 400,
} as const;

/**
 * 유리 표면 그림자 (iOS). Android는 반투명 배경에 elevation이 지저분해 사용하지 않는다.
 * - card: 콘텐츠 카드의 미세한 그림자
 * - clear: 떠 있는 유리 컨트롤의 부드러운 드롭 섀도우 (opacity 0.12, radius 16)
 */
export function glassShadow(colors: ThemeColors, kind: 'card' | 'clear'): ViewStyle {
  return kind === 'clear'
    ? {
        shadowColor: colors.glassShadow,
        shadowOpacity: colors.clearShadowOpacity,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      }
    : {
        shadowColor: colors.glassShadow,
        shadowOpacity: colors.cardShadowOpacity,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      };
}

/**
 * 현재 테마 토큰. 설정 > 화면 테마(시스템/라이트/다크) 선택을 반영한다.
 * '시스템'이면 OS 설정을 따르고, 그 외에는 사용자가 고른 값을 강제한다.
 */
export function useAppTheme() {
  const scheme = useColorScheme();
  const themeMode = useSettingsStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? scheme === 'dark' : themeMode === 'dark';
  return { colors: isDark ? palette.dark : palette.light, isDark };
}
