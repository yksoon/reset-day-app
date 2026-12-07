import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

import { motion } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

interface FadeInProps {
  children: ReactNode;
  /** 순서대로 등장시킬 때의 지연(ms) */
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

/** 240ms 페이드 + 8pt 상승. '동작 줄이기'가 켜져 있으면 즉시 표시한다. */
export function FadeIn({ children, delay = 0, style }: FadeInProps) {
  const reduce = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduce) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.fadeInMs,
      delay,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [reduce, delay, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
        },
      ]}>
      {children}
    </Animated.View>
  );
}
