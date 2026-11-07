import { useId } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useAppTheme } from '@/constants/theme';

/**
 * Ambient Background — 화면 상·하단의 은은한 컬러 오브(Glow).
 * 방사형 그라데이션으로 가장자리를 투명하게 풀어, 블러 없이도 빛처럼 번지게 표현한다.
 * 유리 표면(GlassSurface)이 이 색감을 투과·블러해 깊이감을 만든다.
 */

interface Orb {
  /** 화면 폭/높이 대비 중심 위치 (0~1) */
  cx: number;
  cy: number;
  /** 화면의 긴 변 대비 반지름 */
  r: number;
  colorIndex: number;
}

/**
 * 화면 위→아래로 색이 바뀌도록 지그재그 배치.
 * 카드를 스크롤하면 유리 뒤로 블루 → 바이올렛 → 시안 → 코랄 → 스카이 → 민트가 차례로 비친다.
 */
const ORBS: Orb[] = [
  { cx: 0.0, cy: 0.02, r: 0.55, colorIndex: 0 }, // 블루 (좌상단)
  { cx: 1.0, cy: 0.2, r: 0.5, colorIndex: 1 }, // 바이올렛 (우상단)
  { cx: 0.05, cy: 0.46, r: 0.45, colorIndex: 2 }, // 시안 (좌중단)
  { cx: 0.98, cy: 0.62, r: 0.46, colorIndex: 3 }, // 코랄 (우중단)
  { cx: 0.2, cy: 0.88, r: 0.5, colorIndex: 4 }, // 스카이 (좌하단)
  { cx: 0.92, cy: 1.02, r: 0.45, colorIndex: 5 }, // 민트 (우하단)
];

export function AmbientBackground() {
  const { colors } = useAppTheme();
  const { width, height } = useWindowDimensions();
  // url(#id)에 쓸 수 있도록 영숫자만 남긴다
  const idPrefix = `orb${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const longSide = Math.max(width, height);

  return (
    <View style={[StyleSheet.absoluteFill, styles.noTouch, { backgroundColor: colors.background }]}>
      <Svg width={width} height={height}>
        <Defs>
          {ORBS.map((orb, index) => (
            <RadialGradient key={index} id={`${idPrefix}${index}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colors.orbs[orb.colorIndex]} stopOpacity={colors.orbOpacity} />
              <Stop
                offset="0.5"
                stopColor={colors.orbs[orb.colorIndex]}
                stopOpacity={colors.orbOpacity * 0.55}
              />
              <Stop offset="1" stopColor={colors.orbs[orb.colorIndex]} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {ORBS.map((orb, index) => (
          <Circle
            key={index}
            cx={orb.cx * width}
            cy={orb.cy * height}
            r={orb.r * longSide}
            fill={`url(#${idPrefix}${index})`}
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  noTouch: {
    pointerEvents: 'none',
  },
});
