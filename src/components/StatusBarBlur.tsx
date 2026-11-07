import { BlurView } from 'expo-blur';
import { useId } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { glass, useAppTheme } from '@/constants/theme';

/** 블러 아래로 이어지는 페이드 길이 — 블러가 끝나는 선을 부드럽게 녹인다 */
const FADE_EXTENSION = 28;

/**
 * 상태바 뒤 소프트 블러 오버레이 (경계선 없음).
 * 스크롤 콘텐츠가 화면 맨 위까지 깔리고, 상태바 영역에서는 유리 너머로 흐려지며 넘어간다.
 * - iOS: 테두리 없는 BlurView + 배경색 → 투명 그라데이션으로 블러 끝단을 페이드
 * - Android: 블러 없이 그라데이션 페이드만
 * 세로 레일 모드(top=0)에서는 렌더링하지 않는다.
 */
export function StatusBarBlur({ height }: { height: number }) {
  const { colors, isDark } = useAppTheme();
  const gradientId = `sb${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (height <= 0) return null;

  const total = height + FADE_EXTENSION;
  return (
    <View style={[styles.container, { height: total }]}>
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={glass.statusBar}
          tint={isDark ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
          style={[styles.blur, { height }]}
        />
      ) : null}
      <Svg style={StyleSheet.absoluteFill} width="100%" height={total}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={0.55} />
            <Stop offset={String(height / total)} stopColor={colors.background} stopOpacity={0.3} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={total} fill={`url(#${gradientId})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    pointerEvents: 'none',
  },
  blur: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
