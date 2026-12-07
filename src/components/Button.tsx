import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, touch, type, useAppTheme } from '@/constants/theme';

export type ButtonTone = 'primary' | 'soft' | 'ghost' | 'danger' | 'neutral';

interface ButtonProps {
  label: string;
  onPress: () => void;
  tone?: ButtonTone;
  /** 글자 앞 아이콘. 색은 `iconColor` 콜백 인자로 받은 값을 쓴다 */
  icon?: (color: string) => ReactNode;
  disabled?: boolean;
  loading?: boolean;
  /** 작은 버튼(카드 안 보조 액션): 높이 44. 기본은 48 */
  compact?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link';
  accessibilityHint?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/** 공통 버튼. 눌림·비활성은 opacity로 표현한다. 최소 높이 44/48. */
export function Button({
  label,
  onPress,
  tone = 'primary',
  icon,
  disabled = false,
  loading = false,
  compact = false,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityHint,
  testID,
  style,
}: ButtonProps) {
  const { colors } = useAppTheme();
  const palette = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: 'transparent' },
    soft: { bg: colors.primarySoft, fg: colors.primaryStrong, border: 'transparent' },
    ghost: { bg: 'transparent', fg: colors.primaryStrong, border: colors.border },
    danger: { bg: colors.dangerSoft, fg: colors.dangerStrong, border: 'transparent' },
    neutral: { bg: colors.input, fg: colors.textSecondary, border: 'transparent' },
  }[tone];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: compact ? touch.min : touch.comfy,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: inactive ? 0.55 : pressed ? 0.7 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : (
        icon?.(palette.fg)
      )}
      <Text
        numberOfLines={1}
        style={[compact ? type.buttonSmall : type.button, { color: palette.fg }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
});
