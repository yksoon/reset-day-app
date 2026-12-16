import { useState } from 'react';
import { Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { fontSize, fontWeight, layout, radius, spacing, useAppTheme } from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import { AD_REQUEST_OPTIONS, getAdUnitId, googleMobileAds } from '@/utils/admob';
import { useAdConsentStore } from '@/utils/adsConsent';
import { useResponsiveLayout } from '@/utils/useResponsiveLayout';

/**
 * 광고 컴포넌트 — 런타임 환경에 따라 자동 전환되는 어댑터.
 *
 * - Expo Go / 웹 / 패키지 미설치: Liquid Glass Mock UI (네이티브 모듈을 전혀 건드리지 않음)
 * - EAS Build + `react-native-google-mobile-ads` 설치: 실제 AdMob 배너
 *
 * 광고는 소모품 목록 푸터·구독 목록 푸터(항목 있을 때만)·추가 폼 스크롤 끝·설정 탭 최상단 4곳의 배너뿐이다 (전면 광고 없음).
 * 화면 코드는 이 파일의 export(`AdBannerPlaceholder`)만 사용하며,
 * Props 인터페이스는 Mock/실광고 모두 동일하게 고정한다.
 * 환경 감지·SDK 로드는 `src/utils/admob.ts`, 광고 ID는 `src/constants/monetization.ts`.
 */

export interface AdBannerPlaceholderProps {
  style?: StyleProp<ViewStyle>;
}

/**
 * 하단 배너 (실제 배너와 동일한 50pt 높이 점유).
 * 배경은 투명 — 화면에서 플로팅 유리 필로 감싸 배치한다.
 */
export function AdBannerPlaceholder({ style }: AdBannerPlaceholderProps) {
  // 동의 확인(canRequestAds) 전·거부 시에는 같은 높이의 Mock 자리표시자 (레이아웃 점프 없음)
  const canRequestAds = useAdConsentStore((state) => state.consentState === 'ready');
  return googleMobileAds && canRequestAds ? (
    <NativeBanner style={style} />
  ) : (
    <MockBanner style={style} />
  );
}

/**
 * SheetModal 본문 안 인라인 배너. 웹에서는 그리지 않는다.
 * 시트 본문 폭이 320 미만이면(좁은 창·Split View) 배너 잘림을 막기 위해 아예 렌더하지 않는다 —
 * 측정(onLayout) 없이 창 폭으로 계산하므로 레이아웃 점프가 없고, null이라 시트 `gap`도 생기지 않는다.
 */
export function InlineAdBanner({ style }: AdBannerPlaceholderProps) {
  const { width, insets, isExpanded, dialog } = useResponsiveLayout();
  if (Platform.OS === 'web') return null;
  // SheetModal과 같은 기준: Android Expanded는 카드 다이얼로그 폭, 그 외는 창 폭 − 좌우 Safe Area.
  // 본문 좌우 패딩은 SheetModal `content`의 spacing.xl
  const sheetWidth =
    Platform.OS === 'android' && isExpanded ? dialog.width : width - insets.left - insets.right;
  if (sheetWidth - spacing.xl * 2 < layout.bannerWidth) return null;
  return (
    <View style={[styles.inline, style]}>
      <AdBannerPlaceholder />
    </View>
  );
}

/** 실제 AdMob 320×50 배너. 로드 실패 시 Mock 자리표시자로 자리를 유지한다 */
function NativeBanner({ style }: AdBannerPlaceholderProps) {
  const [failed, setFailed] = useState(false);
  const { t } = useI18n();
  const unitId = getAdUnitId('banner');
  if (!googleMobileAds || !unitId || failed) return <MockBanner style={style} />;
  const { BannerAd, BannerAdSize } = googleMobileAds;
  return (
    <View accessibilityLabel={t.ads.bannerA11y} style={[styles.banner, style]}>
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.BANNER}
        requestOptions={AD_REQUEST_OPTIONS}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}

function MockBanner({ style }: AdBannerPlaceholderProps) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  return (
    <View
      accessibilityLabel={t.ads.mockA11y}
      style={[styles.banner, styles.mockBanner, { backgroundColor: colors.adBackground }, style]}>
      <Text style={[styles.bannerBadge, { color: colors.adText, borderColor: colors.adText }]}>
        AD
      </Text>
      <Text style={[styles.bannerText, { color: colors.adText }]}>{t.ads.mockText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  /** 투명 배경 래퍼: 배너 가운데 정렬 (절대 위치·유리 카드 없음) */
  inline: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  banner: {
    height: layout.bannerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  /** Mock: 실제 배너와 같은 320×50 박스 (좁은 창에서는 폭에 맞춰 줄어듦) */
  mockBanner: {
    width: layout.bannerWidth,
    maxWidth: '100%',
    borderRadius: radius.sm,
  },
  bannerBadge: {
    fontSize: fontSize.caption,
    fontWeight: fontWeight.bold,
    borderWidth: 1,
    borderRadius: radius.sm / 2,
    paddingHorizontal: spacing.xs,
  },
  bannerText: {
    fontSize: fontSize.xs,
  },
});
