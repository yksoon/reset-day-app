import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { fontSize, fontWeight, glass, radius, spacing, useAppTheme } from '@/constants/theme';

import { GlassSurface } from './GlassSurface';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: ReactNode;
  disabled?: boolean;
}

/** 선택형 칩. 리퀴드 글래스 알약 — 선택 시 브랜드 컬러 유리 */
export function Chip({ label, selected = false, onPress, icon, disabled = false }: ChipProps) {
  const { colors } = useAppTheme();

  const content = (
    <>
      {icon}
      <Text
        style={[
          styles.label,
          { color: selected ? colors.onPrimary : colors.textSecondary },
          selected && styles.labelSelected,
        ]}>
        {label}
      </Text>
    </>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: disabled ? 0.45 : pressed ? 0.7 : 1 })}>
      {({ pressed }) => (
        // 선택 여부와 무관하게 같은 유리 표면 — 선택 시 브랜드 컬러 유리로 물든다
        <GlassSurface
          intensity={glass.chip}
          radius={radius.pill}
          pressed={pressed}
          tintColor={selected ? colors.glassTint : undefined}
          shadow={false}
          style={styles.chip}>
          {content}
        </GlassSurface>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 1,
    borderRadius: radius.pill,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  labelSelected: {
    fontWeight: fontWeight.bold,
  },
});
