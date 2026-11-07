import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { fontSize, spacing, useAppTheme } from '@/constants/theme';
import { AFFILIATE_DISCLOSURE } from '@/utils/affiliate';

/** 공정위 대가성 문구 (11px 회색, 삭제·숨김 금지) */
export function AffiliateDisclosure({ style }: { style?: StyleProp<TextStyle> }) {
  const { colors } = useAppTheme();
  return (
    <Text style={[styles.text, { color: colors.disclosure }, style]}>{AFFILIATE_DISCLOSURE}</Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: fontSize.caption,
    lineHeight: 16,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
});
