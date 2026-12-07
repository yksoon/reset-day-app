import { Text, type TextProps } from 'react-native';

import { type, useAppTheme } from '@/constants/theme';

/** 화면 안 H1 제목 (네이티브 헤더 대신 화면이 직접 그린다) */
export function H1({ style, ...rest }: TextProps) {
  const { colors } = useAppTheme();
  return <Text accessibilityRole="header" {...rest} style={[type.h1, { color: colors.text }, style]} />;
}

/** 섹션 제목 */
export function H2({ style, ...rest }: TextProps) {
  const { colors } = useAppTheme();
  return <Text accessibilityRole="header" {...rest} style={[type.h2, { color: colors.text }, style]} />;
}

/** 본문 */
export function Body({ style, ...rest }: TextProps) {
  const { colors } = useAppTheme();
  return <Text {...rest} style={[type.body, { color: colors.text }, style]} />;
}

/** 보조 설명 */
export function Soft({ style, ...rest }: TextProps) {
  const { colors } = useAppTheme();
  return <Text {...rest} style={[type.soft, { color: colors.textSecondary }, style]} />;
}

/** 아주 작은 보조 라벨 */
export function Caption({ style, ...rest }: TextProps) {
  const { colors } = useAppTheme();
  return <Text {...rest} style={[type.caption, { color: colors.textTertiary }, style]} />;
}
