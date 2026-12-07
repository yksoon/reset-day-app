import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, type, useAppTheme } from '@/constants/theme';

export type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'solid';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  /** 색만으로 구분하지 않도록 아이콘을 함께 둘 수 있다 */
  icon?: (color: string) => ReactNode;
  /** D-Day처럼 큰 숫자 배지 */
  large?: boolean;
}

/** 상태·메타 알약. Soft 배경 + Strong 글자(대비 AA), solid만 주색 배경 + 흰 글자 */
export function Badge({ label, tone = 'neutral', icon, large = false }: BadgeProps) {
  const { colors } = useAppTheme();
  const palette = {
    primary: { bg: colors.primarySoft, fg: colors.primaryStrong },
    success: { bg: colors.successSoft, fg: colors.successStrong },
    warning: { bg: colors.warningSoft, fg: colors.warningStrong },
    danger: { bg: colors.dangerSoft, fg: colors.dangerStrong },
    neutral: { bg: colors.input, fg: colors.textSecondary },
    solid: { bg: colors.primary, fg: colors.onPrimary },
  }[tone];

  return (
    <View style={[styles.base, { backgroundColor: palette.bg }]}>
      {icon?.(palette.fg)}
      <Text style={[large ? styles.large : type.badge, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xxs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  large: {
    ...type.number,
    fontSize: 20,
  },
});
