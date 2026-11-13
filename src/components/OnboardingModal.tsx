import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSize, fontWeight, radius, spacing, useAppTheme } from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';

import { GlassSurface } from './GlassSurface';
import { AddPreview, BackupPreview, BuyPreview, RemindPreview } from './OnboardingPreviews';
import { SheetModal } from './SheetModal';

interface OnboardingModalProps {
  visible: boolean;
  /** 닫기(X·스와이프)와 '시작하기' 모두 이 콜백 — 부모가 hasSeenOnboarding을 저장한다 */
  onClose: () => void;
}

const STEPS = [
  { key: 'add', Preview: AddPreview },
  { key: 'remind', Preview: RemindPreview },
  { key: 'buy', Preview: BuyPreview },
  { key: 'backup', Preview: BackupPreview },
] as const;

/**
 * 최초 실행 가이드 (설정 > 앱 정보 > '앱 사용 가이드 보기'로 다시 열 수 있다).
 * 단일 화면 원칙을 지켜 라우트가 아니라 SheetModal로 띄운다.
 * 4개 스텝 카드를 한 스크롤에 보여주고(페이지 넘김 없음), 각 카드 위에 실제 화면을 축소한 미니 프리뷰를 둔다.
 */
export function OnboardingModal({ visible, onClose }: OnboardingModalProps) {
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const footer = (
    <Pressable
      accessibilityRole="button"
      onPress={onClose}
      style={({ pressed }) => [
        styles.startButton,
        { backgroundColor: colors.primary, opacity: pressed ? 0.75 : 1 },
      ]}>
      <Text style={[styles.startText, { color: colors.onPrimary }]}>{t.onboarding.start}</Text>
    </Pressable>
  );

  return (
    <SheetModal
      visible={visible}
      eyebrow={t.onboarding.eyebrow}
      title={t.onboarding.title}
      onClose={onClose}
      footer={footer}>
      <Text style={[styles.intro, { color: colors.textSecondary }]}>{t.onboarding.intro}</Text>
      {STEPS.map(({ key, Preview }, index) => {
        const step = t.onboarding.steps[key];
        return (
          <GlassSurface key={key} style={styles.card}>
            <Preview />
            <View style={styles.titleRow}>
              <View style={[styles.stepBadge, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.stepBadgeText, { color: colors.primary }]}>
                  {t.onboarding.stepLabel(index + 1, STEPS.length)}
                </Text>
              </View>
              <Text accessibilityRole="header" style={[styles.stepTitle, { color: colors.text }]}>
                {step.title}
              </Text>
            </View>
            <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>{step.desc}</Text>
          </GlassSurface>
        );
      })}
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontSize: fontSize.md,
    lineHeight: 22,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
  },
  stepBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  stepTitle: {
    flex: 1,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  stepDesc: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  startButton: {
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  startText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
});
