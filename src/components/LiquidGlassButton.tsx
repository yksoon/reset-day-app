import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { GlassSurface } from './GlassSurface';

/**
 * 원형 리퀴드 글래스 버튼 (FAB 등).
 *
 * - iOS 26+: `expo-glass-effect`의 네이티브 GlassView(UIGlassEffect) — 뒤 콘텐츠의 렌즈 굴절,
 *   가장자리 빛 반사, 터치 시 빛이 번지며 반응하는 interactive 효과까지 OS가 직접 렌더링한다.
 * - 그 외(iOS 25 이하·Android·웹) 또는 '투명도 줄이기' 접근성 설정 시: GlassSurface clear 폴백.
 */

/** 일부 iOS 26 베타는 API가 없어 크래시할 수 있어 런타임 확인을 함께 한다 (expo/expo#40911) */
const NATIVE_GLASS_SUPPORTED = (() => {
  if (Platform.OS !== 'ios') return false;
  try {
    return isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
})();

/** 사용자가 '투명도 줄이기'를 켰으면 네이티브 유리 대신 폴백을 쓴다 */
function useReduceTransparency(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (mounted) setEnabled(value);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setEnabled);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return enabled;
}

interface LiquidGlassButtonProps {
  size: number;
  onPress: () => void;
  accessibilityLabel: string;
  children: ReactNode;
  /** 위치 지정 등 바깥 스타일 */
  style?: StyleProp<ViewStyle>;
}

export function LiquidGlassButton({
  size,
  onPress,
  accessibilityLabel,
  children,
  style,
}: LiquidGlassButtonProps) {
  const reduceTransparency = useReduceTransparency();
  const shape = { width: size, height: size, borderRadius: size / 2 };

  if (NATIVE_GLASS_SUPPORTED && !reduceTransparency) {
    return (
      <GlassView glassEffectStyle="regular" isInteractive style={[shape, style]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          onPress={onPress}
          style={[styles.fill, { borderRadius: size / 2 }]}>
          {children}
        </Pressable>
      </GlassView>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [shape, style, { transform: [{ scale: pressed ? 0.94 : 1 }] }]}>
      {({ pressed }) => (
        <GlassSurface variant="clear" radius={size / 2} pressed={pressed} style={styles.fill}>
          {children}
        </GlassSurface>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
