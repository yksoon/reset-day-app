import { Check, History, ShoppingCart } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  fontSize,
  fontWeight,
  radius,
  spacing,
  touch,
  type,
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

import { Badge, type BadgeTone } from './Badge';
import { Button } from './Button';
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

/** 막대·강조 버튼 배경에는 기본색, 흰 배경 위 작은 글자에는 Strong 색(대비 AA) */
function urgencyTextColor(level: UrgencyLevel, colors: ThemeColors): string {
  if (level === 'overdue') return colors.dangerStrong;
  if (level === 'urgent') return colors.warningStrong;
  return colors.textSecondary;
}

function urgencyTone(level: UrgencyLevel): BadgeTone {
  if (level === 'overdue') return 'danger';
  if (level === 'urgent') return 'warning';
  return 'primary';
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
        <Check size={16} color={colors.successStrong} strokeWidth={2.6} />
      ) : (
        <History size={16} color={colors.successStrong} strokeWidth={2.4} />
      )}
      <Text style={[type.buttonSmall, { color: colors.successStrong }]} numberOfLines={1}>
        {elapsedLabel}
      </Text>
    </View>
  );

  const replaceButton = (
    <Button
      compact
      tone={replacedToday ? 'neutral' : 'soft'}
      label={replacedToday ? t.card.replacedToday : t.card.replaceToday}
      accessibilityLabel={t.card.replaceA11y(item.name)}
      disabled={replacedToday}
      icon={(color) => <Check size={16} color={color} strokeWidth={2.6} />}
      onPress={() => onReplace(item)}
      style={styles.flex}
    />
  );

  const purchaseButton = isUrgentPurchase ? (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t.card.buyA11y(item.name)}
      onPress={() => onPurchase(item)}
      style={({ pressed }) => [
        styles.button,
        styles.fullWidth,
        { backgroundColor: accent, opacity: pressed ? 0.75 : 1 },
      ]}>
      <Text style={[type.button, { color: colors.onPrimary }]}>{t.card.buyUrgent}</Text>
    </Pressable>
  ) : (
    <Button
      compact
      tone="neutral"
      accessibilityRole="link"
      accessibilityLabel={t.card.buyA11y(item.name)}
      label={t.card.buyNormal}
      icon={(color) => <ShoppingCart size={16} color={color} strokeWidth={2.2} />}
      onPress={() => onPurchase(item)}
      style={styles.flex}
    />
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
            <Badge large tone={urgencyTone(level)} label={formatDDay(dday)} />
          </View>

          <View style={styles.progressBox}>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel={status}
              accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
              style={[styles.progressTrack, { backgroundColor: colors.input }]}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progress * 100}%`, backgroundColor: accent },
                ]}
              />
            </View>
            <Text style={[styles.status, { color: urgencyTextColor(level, colors) }]}>{status}</Text>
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
    minHeight: touch.comfy,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  flex: {
    flex: 1,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
});
