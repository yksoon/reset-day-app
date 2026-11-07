import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSize, fontWeight, glass, radius, spacing, useAppTheme } from '@/constants/theme';

import { GlassSurface } from './GlassSurface';

const BADGE_SIZE = 20;

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  /** 개수 뱃지 (예: 카테고리별 품목 수). 없으면 표시하지 않는다 */
  count?: number;
}

/** 선택형 칩. 비선택은 투명 유리 캡슐, 선택은 차콜 캡슐 + 흰 글씨 (다크 모드는 반전) */
export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  disabled = false,
  count,
}: ChipProps) {
  const { colors } = useAppTheme();
  const textColor = selected ? colors.onChipSelected : colors.onGlass;
  const hasCount = typeof count === 'number';

  const content = (
    <>
      {icon}
      <Text style={[styles.label, { color: textColor }, selected && styles.labelSelected]}>
        {label}
      </Text>
      {hasCount ? (
        // 미니 캡슐 뱃지: 비선택은 옅은 회색 필, 선택은 차콜 위 반투명 화이트. 0개는 더 흐리게
        <View
          style={[
            styles.badge,
            { backgroundColor: selected ? colors.chipBadgeSelected : colors.chipBadge },
          ]}>
          <Text
            style={[
              styles.badgeText,
              { color: textColor, opacity: count === 0 ? 0.45 : selected ? 0.95 : 0.7 },
            ]}>
            {count}
          </Text>
        </View>
      ) : null}
    </>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hasCount ? `${label} ${count}개` : undefined}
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
  badge: {
    minWidth: BADGE_SIZE,
    height: BADGE_SIZE,
    paddingHorizontal: spacing.xs + 1,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    // 캡슐 안의 캡슐: 오른쪽 여백을 살짝 줄여 바깥 칩 곡률과 균형을 맞춘다
    marginRight: -spacing.xs,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
});
