import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSize, fontWeight, layout, radius, spacing, useAppTheme } from '@/constants/theme';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: (color: string) => ReactNode;
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
}

/**
 * iOS UISegmentedControl 스타일 세그먼트 스위치.
 * 트랙은 옅은 시스템 필(colors.input), 선택된 칸은 떠 있는 흰(다크: 회색) 썸.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  const { colors } = useAppTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: colors.input }]}>
      {options.map((option) => {
        const selected = option.value === value;
        const tint = selected ? colors.text : colors.textSecondary;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              selected && [
                styles.thumb,
                { backgroundColor: colors.segmentThumb, shadowColor: colors.glassShadow },
              ],
              { opacity: pressed && !selected ? 0.6 : 1 },
            ]}>
            {option.icon?.(tint)}
            <Text
              style={[styles.label, { color: tint }, selected && styles.labelSelected]}
              numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: spacing.xxs,
    borderRadius: radius.md,
    gap: spacing.xxs,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: layout.touchTarget - spacing.xs,
    borderRadius: radius.md - spacing.xxs,
  },
  thumb: Platform.select({
    ios: {
      shadowOpacity: 0.12,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
    },
    default: {
      elevation: 1,
    },
  }),
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  labelSelected: {
    fontWeight: fontWeight.semibold,
  },
});
