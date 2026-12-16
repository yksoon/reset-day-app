import { CalendarDays } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { getFormIconKeys } from '@/constants/icons';
import { QUICK_CYCLE_DAYS } from '@/constants/presets';
import {
  getSubscriptionPresets,
  type SubscriptionPresetId,
} from '@/constants/subscriptions';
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
  type SubscriptionUnit,
} from '@/types/consumable';
import { MAX_NAME_LENGTH, validateDraft } from '@/utils/consumable';
import { getDeviceCurrency } from '@/utils/currency';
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

import { InlineAdBanner } from './AdComponents';
import { AffiliateDisclosure } from './AffiliateDisclosure';
import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { Chip } from './Chip';
import { ItemIcon } from './ItemIcon';
import { MiniCalendar } from './MiniCalendar';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';
import { SheetModal } from './SheetModal';
import { TextField } from './TextField';

interface ItemFormModalProps {
  visible: boolean;
  /** 수정 대상. 없으면 새 품목 추가 모드 */
  item?: ConsumableItem | null;
  onClose: () => void;
  onSubmit: (draft: ConsumableDraft) => Promise<void> | void;
  onDelete?: (item: ConsumableItem) => Promise<void> | void;
  /** 추가 모드의 폼 종류. 수정 모드에서는 item에서 판단한다 (기본 consumable) */
  kind?: ItemKind;
}

export type ItemKind = 'consumable' | 'subscription';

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
export function ItemFormModal({
  visible,
  item,
  onClose,
  onSubmit,
  onDelete,
  kind = 'consumable',
}: ItemFormModalProps) {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const today = useToday();
  const notificationsEnabled = useSettingsStore((state) => state.notificationsEnabled);
  const notifyHour = useSettingsStore((state) => state.notifyHour);
  const notifyMinute = useSettingsStore((state) => state.notifyMinute);
  const isEdit = Boolean(item);

  const [name, setName] = useState(item?.name ?? '');
  // 폼 종류: 수정 모드는 item에서, 추가 모드는 kind prop에서 정한다 (구독 ↔ 소모품 전환 경로 없음)
  const isSubscriptionForm = item ? item.category === '구독' : kind === 'subscription';
  const [category, setCategory] = useState<ConsumableCategory>(
    item?.category ?? (isSubscriptionForm ? '구독' : '욕실'),
  );
  const [iconName, setIconName] = useState(
    item?.iconName ?? (isSubscriptionForm ? 'repeat' : 'package'),
  );
  const [cycleText, setCycleText] = useState(item ? String(item.cycleDays) : '30');
  const [lastReplacedDate, setLastReplacedDate] = useState(item?.lastReplacedDate ?? todayString);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [purchaseUrl, setPurchaseUrl] = useState(item?.purchaseUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // 구독 입력 (category '구독'일 때만 화면에 보인다)
  const sub = item?.subscription;
  const isSub = category === '구독';
  const [presetId, setPresetId] = useState<SubscriptionPresetId | null>(null);
  const [subUnit, setSubUnit] = useState<SubscriptionUnit>(sub?.unit ?? 'month');
  const [subCountText, setSubCountText] = useState(String(sub?.count ?? 1));
  const [amountText, setAmountText] = useState(sub?.amount !== undefined ? String(sub.amount) : '');
  const [anchorDate, setAnchorDate] = useState(
    sub ? item?.nextReplaceDate ?? sub.anchorDate : todayString,
  );
  const [anchorCalendarOpen, setAnchorCalendarOpen] = useState(false);
  const [trialDate, setTrialDate] = useState(sub?.trialEndDate ?? '');
  const [trialCalendarOpen, setTrialCalendarOpen] = useState(false);
  const [manageUrl, setManageUrl] = useState(sub?.manageUrl ?? '');
  // 통화는 생성 시 기기 통화로 고정, 수정 시에는 저장된 통화 유지
  const currency = sub?.currency ?? getDeviceCurrency();
  const subPresets = getSubscriptionPresets(lang);
  const unitOptions: readonly SegmentOption<SubscriptionUnit>[] = [
    { value: 'month', label: t.subscription.unitMonth },
    { value: 'year', label: t.subscription.unitYear },
  ];

  const handleSelectCategory = (value: ConsumableCategory) => {
    setCategory(value);
    // 구독으로 바꿀 때 기본 아이콘(상자)이면 반복 아이콘으로
    if (value === '구독' && iconName === 'package') setIconName('repeat');
  };

  const handlePickPreset = (id: SubscriptionPresetId) => {
    const preset = subPresets.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(id);
    setName(t.subscriptionPresets[id]);
    setIconName(preset.iconName);
    setSubUnit(preset.unit);
    setManageUrl(preset.manageUrl ?? '');
  };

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

  const handleSubmit = async () => {
    if (submitting) return;
    const amountValue = amountText.trim() === '' ? undefined : Number(amountText);
    const draft: ConsumableDraft = {
      name,
      category,
      iconName,
      cycleDays,
      lastReplacedDate: lastReplacedDate.trim(),
      purchaseUrl,
      subscription: isSub
        ? {
            unit: subUnit,
            count: Number(subCountText),
            // 수정 때 날짜를 건드리지 않았다면 원래 기준일 유지 (말일 보정 방지)
            anchorDate:
              sub && anchorDate === item?.nextReplaceDate ? sub.anchorDate : anchorDate.trim(),
            amount: amountValue,
            currency,
            trialEndDate: trialDate.trim() || undefined,
            manageUrl: manageUrl.trim() || undefined,
          }
        : undefined,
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
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: colors.dangerStrong }]}>
          {error}
        </Text>
      ) : null}
      <Button
        label={isEdit ? t.form.save : t.form.submitAdd}
        loading={submitting}
        onPress={handleSubmit}
      />
      {isEdit && onDelete ? (
        <Button tone="danger" compact label={t.form.deleteItem} onPress={handleDelete} />
      ) : null}
    </>
  );

  return (
    <SheetModal
      visible={visible}
      // 수정 모드: '소모품 수정' 서브라벨 + 처음 열었을 때의 원래 품목명(prop item.name).
      // 아래 입력창에서 이름을 지우거나 바꿔도 헤더는 원래 이름을 유지한다.
      eyebrow={
        item ? (isSubscriptionForm ? t.subscription.editEyebrow : t.form.editEyebrow) : undefined
      }
      title={
        item ? item.name : isSubscriptionForm ? t.subscription.newTitle : t.form.newTitle
      }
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
        <TextField
          accessibilityLabel={t.form.nameLabel}
          value={name}
          onChangeText={setName}
          placeholder={t.form.namePlaceholder}
          maxLength={MAX_NAME_LENGTH}
          returnKeyType="done"
        />
      </View>

      {/* 구독 폼: 카테고리 '구독' 고정 · 소모품 폼: '구독' 칩 숨김 */}
      {isSubscriptionForm ? null : (
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t.form.categoryLabel}</Text>
          <View style={styles.wrapRow}>
            {CONSUMABLE_CATEGORIES.filter((value) => value !== '구독').map((value) => (
              <Chip
                key={value}
                label={t.categories[value]}
                selected={category === value}
                accentColor={colors.category[value]}
                onPress={() => handleSelectCategory(value)}
              />
            ))}
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t.form.iconLabel}</Text>
        <View style={styles.iconGrid}>
          {getFormIconKeys(isSubscriptionForm, item?.iconName).map((key) => {
            const selected = key === iconName;
            const tint = selected ? colors.category[category] : colors.textTertiary;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={t.form.iconA11y(t.iconNames[key] ?? key)}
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

      {isSub ? (
        <>
          {!isEdit ? (
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.subscription.presetsTitle}
              </Text>
              <View style={styles.wrapRow}>
                {subPresets.map((preset) => (
                  <Chip
                    key={preset.id}
                    label={t.subscriptionPresets[preset.id]}
                    selected={presetId === preset.id}
                    onPress={() => handlePickPreset(preset.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t.subscription.amountLabel}
            </Text>
            <View style={styles.dateRow}>
              <TextField
                accessibilityLabel={t.subscription.amountLabel}
                value={amountText}
                onChangeText={(text) => setAmountText(text.replace(',', '.').replace(/[^0-9.]/g, ''))}
                placeholder={t.subscription.amountPlaceholder}
                keyboardType="decimal-pad"
                maxLength={12}
                containerStyle={styles.flex}
              />
              <View
                accessible
                accessibilityLabel={`${t.subscription.currencyA11y} ${currency}`}
                style={[styles.currencyBox, { backgroundColor: colors.input }]}>
                <Text style={[styles.currencyText, { color: colors.textSecondary }]}>{currency}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t.subscription.unitLabel}
            </Text>
            <SegmentedControl
              accessibilityLabel={t.subscription.unitLabel}
              options={unitOptions}
              value={subUnit}
              onChange={setSubUnit}
            />
            <TextField
              accessibilityLabel={t.subscription.countLabel}
              value={subCountText}
              onChangeText={(text) => setSubCountText(text.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              placeholder="1"
              maxLength={2}
            />
            <Text style={[styles.helper, { color: colors.textTertiary }]}>
              {t.subscription.countLabel}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t.subscription.nextBillingLabel}
            </Text>
            <View style={styles.dateRow}>
              <TextField
                accessibilityLabel={t.subscription.nextBillingLabel}
                value={anchorDate}
                onChangeText={(text) => setAnchorDate(formatDateInput(text))}
                placeholder="YYYY-MM-DD"
                keyboardType="number-pad"
                autoCorrect={false}
                maxLength={10}
                containerStyle={styles.flex}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  anchorCalendarOpen ? t.form.calendarCloseA11y : t.form.calendarOpenA11y
                }
                accessibilityState={{ expanded: anchorCalendarOpen }}
                onPress={() => setAnchorCalendarOpen((open) => !open)}
                style={({ pressed }) => [
                  styles.calendarButton,
                  {
                    backgroundColor: anchorCalendarOpen ? colors.primarySoft : colors.input,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}>
                <CalendarDays
                  size={20}
                  color={anchorCalendarOpen ? colors.primary : colors.textSecondary}
                />
              </Pressable>
            </View>
            {anchorDate.length === DATE_INPUT_LENGTH && !isValidDateString(anchorDate) ? (
              <Text style={[styles.helper, { color: colors.danger }]}>{t.form.dateInvalid}</Text>
            ) : null}
            {anchorCalendarOpen ? (
              <MiniCalendar
                allowFuture
                value={anchorDate}
                today={today}
                onSelect={(value) => {
                  setAnchorDate(value);
                  setAnchorCalendarOpen(false);
                }}
              />
            ) : null}
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t.subscription.trialLabel}
            </Text>
            <View style={styles.dateRow}>
              <TextField
                accessibilityLabel={t.subscription.trialLabel}
                value={trialDate}
                onChangeText={(text) => setTrialDate(formatDateInput(text))}
                placeholder="YYYY-MM-DD"
                keyboardType="number-pad"
                autoCorrect={false}
                maxLength={10}
                containerStyle={styles.flex}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  trialCalendarOpen ? t.form.calendarCloseA11y : t.form.calendarOpenA11y
                }
                accessibilityState={{ expanded: trialCalendarOpen }}
                onPress={() => setTrialCalendarOpen((open) => !open)}
                style={({ pressed }) => [
                  styles.calendarButton,
                  {
                    backgroundColor: trialCalendarOpen ? colors.primarySoft : colors.input,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}>
                <CalendarDays
                  size={20}
                  color={trialCalendarOpen ? colors.primary : colors.textSecondary}
                />
              </Pressable>
            </View>
            {trialCalendarOpen ? (
              <MiniCalendar
                allowFuture
                value={trialDate}
                today={today}
                onSelect={(value) => {
                  setTrialDate(value);
                  setTrialCalendarOpen(false);
                }}
              />
            ) : null}
            <Text style={[styles.helper, { color: colors.textTertiary }]}>
              {t.subscription.trialHint}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t.subscription.manageUrlLabel}
            </Text>
            <TextField
              accessibilityLabel={t.subscription.manageUrlLabel}
              value={manageUrl}
              onChangeText={setManageUrl}
              placeholder="https://"
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={[styles.helper, { color: colors.textTertiary }]}>
              {t.subscription.manageUrlHint}
            </Text>
          </View>
        </>
      ) : null}

      {!isSub ? (
      <>
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t.form.cycleLabel}</Text>
        <TextField
          accessibilityLabel={t.form.cycleLabel}
          value={cycleText}
          onChangeText={(text) => setCycleText(text.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
          placeholder="30"
          maxLength={4}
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
          <TextField
            accessibilityLabel={t.form.lastReplacedLabel}
            value={lastReplacedDate}
            onChangeText={(text) => setLastReplacedDate(formatDateInput(text))}
            placeholder="YYYY-MM-DD"
            keyboardType="number-pad"
            autoCorrect={false}
            maxLength={10}
            containerStyle={styles.flex}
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
        <TextField
          accessibilityLabel={t.form.purchaseLabel}
          value={purchaseUrl}
          onChangeText={setPurchaseUrl}
          placeholder="https://"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Text style={[styles.helper, { color: colors.textTertiary }]}>
          {t.form.purchaseHint}
        </Text>
      </View>

      <AffiliateDisclosure />
      </>
      ) : null}

      {!isEdit ? <InlineAdBanner style={styles.adSlot} /> : null}
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  adSlot: {
    // 대가성 문구와: 컨텐츠 gap(xxl) + lg, 하단 sticky 푸터 경계와: xl + 시트 하단 패딩
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  section: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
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
  currencyBox: {
    minHeight: layout.touchTarget,
    minWidth: layout.touchTarget + spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  error: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    textAlign: 'center',
  },
});
