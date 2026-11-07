import { useId } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useAppTheme } from '@/constants/theme';

/**
 * 앱 배경 — Apple 순정 앱처럼 깨끗하고 차분한 화이트-실버(다크: 거의 검정).
 * 위(#FAFAFC)에서 아래(#F4F5F7)로 아주 미세하게만 변하는 세로 그라데이션.
 * 화려한 컬러 대신, 떠 있는 유리 컨트롤 뒤로 지나가는 콘텐츠가 유리 질감을 만든다.
 */
export function AmbientBackground() {
  const { colors } = useAppTheme();
  const { width, height } = useWindowDimensions();
  const gradientId = `bg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    // 순수 장식 레이어: 터치를 절대 가로채지 않고 위의 버튼으로 100% 통과시킨다
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.noTouch, { backgroundColor: colors.background }]}>
      <Svg width={width} height={height} pointerEvents="none">
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.backgroundTop} />
            <Stop offset="1" stopColor={colors.background} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill={`url(#${gradientId})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  noTouch: {
    pointerEvents: 'none',
  },
});
