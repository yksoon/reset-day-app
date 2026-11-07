import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { fontSize, fontWeight, layout, radius, spacing, useAppTheme } from '@/constants/theme';

/**
 * 광고 컴포넌트 (Mock).
 * Expo Go 네이티브 모듈 에러를 피하기 위해 현재는 UI 자리표시자만 렌더링한다.
 * 스토어 빌드 직전, 아래 Props 인터페이스는 그대로 두고 **이 파일 내부 구현만**
 * `react-native-google-mobile-ads`(BannerAd / InterstitialAd)로 교체한다.
 */

export interface AdBannerPlaceholderProps {
  style?: StyleProp<ViewStyle>;
}

/** 하단 고정 배너 (실제 배너와 동일한 50pt 높이 점유) */
export function AdBannerPlaceholder({ style }: AdBannerPlaceholderProps) {
  const { colors } = useAppTheme();
  return (
    <View
      accessibilityLabel="광고 영역"
      style={[styles.banner, { backgroundColor: colors.adBackground }, style]}>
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

/** '오늘 교체 완료' 누적 횟수 도달 시 노출되는 전면 광고 */
export function InterstitialAdModal({ visible, onClose }: InterstitialAdModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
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

  return (
    <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
      <View style={[styles.adCard, { backgroundColor: colors.card }]}>
        <View style={styles.adHeader}>
          <Text style={[styles.bannerBadge, { color: colors.adText, borderColor: colors.adText }]}>
            AD
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="광고 닫기"
            disabled={!canClose}
            onPress={onClose}
            hitSlop={layout.hitSlop}
            style={({ pressed }) => [
              styles.closeButton,
              { backgroundColor: colors.input, opacity: pressed ? 0.6 : 1 },
            ]}>
            <Text style={[styles.closeText, { color: colors.textSecondary }]}>
              {canClose ? '닫기 ✕' : `${remaining}초 후 닫기`}
            </Text>
          </Pressable>
        </View>
        <View style={[styles.adBody, { backgroundColor: colors.adBackground }]}>
          <Text style={[styles.adTitle, { color: colors.adText }]}>전면 광고 영역</Text>
          <Text style={[styles.adDesc, { color: colors.adText }]}>
            스토어 빌드 시 AdMob 전면 광고로 교체됩니다.
          </Text>
        </View>
      </View>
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  adCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  adHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  closeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  adBody: {
    aspectRatio: 3 / 4,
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
