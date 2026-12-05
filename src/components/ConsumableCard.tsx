import { Check, History, ShoppingCart } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  fontSize,
  fontWeight,
  radius,
  spacing,
  useAppTheme,
  type ThemeColors,
} from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import type { ConsumableItem } from '@/types/consumable';
import { getUrgencyLevel, type UrgencyLevel } from '@/utils/consumable';
import {
  formatDDay,
  formatDisplayDate,
  getCycleProgress,
  getDDay,
  getDaysSinceReplaced,
} from '@/utils/date';

import { GlassSurface } from './GlassSurface';
import { ItemIcon } from './ItemIcon';

interface ConsumableCardProps {
  item: ConsumableItem;
  /** 오늘 날짜 'YYYY-MM-DD' (자정이 지나면 D-Day 재계산을 위해 prop으로 받는다) */
  today: string;
  onPress: (item: ConsumableItem) => void;
  onReplace: (item: ConsumableItem) => void;
  onPurchase: (item: ConsumableItem) => void;
}

function urgencyColor(level: UrgencyLevel, colors: ThemeColors): string {
  if (level === 'overdue') return colors.danger;
  if (level === 'urgent') return colors.warning;
  return colors.primary;
}

function urgencySoftColor(level: UrgencyLevel, colors: ThemeColors): string {
  if (level === 'overdue') return colors.dangerSoft;
  if (level === 'urgent') return colors.warningSoft;
  return colors.primarySoft;
}

export function ConsumableCard({ item, today, onPress, onReplace, onPurchase }: ConsumableCardProps) {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const dday = getDDay(item.nextReplaceDate, today);
  const status =
    dday < 0
      ? t.card.overdueBy(Math.abs(dday))
      : dday === 0
        ? t.card.dueToday
        : t.card.dueOn(formatDisplayDate(item.nextReplaceDate, lang));
  const level = getUrgencyLevel(dday);
  const accent = urgencyColor(level, colors);
  const progress = getCycleProgress(item.lastReplacedDate, item.cycleDays, today);
  const isUrgentPurchase = level !== 'normal';
  const replacedToday = item.lastReplacedDate === today;
  const daysSinceReplaced = getDaysSinceReplaced(item.lastReplacedDate, today);

  // 교체일이 넉넉하면(D-4 이상) 버튼 대신 교체 후 지난 일수만 보여준다.
  // 앞당겨 교체했다면 카드를 눌러 마지막 교체일을 고친다.
  const elapsedLabel =
    daysSinceReplaced === 0 ? t.card.replacedToday : t.card.replacedDaysAgo(daysSinceReplaced);
  const elapsedChip = (
    <View
      accessible
      accessibilityLabel={`${item.name} ${elapsedLabel}`}
      style={[styles.button, styles.flex, { backgroundColor: colors.successSoft }]}>
      {daysSinceReplaced === 0 ? (
        <Check size={16} color={colors.success} strokeWidth={2.6} />
      ) : (
        <History size={16} color={colors.success} strokeWidth={2.4} />
      )}
      <Text style={[styles.buttonText, { color: colors.success }]} numberOfLines={1}>
        {elapsedLabel}
      </Text>
    </View>
  );

  const replaceButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.card.replaceA11y(item.name)}
      disabled={replacedToday}
      onPress={() => onReplace(item)}
      style={({ pressed }) => [
        styles.button,
        styles.flex,
        {
          backgroundColor: replacedToday ? colors.successSoft : colors.primarySoft,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <Check size={16} color={replacedToday ? colors.success : colors.primary} strokeWidth={2.6} />
      <Text
        style={[styles.buttonText, { color: replacedToday ? colors.success : colors.primary }]}>
        {replacedToday ? t.card.replacedToday : t.card.replaceToday}
      </Text>
    </Pressable>
  );

  const purchaseButton = (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t.card.buyA11y(item.name)}
      onPress={() => onPurchase(item)}
      style={({ pressed }) => [
        styles.button,
        isUrgentPurchase ? styles.fullWidth : styles.flex,
        {
          backgroundColor: isUrgentPurchase ? accent : colors.input,
          opacity: pressed ? 0.75 : 1,
        },
      ]}>
      {isUrgentPurchase ? (
        <Text style={[styles.buttonText, styles.urgentText, { color: colors.onPrimary }]}>
          {t.card.buyUrgent}
        </Text>
      ) : (
        <>
          <ShoppingCart size={16} color={colors.textSecondary} strokeWidth={2.2} />
          <Text style={[styles.buttonText, { color: colors.textSecondary }]}>{t.card.buyNormal}</Text>
        </>
      )}
    </Pressable>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t.card.editHint}
      onPress={() => onPress(item)}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      {({ pressed }) => (
        <GlassSurface pressed={pressed} style={styles.card}>
          <View style={styles.topRow}>
            <ItemIcon iconName={item.iconName} color={colors.category[item.category]} />
            <View style={styles.titleBox}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.meta, { color: colors.textTertiary }]} numberOfLines={1}>
                {t.card.meta(t.categories[item.category], item.cycleDays)}
              </Text>
            </View>
            <View style={[styles.ddayBadge, { backgroundColor: urgencySoftColor(level, colors) }]}>
              <Text style={[styles.dday, { color: accent }]}>{formatDDay(dday)}</Text>
            </View>
          </View>

          <View style={styles.progressBox}>
            <View style={[styles.progressTrack, { backgroundColor: colors.input }]}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progress * 100}%`, backgroundColor: accent },
                ]}
              />
            </View>
            <Text
              style={[styles.status, { color: level === 'normal' ? colors.textSecondary : accent }]}>
              {status}
            </Text>
          </View>

          {isUrgentPurchase ? (
            <View style={styles.buttonColumn}>
              {purchaseButton}
              <View style={styles.buttonRow}>{replaceButton}</View>
            </View>
          ) : (
            <View style={styles.buttonRow}>
              {elapsedChip}
              {purchaseButton}
            </View>
          )}
        </GlassSurface>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  titleBox: {
    flex: 1,
    gap: spacing.xxs,
  },
  name: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  meta: {
    fontSize: fontSize.sm,
  },
  ddayBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  dday: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.heavy,
    fontVariant: ['tabular-nums'],
  },
  progressBox: {
    gap: spacing.sm,
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  status: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  buttonColumn: {
    gap: spacing.sm,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  flex: {
    flex: 1,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  buttonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
  urgentText: {
    fontSize: fontSize.md,
  },
});
