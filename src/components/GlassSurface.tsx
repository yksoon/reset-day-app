import { BlurView } from 'expo-blur';
import { useId } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { glass, glassShadow, radius as radiusTokens, useAppTheme } from '@/constants/theme';

/**
 * Apple 순정 앱 스타일 Liquid Glass 표면.
 *
 * - `card`  : 콘텐츠 카드. 반투명 화이트(0.72) + 헤어라인 보더 + 미세한 그림자 → 가독성 최우선
 * - `clear` : 떠 있는 컨트롤(FAB·캡슐 버튼·칩·광고 필). BlurView(65, light) + 맑은 화이트(0.45)
 *             + 쨍한 화이트 테두리(0.85) + 상단 하이라이트 + 부드러운 드롭 섀도우
 *             → 스크롤되는 카드·글씨가 뒤로 지나가며 은은하게 비치고 블러된다
 * - `thick` : 모달·다이얼로그
 *
 * Android: expo-blur는 별도 BlurTargetView가 필요하고 리스트에서 비용이 커서,
 * 블러 없이 불투명도를 높인 폴백으로 렌더링한다.
 */

const SUPPORTS_BLUR = Platform.OS === 'ios';

export type GlassVariant = 'card' | 'clear' | 'thick';

export interface GlassSurfaceProps extends ViewProps {
  variant?: GlassVariant;
  /** BlurView intensity (iOS). 기본값은 variant별 토큰 */
  intensity?: number;
  radius?: number;
  /** 눌림 상태 (막을 조금 더 밝게) */
  pressed?: boolean;
  shadow?: boolean;
  /** 막 색상 직접 지정 (선택된 칩 등 불투명 캡슐) */
  fillColor?: string;
}

export function GlassSurface({
  variant = 'card',
  intensity,
  radius = radiusTokens.xl,
  pressed = false,
  shadow = true,
  fillColor,
  style,
  children,
  ...rest
}: GlassSurfaceProps) {
  const { colors } = useAppTheme();
  const gradientId = `spec${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  let fill: string;
  let border: string;
  let borderWidth: number;
  let blurIntensity: number;
  if (variant === 'clear') {
    fill = pressed ? colors.clearFillPressed : SUPPORTS_BLUR ? colors.clearFill : colors.clearFillFallback;
    border = colors.clearBorder;
    borderWidth = 1;
    blurIntensity = intensity ?? glass.clear;
  } else if (variant === 'thick') {
    fill = SUPPORTS_BLUR ? colors.thickFill : colors.thickFillFallback;
    border = colors.cardBorder;
    borderWidth = StyleSheet.hairlineWidth;
    blurIntensity = intensity ?? glass.modal;
  } else {
    fill = pressed ? colors.cardFillPressed : SUPPORTS_BLUR ? colors.cardFill : colors.cardFillFallback;
    border = colors.cardBorder;
    borderWidth = StyleSheet.hairlineWidth;
    blurIntensity = intensity ?? glass.card;
  }
  if (fillColor) fill = fillColor;

  const showSpecular = variant === 'clear' && !fillColor;

  return (
    <View
      style={[
        { borderRadius: radius },
        shadow && SUPPORTS_BLUR && glassShadow(colors, variant === 'clear' ? 'clear' : 'card'),
        style,
      ]}
      {...rest}>
      {/* 장식 레이어(블러·막·하이라이트·테두리)는 모두 터치를 통과시킨다 → children만 터치를 받는다 */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.noTouch, { borderRadius: radius, overflow: 'hidden' }]}>
        {SUPPORTS_BLUR && !fillColor ? (
          <BlurView
            pointerEvents="none"
            intensity={blurIntensity}
            tint={colors.blurTint}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
        {showSpecular ? (
          <Svg
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
            width="100%"
            height="100%">
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={colors.clearSpecular} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        ) : null}
      </View>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.noTouch,
          { borderRadius: radius, borderColor: fillColor ? 'transparent' : border, borderWidth },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  noTouch: {
    pointerEvents: 'none',
  },
});
