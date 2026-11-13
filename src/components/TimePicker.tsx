import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSize, fontWeight, layout, radius, spacing, useAppTheme } from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import { formatTimeOfDay, to12Hour, to24Hour, type DayPeriod } from '@/utils/date';

import { Chip } from './Chip';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';

interface TimePickerProps {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
}

/** 빠른 시간 프리셋 (24시간제) */
const TIME_PRESETS = [
  { hour: 9, minute: 0 },
  { hour: 12, minute: 0 },
  { hour: 19, minute: 0 },
  { hour: 21, minute: 0 },
] as const;

const MINUTE_STEP = 5;

/**
 * 인라인 시간 선택기: 빠른 프리셋 칩 + 오전/오후 세그먼트 + 시/분 스테퍼.
 * 분은 5분 단위로 순환한다 (55 → 00).
 */
export function TimePicker({ hour, minute, onChange }: TimePickerProps) {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const { period, hour12 } = to12Hour(hour);

  const periodOptions: readonly SegmentOption<DayPeriod>[] = [
    { value: 'am', label: t.time.periods.am },
    { value: 'pm', label: t.time.periods.pm },
  ];

  /** '오후 12시' · '12 PM' · '午後12時' · '下午12点' 같은 프리셋 라벨 */
  const presetLabel = (presetHour: number) => {
    const preset = to12Hour(presetHour);
    return t.time.presetLabel(t.time.periods[preset.period], preset.hour12);
  };

  const stepHour = (delta: number) => {
    const next12 = ((hour12 - 1 + delta + 12) % 12) + 1; // 1~12 순환, 오전/오후 유지
    onChange(to24Hour(period, next12), minute);
  };

  const stepMinute = (delta: number) => {
    // 5분 단위로 맞춘 뒤 순환
    const aligned = Math.round(minute / MINUTE_STEP) * MINUTE_STEP;
    onChange(hour, (aligned + delta * MINUTE_STEP + 60) % 60);
  };

  return (
    <View style={styles.container}>
      <View style={styles.presets}>
        {TIME_PRESETS.map((preset) => (
          <Chip
            key={preset.hour}
            label={presetLabel(preset.hour)}
            selected={hour === preset.hour && minute === preset.minute}
            onPress={() => onChange(preset.hour, preset.minute)}
          />
        ))}
      </View>

      <SegmentedControl
        accessibilityLabel={t.time.periodA11y}
        options={periodOptions}
        value={period}
        onChange={(next) => onChange(to24Hour(next, hour12), minute)}
      />

      <View style={styles.steppers}>
        <Stepper
          label={t.time.hour}
          value={String(hour12)}
          onDecrease={() => stepHour(-1)}
          onIncrease={() => stepHour(1)}
        />
        <Stepper
          label={t.time.minute}
          value={String(minute).padStart(2, '0')}
          onDecrease={() => stepMinute(-1)}
          onIncrease={() => stepMinute(1)}
        />
      </View>

      <Text style={[styles.preview, { color: colors.textSecondary }]}>
        {t.time.preview(formatTimeOfDay(hour, minute, lang))}
      </Text>
    </View>
  );
}

interface StepperProps {
  label: string;
  value: string;
  onDecrease: () => void;
  onIncrease: () => void;
}

function Stepper({ label, value, onDecrease, onIncrease }: StepperProps) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const buttonStyle = ({ pressed }: { pressed: boolean }) => [
    styles.stepButton,
    { backgroundColor: colors.input, opacity: pressed ? 0.6 : 1 },
  ];

  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.time.decreaseA11y(label)}
        onPress={onDecrease}
        style={buttonStyle}>
        <Minus size={18} color={colors.text} />
      </Pressable>
      <View style={styles.stepValueBox} accessibilityLabel={`${value} ${label}`}>
        <Text style={[styles.stepValue, { color: colors.text }]}>{value}</Text>
        <Text style={[styles.stepLabel, { color: colors.textTertiary }]}>{label}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.time.increaseA11y(label)}
        onPress={onIncrease}
        style={buttonStyle}>
        <Plus size={18} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  steppers: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepButton: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValueBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xxs,
  },
  stepValue: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  stepLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  preview: {
    fontSize: fontSize.xs,
  },
});
