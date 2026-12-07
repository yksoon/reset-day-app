import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { touch, useAppTheme } from '@/constants/theme';

interface IconButtonProps {
  /** 필수: 아이콘만 있는 버튼은 스크린리더용 라벨이 반드시 있어야 한다 */
  label: string;
  onPress: () => void;
  children: ReactNode;
  disabled?: boolean;
  testID?: string;
}

/** 44x44 원형 아이콘 버튼 (옅은 필 배경) */
export function IconButton({ label, onPress, children, disabled = false, testID }: IconButtonProps) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: colors.input, opacity: disabled ? 0.45 : pressed ? 0.6 : 1 },
      ]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
