import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSize, fontWeight, layout, radius, spacing, useAppTheme } from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import {
  formatDayNumber,
  formatFullDate,
  formatMonthLabel,
  getCalendarWeeks,
  isAfterDateString,
  isValidDateString,
  monthOf,
  shiftMonth,
} from '@/utils/date';

import { GlassSurface } from './GlassSurface';

const DAY_CELL_SIZE = 38;

interface MiniCalendarProps {
  /** 현재 선택값 ('YYYY-MM-DD', 형식이 틀리면 선택 표시 없음) */
  value: string;
  /** 오늘 ('YYYY-MM-DD'). 이후 날짜는 비활성화 */
  today: string;
  onSelect: (value: string) => void;
  /** true면 미래 날짜·미래 달도 고를 수 있다 (구독 다음 결제일·체험 종료일) */
  allowFuture?: boolean;
}

/**
 * 인라인 월간 미니 달력 (date-fns 기반).
 * 처음 열 때는 선택된 날짜의 달(없으면 이번 달)을 보여주고, 미래 날짜·미래 달은 고를 수 없다.
 */
export function MiniCalendar({ value, today, onSelect, allowFuture = false }: MiniCalendarProps) {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const selected = isValidDateString(value) ? value : null;
  const [month, setMonth] = useState(() =>
    monthOf(selected && (allowFuture || !isAfterDateString(selected, today)) ? selected : today),
  );

  const currentMonth = monthOf(today);
  const canGoNext = allowFuture || isAfterDateString(currentMonth, month);
  const weeks = getCalendarWeeks(month);

  return (
    <GlassSurface style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.calendar.prevMonth}
          onPress={() => setMonth(shiftMonth(month, -1))}
          style={({ pressed }) => [
            styles.navButton,
            { backgroundColor: colors.input, opacity: pressed ? 0.6 : 1 },
          ]}>
          <ChevronLeft size={18} color={colors.text} />
        </Pressable>
        <Text style={[styles.monthLabel, { color: colors.text }]}>{formatMonthLabel(month, lang)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.calendar.nextMonth}
          accessibilityState={{ disabled: !canGoNext }}
          disabled={!canGoNext}
          onPress={() => setMonth(shiftMonth(month, 1))}
          style={({ pressed }) => [
            styles.navButton,
            { backgroundColor: colors.input, opacity: !canGoNext ? 0.3 : pressed ? 0.6 : 1 },
          ]}>
          <ChevronRight size={18} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.row}>
        {t.calendar.weekdays.map((weekday, index) => (
          // 영어 약자는 겹치므로(S·T) 위치를 키로 쓴다
          <View key={index} style={styles.cell}>
            <Text
              style={[
                styles.weekday,
                { color: index === 0 ? colors.danger : colors.textTertiary },
              ]}>
              {weekday}
            </Text>
          </View>
        ))}
      </View>

      {weeks.map((week) => (
        <View key={week.find(Boolean) ?? 'empty'} style={styles.row}>
          {week.map((date, index) => {
            if (!date) return <View key={`blank-${index}`} style={styles.cell} />;
            const isSelected = date === selected;
            const isToday = date === today;
            const isFuture = !allowFuture && isAfterDateString(date, today);
            const textColor = isSelected
              ? colors.onChipSelected
              : isToday
                ? colors.primary
                : colors.text;
            return (
              <View key={date} style={styles.cell}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={formatFullDate(date, lang)}
                  accessibilityState={{ selected: isSelected, disabled: isFuture }}
                  disabled={isFuture}
                  onPress={() => onSelect(date)}
                  style={({ pressed }) => [
                    styles.day,
                    isSelected && { backgroundColor: colors.chipSelected },
                    !isSelected && isToday && { backgroundColor: colors.primarySoft },
                    { opacity: isFuture ? 0.3 : pressed ? 0.6 : 1 },
                  ]}>
                  <Text
                    style={[
                      styles.dayText,
                      { color: textColor },
                      (isSelected || isToday) && styles.dayTextStrong,
                    ]}>
                    {formatDayNumber(date)}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  navButton: {
    width: layout.touchTarget - spacing.sm,
    height: layout.touchTarget - spacing.sm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    paddingVertical: spacing.xs,
  },
  day: {
    width: DAY_CELL_SIZE,
    height: DAY_CELL_SIZE,
    borderRadius: DAY_CELL_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    fontVariant: ['tabular-nums'],
  },
  dayTextStrong: {
    fontWeight: fontWeight.bold,
  },
});
