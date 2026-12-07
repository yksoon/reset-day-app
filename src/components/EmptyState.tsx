import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, type, useAppTheme } from '@/constants/theme';

import { GlassSurface } from './GlassSurface';
import { Body, Soft } from './Typography';

interface EmptyStateProps {
  emoji: string;
  title: string;
  description?: string;
  /** 다음 행동을 이끄는 버튼 등 */
  action?: ReactNode;
}

/** 빈 상태: 이모지 + 한 줄 격려 + 설명 (+ 행동). 죄책감 없는 어조로 쓴다. */
export function EmptyState({ emoji, title, description, action }: EmptyStateProps) {
  const { colors } = useAppTheme();
  return (
    <GlassSurface style={styles.box}>
      <View accessible accessibilityLabel={description ? `${title}. ${description}` : title} style={styles.text}>
        <Text style={styles.emoji} importantForAccessibility="no" accessibilityElementsHidden>
          {emoji}
        </Text>
        <Body style={[type.title, styles.center, { color: colors.text }]}>{title}</Body>
        {description ? <Soft style={styles.center}>{description}</Soft> : null}
      </View>
      {action}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    paddingVertical: spacing.huge,
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  text: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  emoji: {
    fontSize: 40,
  },
  center: {
    textAlign: 'center',
  },
});
