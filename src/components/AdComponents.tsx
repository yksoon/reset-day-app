import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { fontSize, fontWeight, layout, radius, spacing, useAppTheme } from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import { AD_REQUEST_OPTIONS, getAdUnitId, googleMobileAds } from '@/utils/admob';

/**
 * 광고 컴포넌트 — 런타임 환경에 따라 자동 전환되는 어댑터.
 *
 * - Expo Go / 웹 / 패키지 미설치: Liquid Glass Mock UI (네이티브 모듈을 전혀 건드리지 않음)
 * - EAS Build + `react-native-google-mobile-ads` 설치: 실제 AdMob 배너 (비맞춤형)
 *
 * 광고는 메인 리스트 푸터의 하단 배너 하나뿐이다 (전면 광고 없음).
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
  return googleMobileAds ? <NativeBanner style={style} /> : <MockBanner style={style} />;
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
