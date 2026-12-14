import { Check, ExternalLink, History, ShoppingCart } from 'lucide-react-native';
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
import { openManageLink } from '@/utils/affiliate';
import { getUrgencyLevel, isSubscription, type UrgencyLevel } from '@/utils/consumable';
import { formatAmount } from '@/utils/currency';
import {
  formatDDay,
  formatDisplayDate,
  getCycleProgress,
  getDDay,
  getDaysSinceReplaced,
  isBeforeDateString,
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
  const isSub = isSubscription(item);
  const status = isSub
    ? t.subscription.renewsOn(formatDisplayDate(item.nextReplaceDate, lang))
    : dday < 0
      ? t.card.overdueBy(Math.abs(dday))
      : dday === 0
        ? t.card.dueToday
        : t.card.dueOn(formatDisplayDate(item.nextReplaceDate, lang));
  const level = getUrgencyLevel(dday);
  const accent = urgencyColor(level, colors);
  const progress = getCycleProgress(item.lastReplacedDate, item.cycleDays, today);
  const isUrgentPurchase = level !== 'normal';
  const sub = isSubscription(item) ? item.subscription : undefined;
  const trialActive = !!sub?.trialEndDate && !isBeforeDateString(sub.trialEndDate, today);
  let subMeta: string | null = null;
  if (sub) {
    const every =
      sub.unit === 'month'
        ? sub.count === 1
          ? t.subscription.everyMonth
          : t.subscription.everyMonths(sub.count)
        : sub.count === 1
          ? t.subscription.everyYear
          : t.subscription.everyYears(sub.count);
    subMeta =
      sub.amount !== undefined ? `${formatAmount(sub.amount, sub.currency, lang)} · ${every}` : every;
  }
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

  // 구독: 구매·교체 완료 대신 관리·해지 페이지 버튼 하나
  const manageButton = (
    <Button
      compact
      tone="soft"
      accessibilityRole="link"
      accessibilityLabel={t.subscription.manageA11y(item.name)}
      label={t.subscription.manageButton}
      icon={(color) => <ExternalLink size={16} color={color} strokeWidth={2.2} />}
      onPress={() => void openManageLink(item, lang)}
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
                {subMeta
                  ? `${t.categories[item.category]} · ${subMeta}`
                  : t.card.meta(t.categories[item.category], item.cycleDays)}
              </Text>
            </View>
            <Badge large tone={urgencyTone(level)} label={formatDDay(dday)} />
          </View>

          {sub && trialActive && sub.trialEndDate ? (
            <View style={styles.trialRow}>
              <Badge
                tone="primary"
                label={t.subscription.trialBadge(formatDisplayDate(sub.trialEndDate, lang))}
              />
            </View>
          ) : null}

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

          {isSub ? (
            <View style={styles.buttonRow}>{manageButton}</View>
          ) : isUrgentPurchase ? (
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
  trialRow: {
    flexDirection: 'row',
    marginTop: -spacing.xs,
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
