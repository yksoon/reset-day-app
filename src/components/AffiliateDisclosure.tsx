import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { fontSize, spacing, useAppTheme } from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import { AFFILIATE_DISCLOSURE } from '@/utils/affiliate';

/**
 * 공정위 대가성 문구 (11px 회색). 한국어(쿠팡 파트너스 연결)에서는 삭제·숨김 금지.
 * 다른 언어는 구매 버튼이 구글 쇼핑(제휴 없음)으로 가므로 렌더링하지 않는다.
 */
export function AffiliateDisclosure({ style }: { style?: StyleProp<TextStyle> }) {
  const { colors } = useAppTheme();
  const { lang } = useI18n();
  if (lang !== 'ko') return null;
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
