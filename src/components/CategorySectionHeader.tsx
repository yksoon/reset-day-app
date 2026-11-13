import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CATEGORY_ICON_NAMES } from '@/constants/icons';
import {
  fontSize,
  fontWeight,
  glass,
  layout,
  radius,
  spacing,
  useAppTheme,
} from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import type { CategoryGroup } from '@/utils/consumable';

import { GlassSurface } from './GlassSurface';
import { ItemIcon } from './ItemIcon';

interface CategorySectionHeaderProps {
  group: CategoryGroup;
  collapsed: boolean;
  onToggle: (category: CategoryGroup['category']) => void;
}

const ICON_SIZE = 32;

/**
 * 카테고리별 묶어보기 섹션 헤더 바: [아이콘] 욕실 (3)  ·  지남/임박 요약  ·  펼침 화살표.
 * 탭하면 해당 카테고리 카드를 접고 편다. 접혀 있어도 급한 품목 수는 요약으로 보인다.
 */
export function CategorySectionHeader({ group, collapsed, onToggle }: CategorySectionHeaderProps) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const { category, items, overdue, urgent } = group;
  const label = t.categories[category];

  const summary = [
    overdue > 0 ? { text: t.categoryHeader.overdue(overdue), color: colors.danger } : null,
    urgent > 0 ? { text: t.categoryHeader.urgent(urgent), color: colors.warning } : null,
  ].filter((value) => value !== null);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.common.countA11y(label, items.length)}
      accessibilityHint={collapsed ? t.categoryHeader.expandHint : t.categoryHeader.collapseHint}
      accessibilityState={{ expanded: !collapsed }}
      onPress={() => onToggle(category)}>
      {({ pressed }) => (
        <GlassSurface
          variant="clear"
          intensity={glass.chip}
          radius={radius.lg}
          pressed={pressed}
          style={styles.bar}>
          <ItemIcon
            iconName={CATEGORY_ICON_NAMES[category]}
            color={colors.category[category]}
            size={ICON_SIZE}
          />
          <Text style={[styles.title, { color: colors.onGlass }]} numberOfLines={1}>
            {label}
            <Text style={[styles.count, { color: colors.textTertiary }]}> ({items.length})</Text>
          </Text>
          <View style={styles.summary}>
            {summary.map((entry) => (
              <Text key={entry.text} style={[styles.summaryText, { color: entry.color }]}>
                {entry.text}
              </Text>
            ))}
          </View>
          {collapsed ? (
            <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2.4} />
          ) : (
            <ChevronDown size={18} color={colors.textSecondary} strokeWidth={2.4} />
          )}
        </GlassSurface>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.touchTarget + spacing.sm,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.sm,
    paddingRight: spacing.lg,
  },
  title: {
    flexShrink: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  count: {
    fontWeight: fontWeight.medium,
  },
  summary: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  summaryText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
});
