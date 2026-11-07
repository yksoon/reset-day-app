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

/** 선택형 칩. 비선택은 투명 유리 캡슐, 선택은 차콜 캡슐 + 흰 글씨 (다크 모드는 반전) */
export function Chip({ label, selected = false, onPress, icon, disabled = false }: ChipProps) {
  const { colors } = useAppTheme();

  const content = (
    <>
      {icon}
      <Text
        style={[
          styles.label,
          { color: selected ? colors.onChipSelected : colors.onGlass },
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
        // 비선택: 투명 유리 캡슐 / 선택: 메일 앱 '모든 메일' 칩처럼 차분한 차콜 캡슐
        // (같은 GlassSurface를 유지하고 막 색만 바꿔 선택 전환 시 다시 마운트하지 않는다)
        <GlassSurface
          variant="clear"
          intensity={glass.chip}
          radius={radius.pill}
          pressed={pressed}
          fillColor={selected ? colors.chipSelected : undefined}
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
