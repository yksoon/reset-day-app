import { Pressable, StyleSheet, Text } from 'react-native';

import { fontSize, fontWeight, glass, radius, spacing, useAppTheme } from '@/constants/theme';

import { GlassSurface } from './GlassSurface';

export interface GlassToggleOption<T extends string> {
  value: T;
  label: string;
}

interface GlassToggleProps<T extends string> {
  options: readonly GlassToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
}

const SEGMENT_HEIGHT = 32;
/** 세그먼트 높이(32)에 위아래 6씩 더해 최소 터치 영역 44pt 확보 */
const SEGMENT_HIT_SLOP = { top: 6, bottom: 6, left: 2, right: 2 };

/**
 * 섹션 헤더용 컴팩트 Liquid Glass 토글 (예: [임박순 | 카테고리별]).
 * 트랙은 투명 유리 캡슐, 선택된 칸은 선택 칩과 같은 차콜 캡슐 (다크 모드는 반전).
 */
export function GlassToggle<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: GlassToggleProps<T>) {
  const { colors } = useAppTheme();

  return (
    <GlassSurface
      variant="clear"
      intensity={glass.chip}
      radius={radius.pill}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={styles.track}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            hitSlop={SEGMENT_HIT_SLOP}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              selected && { backgroundColor: colors.chipSelected },
              { opacity: pressed && !selected ? 0.6 : 1 },
            ]}>
            <Text
              style={[
                styles.label,
                { color: selected ? colors.onChipSelected : colors.onGlass },
                selected && styles.labelSelected,
              ]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: spacing.xxs + 1,
    gap: spacing.xxs,
  },
  segment: {
    height: SEGMENT_HEIGHT,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  labelSelected: {
    fontWeight: fontWeight.bold,
  },
});
