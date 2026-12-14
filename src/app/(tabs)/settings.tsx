import { ScrollView, StyleSheet, View } from 'react-native';

import { AmbientBackground } from '@/components/AmbientBackground';
import { SettingsContent } from '@/components/SettingsContent';
import { H1 } from '@/components/Typography';
import { spacing } from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import { useResponsiveLayout } from '@/utils/useResponsiveLayout';

/** 상태바·다이나믹 아일랜드와 겹치지 않도록 확보할 최소 상단 여백 */
const MIN_TOP_INSET = 20;

/** 설정 탭: 큰 제목 + 설정 본문 (온보딩·약관·가이드는 이 화면 위의 단일 시트로 연다) */
export default function SettingsTab() {
  const { t } = useI18n();
  const { insets, paddingLeft, paddingRight } = useResponsiveLayout();

  return (
    <View style={styles.root}>
      <AmbientBackground />
      <ScrollView
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{
          paddingTop: Math.max(insets.top, MIN_TOP_INSET) + spacing.lg,
          paddingLeft,
          paddingRight,
          paddingBottom: insets.bottom + spacing.xxl,
          gap: spacing.xl,
        }}
        showsVerticalScrollIndicator={false}>
        <H1>{t.settings.title}</H1>
        <SettingsContent />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
