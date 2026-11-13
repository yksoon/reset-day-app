import { CalendarDays } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ICON_NAMES } from '@/constants/icons';
import { QUICK_CYCLE_DAYS } from '@/constants/presets';
import {
  fontSize,
  fontWeight,
  layout,
  radius,
  spacing,
  useAppTheme,
} from '@/constants/theme';
import { useToday } from '@/hooks/useToday';
import { useI18n } from '@/i18n/useI18n';
import { useSettingsStore } from '@/store/useSettingsStore';
import {
  CONSUMABLE_CATEGORIES,
  type ConsumableCategory,
  type ConsumableDraft,
  type ConsumableItem,
} from '@/types/consumable';
import { MAX_NAME_LENGTH, validateDraft } from '@/utils/consumable';
import {
  calcNextReplaceDate,
  daysBeforeString,
  formatDateInput,
  formatDDay,
  formatFullDate,
  formatTimeOfDay,
  getDDay,
  isAfterDateString,
  isValidDateString,
  todayString,
} from '@/utils/date';

import { AffiliateDisclosure } from './AffiliateDisclosure';
import { AppIcon } from './AppIcon';
import { Chip } from './Chip';
import { ItemIcon } from './ItemIcon';
import { MiniCalendar } from './MiniCalendar';
import { SheetModal } from './SheetModal';

interface ItemFormModalProps {
  visible: boolean;
  /** 수정 대상. 없으면 새 품목 추가 모드 */
  item?: ConsumableItem | null;
  onClose: () => void;
  onSubmit: (draft: ConsumableDraft) => Promise<void> | void;
  onDelete?: (item: ConsumableItem) => Promise<void> | void;
}

const QUICK_DATES = [
  { key: 'today', daysAgo: 0 },
  { key: 'yesterday', daysAgo: 1 },
  { key: 'weekAgo', daysAgo: 7 },
] as const;

const DATE_INPUT_LENGTH = 10;
const EDIT_ICON_SIZE = 40;

/**
 * 품목 추가/수정 모달. 부모가 열 때 마운트 / 닫을 때 언마운트하므로 열 때마다 입력값이 초기화된다.
 */
export function ItemFormModal({ visible, item, onClose, onSubmit, onDelete }: ItemFormModalProps) {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const today = useToday();
  const notificationsEnabled = useSettingsStore((state) => state.notificationsEnabled);
  const notifyHour = useSettingsStore((state) => state.notifyHour);
  const notifyMinute = useSettingsStore((state) => state.notifyMinute);
  const isEdit = Boolean(item);

  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState<ConsumableCategory>(item?.category ?? '욕실');
  const [iconName, setIconName] = useState(item?.iconName ?? 'package');
  const [cycleText, setCycleText] = useState(item ? String(item.cycleDays) : '30');
  const [lastReplacedDate, setLastReplacedDate] = useState(item?.lastReplacedDate ?? todayString);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [purchaseUrl, setPurchaseUrl] = useState(item?.purchaseUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cycleDays = Number(cycleText);
  const dateValid = isValidDateString(lastReplacedDate);
  const canPreview = Number.isInteger(cycleDays) && cycleDays > 0 && dateValid;
  const previewDate = canPreview ? calcNextReplaceDate(lastReplacedDate, cycleDays) : null;
  // 8자리를 다 입력했을 때만 즉시 피드백 (입력 중에는 방해하지 않음)
  const dateHint =
    lastReplacedDate.length < DATE_INPUT_LENGTH
      ? null
      : !dateValid
        ? t.form.dateInvalid
        : isAfterDateString(lastReplacedDate, today)
          ? t.form.dateFuture
          : null;

  const inputStyle = [styles.input, { backgroundColor: colors.input, color: colors.text }];

  const handleSubmit = async () => {
    if (submitting) return;
    const draft: ConsumableDraft = {
      name,
      category,
      iconName,
      cycleDays,
      lastReplacedDate: lastReplacedDate.trim(),
      purchaseUrl,
    };
    const validationError = validateDraft(draft);
    if (validationError) {
      setError(t.draftErrors[validationError]);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(draft);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!item || !onDelete) return;
    Alert.alert(t.form.deleteTitle, t.form.deleteBody(item.name), [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.common.delete, style: 'destructive', onPress: () => void onDelete(item) },
    ]);
  };

  const footer = (
    <>
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={submitting}
        onPress={handleSubmit}
        style={({ pressed }) => [
          styles.primaryButton,
          { backgroundColor: colors.primary, opacity: pressed || submitting ? 0.7 : 1 },
        ]}>
        <Text style={[styles.primaryButtonText, { color: colors.onPrimary }]}>
          {isEdit ? t.form.save : t.form.submitAdd}
        </Text>
      </Pressable>
      {isEdit && onDelete ? (
        <Pressable accessibilityRole="button" onPress={handleDelete} style={styles.deleteButton}>
          <Text style={[styles.deleteText, { color: colors.danger }]}>{t.form.deleteItem}</Text>
        </Pressable>
      ) : null}
    </>
  );

  return (
    <SheetModal
      visible={visible}
      // 수정 모드: '소모품 수정' 서브라벨 + 처음 열었을 때의 원래 품목명(prop item.name).
      // 아래 입력창에서 이름을 지우거나 바꿔도 헤더는 원래 이름을 유지한다.
      eyebrow={item ? t.form.editEyebrow : undefined}
      title={item ? item.name : t.form.newTitle}
      titleIcon={
        item ? (
          <ItemIcon
            iconName={item.iconName}
            color={colors.category[item.category]}
            size={EDIT_ICON_SIZE}
          />
        ) : undefined
      }
      onClose={onClose}
      footer={footer}>
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t.form.nameLabel}</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t.form.namePlaceholder}
          placeholderTextColor={colors.textTertiary}
          maxLength={MAX_NAME_LENGTH}
          returnKeyType="done"
          style={inputStyle}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t.form.categoryLabel}</Text>
        <View style={styles.wrapRow}>
          {CONSUMABLE_CATEGORIES.map((value) => (
            <Chip
              key={value}
              label={t.categories[value]}
              selected={category === value}
              accentColor={colors.category[value]}
              onPress={() => setCategory(value)}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t.form.iconLabel}</Text>
        <View style={styles.iconGrid}>
          {ICON_NAMES.map((key) => {
            const selected = key === iconName;
            const tint = selected ? colors.category[category] : colors.textTertiary;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={t.form.iconA11y(key)}
                accessibilityState={{ selected }}
                onPress={() => setIconName(key)}
                style={({ pressed }) => [
                  styles.iconCell,
                  {
                    // 선택: 카테고리 색 틴트(약 16%) + 진한 테두리 → 회색 필(colors.input)과 확실히 구분
                    backgroundColor: selected ? `${colors.category[category]}29` : colors.input,
                    borderColor: selected ? colors.category[category] : 'transparent',
                    borderWidth: selected ? 2 : 1.5,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}>
                <AppIcon name={key} size={22} color={tint} strokeWidth={2.2} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t.form.cycleLabel}</Text>
        <TextInput
          value={cycleText}
          onChangeText={(text) => setCycleText(text.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
          placeholder="30"
          placeholderTextColor={colors.textTertiary}
          maxLength={4}
          style={inputStyle}
        />
        <View style={styles.wrapRow}>
          {QUICK_CYCLE_DAYS.map((days) => (
            <Chip
              key={days}
              label={t.common.days(days)}
              selected={cycleDays === days}
              onPress={() => setCycleText(String(days))}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t.form.lastReplacedLabel}</Text>
        <View style={styles.dateRow}>
          {/* 숫자 8자리만 쳐도 'YYYY-MM-DD'로 하이픈이 자동 삽입된다 */}
          <TextInput
            value={lastReplacedDate}
            onChangeText={(text) => setLastReplacedDate(formatDateInput(text))}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textTertiary}
            keyboardType="number-pad"
            autoCorrect={false}
            maxLength={10}
            style={[inputStyle, styles.flex]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={calendarOpen ? t.form.calendarCloseA11y : t.form.calendarOpenA11y}
            accessibilityState={{ expanded: calendarOpen }}
            onPress={() => setCalendarOpen((open) => !open)}
            style={({ pressed }) => [
              styles.calendarButton,
              {
                backgroundColor: calendarOpen ? colors.primarySoft : colors.input,
                opacity: pressed ? 0.6 : 1,
              },
            ]}>
            <CalendarDays size={20} color={calendarOpen ? colors.primary : colors.textSecondary} />
          </Pressable>
        </View>
        {dateHint ? <Text style={[styles.helper, { color: colors.danger }]}>{dateHint}</Text> : null}
        {calendarOpen ? (
          <MiniCalendar
            value={lastReplacedDate}
            today={today}
            onSelect={(value) => {
              setLastReplacedDate(value);
              setCalendarOpen(false);
            }}
          />
        ) : null}
        <View style={styles.wrapRow}>
          {QUICK_DATES.map(({ key, daysAgo }) => {
            const value = daysBeforeString(today, daysAgo);
            return (
              <Chip
                key={key}
                label={t.form[key]}
                selected={lastReplacedDate === value}
                onPress={() => {
                  setLastReplacedDate(value);
                  setCalendarOpen(false);
                }}
              />
            );
          })}
        </View>
      </View>

      <View style={[styles.preview, { backgroundColor: colors.primarySoft }]}>
        <Text style={[styles.previewLabel, { color: colors.primary }]}>{t.form.nextDateLabel}</Text>
        <Text style={[styles.previewValue, { color: colors.text }]}>
          {previewDate
            ? `${formatFullDate(previewDate, lang)} · ${formatDDay(getDDay(previewDate))}`
            : t.form.previewInvalid}
        </Text>
        <Text style={[styles.helper, { color: colors.textSecondary }]}>
          {notificationsEnabled
            ? t.form.notifyHint(formatTimeOfDay(notifyHour, notifyMinute, lang))
            : t.form.notifyOffHint}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t.form.purchaseLabel}</Text>
        <TextInput
          value={purchaseUrl}
          onChangeText={setPurchaseUrl}
          placeholder="https://"
          placeholderTextColor={colors.textTertiary}
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          style={inputStyle}
        />
        <Text style={[styles.helper, { color: colors.textTertiary }]}>
          {t.form.purchaseHint}
        </Text>
      </View>

      <AffiliateDisclosure />
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  input: {
    fontSize: fontSize.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  flex: {
    flex: 1,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm,
  },
  calendarButton: {
    width: layout.touchTarget + spacing.xs,
    minHeight: layout.touchTarget,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  iconCell: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  previewLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  previewValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  helper: {
    fontSize: fontSize.xs,
  },
  error: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    textAlign: 'center',
  },
  primaryButton: {
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  deleteButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  deleteText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
});
