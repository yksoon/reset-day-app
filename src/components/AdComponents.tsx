import { useEffect, useEffectEvent, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ADMOB_CONFIG } from '@/constants/monetization';
import { fontSize, fontWeight, glass, layout, radius, spacing, useAppTheme } from '@/constants/theme';
import { AD_REQUEST_OPTIONS, getAdUnitId, googleMobileAds } from '@/utils/admob';
import { useResponsiveLayout } from '@/utils/useResponsiveLayout';

import { GlassSurface } from './GlassSurface';
import { MODAL_ORIENTATIONS } from './SheetModal';

/**
 * 광고 컴포넌트 — 런타임 환경에 따라 자동 전환되는 어댑터.
 *
 * - Expo Go / 웹 / 패키지 미설치: Liquid Glass Mock UI (네이티브 모듈을 전혀 건드리지 않음)
 * - EAS Build + `react-native-google-mobile-ads` 설치: 실제 AdMob 배너 / 전면 광고
 *
 * 화면 코드는 이 파일의 export(`AdBannerPlaceholder`, `InterstitialAdModal`)만 사용하며,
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
  const unitId = getAdUnitId('banner');
  if (!googleMobileAds || !unitId || failed) return <MockBanner style={style} />;
  const { BannerAd, BannerAdSize } = googleMobileAds;
  return (
    <View accessibilityLabel="광고" style={[styles.banner, style]}>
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
  return (
    <View
      accessibilityLabel="광고 영역"
      style={[styles.banner, styles.mockBanner, { backgroundColor: colors.adBackground }, style]}>
      <Text style={[styles.bannerBadge, { color: colors.adText, borderColor: colors.adText }]}>
        AD
      </Text>
      <Text style={[styles.bannerText, { color: colors.adText }]}>광고 배너 영역 (320×50)</Text>
    </View>
  );
}

export interface InterstitialAdModalProps {
  visible: boolean;
  /** 광고가 닫혔을 때 호출 */
  onClose: () => void;
}

const CLOSE_DELAY_SECONDS = 3;
const AD_CARD_MAX_WIDTH = 420;
/** 카드 헤더(AD 배지·닫기 버튼)와 여백이 차지하는 높이 */
const AD_HEADER_ALLOWANCE = 96;

/** '오늘 교체 완료' 누적 횟수 도달 시 노출되는 전면 광고 */
export function InterstitialAdModal({ visible, onClose }: InterstitialAdModalProps) {
  if (googleMobileAds) {
    // 실제 전면 광고는 SDK가 자체 전체 화면으로 띄우므로 RN Modal을 쓰지 않는다
    return visible ? <NativeInterstitial onClose={onClose} /> : null;
  }
  return <MockInterstitialModal visible={visible} onClose={onClose} />;
}

/**
 * 실제 AdMob 전면 광고: 마운트 시 로드 → 로드되면 표시 → 닫히거나 실패/타임아웃이면 onClose.
 * 광고가 없더라도 사용자 흐름은 절대 막지 않는다.
 */
function NativeInterstitial({ onClose }: { onClose: () => void }) {
  const handleDone = useEffectEvent(() => onClose());

  useEffect(() => {
    const unitId = getAdUnitId('interstitial');
    // 모듈이 없거나 프로덕션 전면 광고 단위가 아직 없으면 광고 없이 바로 닫는다
    if (!googleMobileAds || !unitId) {
      handleDone();
      return;
    }
    const { InterstitialAd, AdEventType } = googleMobileAds;
    const ad = InterstitialAd.createForAdRequest(unitId, AD_REQUEST_OPTIONS);
    let finished = false;
    let shown = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      handleDone();
    };
    const unsubscribers = [
      ad.addAdEventListener(AdEventType.LOADED, () => {
        if (finished) return;
        shown = true;
        ad.show().catch(finish);
      }),
      ad.addAdEventListener(AdEventType.CLOSED, finish),
      ad.addAdEventListener(AdEventType.ERROR, finish),
    ];
    const timeout = setTimeout(() => {
      if (!shown) finish();
    }, ADMOB_CONFIG.interstitialLoadTimeoutMs);
    ad.load();
    return () => {
      clearTimeout(timeout);
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  return null;
}

/** Expo Go용 Liquid Glass Mock 전면 광고 */
function MockInterstitialModal({ visible, onClose }: InterstitialAdModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      supportedOrientations={MODAL_ORIENTATIONS}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => undefined}>
      {visible ? <InterstitialContent onClose={onClose} /> : null}
    </Modal>
  );
}

function InterstitialContent({ onClose }: { onClose: () => void }) {
  const { colors } = useAppTheme();
  const [remaining, setRemaining] = useState(CLOSE_DELAY_SECONDS);

  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          clearInterval(timer);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const canClose = remaining === 0;
  // 폴더블 Expanded에서는 힌지를 피해 한쪽 절반에, 그 외에는 가운데에 배치
  const { dialog } = useResponsiveLayout();
  const cardWidth = Math.min(dialog.width, AD_CARD_MAX_WIDTH);
  const left = dialog.left + (dialog.width - cardWidth) / 2;
  const bodyHeight = Math.min((cardWidth * 4) / 3, dialog.maxHeight - AD_HEADER_ALLOWANCE);

  return (
    <View style={[styles.overlay, { backgroundColor: colors.overlay, paddingLeft: left }]}>
      <GlassSurface
        variant="thick"
        intensity={glass.modal}
        radius={radius.xxl}
        style={[styles.adCard, { width: cardWidth }]}>
        <View style={styles.adHeader}>
          <Text style={[styles.bannerBadge, { color: colors.adText, borderColor: colors.adText }]}>
            AD
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="광고 닫기"
            disabled={!canClose}
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              { backgroundColor: colors.input, opacity: pressed ? 0.6 : 1 },
            ]}>
            <Text style={[styles.closeText, { color: colors.textSecondary }]}>
              {canClose ? '닫기 ✕' : `${remaining}초 후 닫기`}
            </Text>
          </Pressable>
        </View>
        <View style={[styles.adBody, { height: bodyHeight, backgroundColor: colors.adBackground }]}>
          <Text style={[styles.adTitle, { color: colors.adText }]}>전면 광고 영역</Text>
          <Text style={[styles.adDesc, { color: colors.adText }]}>
            EAS Build에서는 AdMob 전면 광고로 자동 전환됩니다.
          </Text>
        </View>
      </GlassSurface>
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
  overlay: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  adCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  adHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    minHeight: layout.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  closeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  adBody: {
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
  },
  adTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  adDesc: {
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
});
