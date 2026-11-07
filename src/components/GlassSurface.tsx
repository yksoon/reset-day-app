import { BlurView } from 'expo-blur';
import { useId } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { glass, glassShadow, radius as radiusTokens, useAppTheme } from '@/constants/theme';

/**
 * Liquid Glass 공통 표면.
 *  ① BlurView (systemUltraThinMaterial, intensity 55~75) — 뒤 배경을 뽀얗게 굴절
 *  ② 낮은 알파의 반투명 막 (라이트 0.30) — 투명함 유지
 *  ③ 안쪽 상단 Specular 하이라이트 그라데이션 — 유리 두께감
 *  ④ 1px 빛 반사 테두리 rgba(255,255,255,0.65)
 *  ⑤ 부드러운 그림자 (iOS)
 *
 * Android: expo-blur는 별도 BlurTargetView가 필요하고 리스트에서 비용이 커서,
 * 블러 없이 불투명도를 높인 반투명 폴백으로 렌더링한다.
 */

const SUPPORTS_BLUR = Platform.OS === 'ios';

export interface GlassSurfaceProps extends ViewProps {
  /** BlurView intensity (iOS) */
  intensity?: number;
  radius?: number;
  /** 'thick': 모달·다이얼로그처럼 가독성이 중요한 곳 */
  variant?: 'regular' | 'thick';
  /** 눌림 상태 (막을 조금 더 밝게) */
  pressed?: boolean;
  shadow?: boolean;
  /** 빛 반사 테두리 표시 (상태바 블러처럼 경계선이 없어야 하는 곳은 false) */
  bordered?: boolean;
  /** 상단 Specular 하이라이트 표시 */
  specular?: boolean;
  /** 막 색상 직접 지정 (브랜드 컬러 유리: FAB 등) */
  tintColor?: string;
}

export function GlassSurface({
  intensity = glass.card,
  radius = radiusTokens.xl,
  variant = 'regular',
  pressed = false,
  shadow = true,
  bordered = true,
  specular = true,
  tintColor,
  style,
  children,
  ...rest
}: GlassSurfaceProps) {
  const { colors, isDark } = useAppTheme();
  const gradientId = `spec${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  let fill: string;
  if (tintColor) fill = tintColor;
  else if (pressed) fill = colors.glassFillPressed;
  else if (SUPPORTS_BLUR) fill = variant === 'thick' ? colors.glassFillThick : colors.glassFill;
  else fill = variant === 'thick' ? colors.glassFillFallbackThick : colors.glassFillFallback;

  return (
    <View
      style={[{ borderRadius: radius }, shadow && SUPPORTS_BLUR && glassShadow(colors, isDark), style]}
      {...rest}>
      <View style={[StyleSheet.absoluteFill, styles.noTouch, { borderRadius: radius, overflow: 'hidden' }]}>
        {SUPPORTS_BLUR ? (
          <BlurView
            intensity={intensity}
            tint={isDark ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
        {specular ? (
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={colors.glassSpecular} />
                <Stop offset="0.42" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        ) : null}
      </View>
      {bordered ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.noTouch,
            styles.highlight,
            { borderRadius: radius, borderColor: colors.glassBorder },
          ]}
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  noTouch: {
    pointerEvents: 'none',
  },
  highlight: {
    borderWidth: 1,
  },
});
