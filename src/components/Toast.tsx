import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text } from 'react-native';

import { motion, radius, spacing, type, useAppTheme } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

interface ToastProps {
  /** null이면 숨김. 같은 문구를 다시 보여주려면 `id`를 바꾼다 */
  message: string | null;
  id: number;
  onHide: () => void;
  /** 절대 위치: 호출 쪽이 안전 영역(insets)을 반영해 넘긴다 */
  bottom: number;
  left: number;
  right: number;
}

/** 짧은 확인 토스트(3.2초). 스크린리더에는 polite live region으로 읽힌다. */
export function Toast({ message, id, onHide, bottom, left, right }: ToastProps) {
  const { colors } = useAppTheme();
  const reduce = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!message) return;
    opacity.setValue(reduce ? 1 : 0);
    const fadeIn = reduce
      ? null
      : Animated.timing(opacity, {
          toValue: 1,
          duration: motion.sheetMs,
          easing: Easing.out(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        });
    fadeIn?.start();
    const timer = setTimeout(onHide, motion.toastMs);
    return () => {
      fadeIn?.stop();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, message, reduce]);

  if (!message) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.box,
        { bottom, left, right, opacity, backgroundColor: colors.card, borderColor: colors.successStrong },
      ]}>
      <Check size={16} color={colors.successStrong} strokeWidth={2.8} />
      <Text style={[type.buttonSmall, styles.text, { color: colors.successStrong }]} numberOfLines={2}>
        {message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: {
    flex: 1,
  },
});
