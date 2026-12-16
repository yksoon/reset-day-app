import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Clock,
  Copy,
  BookOpen,
  FileText,
  Globe,
  Info,
  LayoutGrid,
  BellRing,
  Moon,
  Share2,
  ShieldCheck,
  Smartphone,
  Sun,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, Share, StyleSheet, Switch, Text, View } from 'react-native';

import { LEGAL_CONTACT_EMAIL } from '@/constants/legal.generated';
import { fontSize, fontWeight, layout, spacing, useAppTheme } from '@/constants/theme';
import { LANGUAGE_SETTINGS, deviceLanguage, formatBackupError } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { useConsumableStore } from '@/store/useConsumableStore';
import { useSettingsStore, type ThemeMode } from '@/store/useSettingsStore';
import type { LegalDocumentId } from '@/types/legal';
import { PRIVATE_RELAY_TIP } from '@/utils/affiliate';
import { getAppVersionLabel } from '@/utils/appVersion';
import { showPrivacyOptions, useAdConsentStore } from '@/utils/adsConsent';
import { parseBackup, serializeBackup } from '@/utils/backup';
import { formatTimeOfDay } from '@/utils/date';
import {
  MAX_SCHEDULED_NOTIFICATIONS,
  NOTIFY_DAY_OPTIONS,
  requestNotificationPermission,
  type NotifyDaysBefore,
} from '@/utils/notifications';

import { Button } from './Button';
import { Chip } from './Chip';
import { GlassSurface } from './GlassSurface';
import { LegalDocumentModal } from './LegalDocumentModal';
import { OnboardingModal } from './OnboardingModal';
import { AdBannerPlaceholder } from './AdComponents';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';
import { SetupGuideModal, type SetupGuideTopic } from './SetupGuideModal';
import { TextField } from './TextField';
import { TimePicker } from './TimePicker';
import { useResponsiveLayout } from '@/utils/useResponsiveLayout';

/** 스토어 빌드와 같은 버전 `1.0.0 (2)` (Expo Go·웹은 expoConfig.version) — utils/appVersion.ts */
const APP_VERSION = getAppVersionLabel();

const THEME_ICONS: Record<ThemeMode, (color: string) => ReactNode> = {
  system: (color) => <Smartphone size={15} color={color} />,
  light: (color) => <Sun size={15} color={color} />,
  dark: (color) => <Moon size={15} color={color} />,
};

const LEGAL_LINK_IDS: readonly LegalDocumentId[] = ['terms', 'privacy'];

/**
 * 설정 탭 본문: ① 화면 테마 ② 언어 ③ 푸시 알림 설정 ④ 데이터 백업 및 복원 ⑤ 앱 정보(버전·가이드·알림/위젯 설정 가이드) ⑥ 약관 및 정책
 * 백업/복원은 아이폰 ↔ 갤럭시처럼 OS 백업이 동작하지 않는 기기 변경을 위한 1초 JSON 백업.
 * 알림 설정·언어를 바꾸면 루트 레이아웃의 구독이 전체 품목 알림을 즉시 재예약한다 (문구도 새 언어로).
 */
export function SettingsContent() {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const { columns, columnGap, itemWidth } = useResponsiveLayout();
  const items =useConsumableStore((state) => state.items);
  const language = useSettingsStore((state) => state.language);
  const setLanguage = useSettingsStore((state) => state.setLanguage);
  const importItems = useConsumableStore((state) => state.importItems);
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);
  const notificationsEnabled = useSettingsStore((state) => state.notificationsEnabled);
  const setNotificationsEnabled = useSettingsStore((state) => state.setNotificationsEnabled);
  const notifyDaysBefore = useSettingsStore((state) => state.notifyDaysBefore);
  const toggleNotifyDay = useSettingsStore((state) => state.toggleNotifyDay);
  const notifyHour = useSettingsStore((state) => state.notifyHour);
  const notifyMinute = useSettingsStore((state) => state.notifyMinute);
  const setNotifyTime = useSettingsStore((state) => state.setNotifyTime);

  const privacyOptionsRequired = useAdConsentStore((state) => state.privacyOptionsRequired);

  const [importText, setImportText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [dayHint, setDayHint] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocumentId>('terms');
  const [legalOpen, setLegalOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [setupGuide, setSetupGuide] = useState<SetupGuideTopic>('notifications');
  const [setupGuideOpen, setSetupGuideOpen] = useState(false);

  const openSetupGuide = (topic: SetupGuideTopic) => {
    setSetupGuide(topic);
    setSetupGuideOpen(true);
  };

  const openLegal = (id: LegalDocumentId) => {
    setLegalDoc(id);
    setLegalOpen(true);
  };

  const themeOptions: readonly SegmentOption<ThemeMode>[] = [
    {
      value: 'system',
      label: t.settings.themeSystem,
      icon: THEME_ICONS.system,
    },
    { value: 'light', label: t.settings.themeLight, icon: THEME_ICONS.light },
    { value: 'dark', label: t.settings.themeDark, icon: THEME_ICONS.dark },
  ];
  const themeHint: Record<ThemeMode, string> = {
    system: t.settings.themeHintSystem,
    light: t.settings.themeHintLight,
    dark: t.settings.themeHintDark,
  };
  const timeLabel = formatTimeOfDay(notifyHour, notifyMinute, lang);
  const dayLabels = t.notifications.dayLabels;
  const notifySummary = notifyDaysBefore.map((day) => dayLabels[day]).join(' · ');

  const handleToggleNotifications = async (enabled: boolean) => {
    setDayHint(null);
    if (!enabled) {
      // 끄면 전체 재예약에서 예약 대상이 0개가 되어 모든 알림이 취소된다
      setNotificationsEnabled(false);
      return;
    }
    setNotificationsEnabled(true);
    const granted = await requestNotificationPermission();
    if (!granted) {
      Alert.alert(t.settings.permissionTitle, t.settings.permissionBody, [
        { text: t.settings.permissionLater, style: 'cancel' },
        {
          text: t.settings.permissionOpen,
          onPress: () => void Linking.openSettings(),
        },
      ]);
    }
  };

  const handleToggleDay = (day: NotifyDaysBefore) => {
    const toggled = toggleNotifyDay(day);
    setDayHint(toggled ? null : t.settings.notifyDaysMin);
  };

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(serializeBackup(items));
      Alert.alert(t.settings.copyDoneTitle, t.settings.copyDoneBody);
    } catch {
      Alert.alert(t.settings.copyFailTitle, t.settings.copyFailBody);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: serializeBackup(items),
        title: t.settings.shareTitle,
      });
    } catch {
      Alert.alert(t.settings.shareFailTitle, t.settings.shareFailBody);
    }
  };

  const handlePaste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (!text) {
        setError(t.settings.clipboardEmpty);
        return;
      }
      setImportText(text);
      setError(null);
    } catch {
      setError(t.settings.clipboardReadFail);
    }
  };

  const restore = async (nextItems: Parameters<typeof importItems>[0]) => {
    setRestoring(true);
    try {
      await importItems(nextItems);
      setImportText('');
      Alert.alert(t.settings.restoreDoneTitle, t.settings.restoreDoneBody(nextItems.length));
    } catch {
      Alert.alert(t.settings.restoreFailTitle, t.settings.restoreFailBody);
    } finally {
      setRestoring(false);
    }
  };

  const handleImport = () => {
    const result = parseBackup(importText);
    if (!result.ok) {
      setError(formatBackupError(t, result.error));
      return;
    }
    setError(null);
    Alert.alert(
      t.settings.restoreConfirmTitle,
      t.settings.restoreConfirmBody(items.length, result.items.length),
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.settings.restore,
          style: 'destructive',
          onPress: () => void restore(result.items),
        },
      ],
    );
  };

  const canImport = !restoring && Boolean(importText.trim());

  // Expanded(Duo·폴더블·태블릿): 왼쪽 열(광고·테마·언어·알림) / 오른쪽 열(백업·앱 정보·약관) 50:50,
  // 가운데 간격은 힌지 안전 간격(columnGap). Compact: 같은 트리를 1열로 쌓는다 (스타일만 바꿈).
  const columnStyle = columns > 1 ? { width: itemWidth } : undefined;

  return (
    <View style={[styles.root, columns > 1 && { flexDirection: 'row', gap: columnGap }]}>
      <View style={[styles.column, columnStyle]}>
      {/* 광고 ④: 설정 탭 맨 위, 스크롤 안에 정박 (큰 제목 아래·테마 그룹 앞) */}
      <View style={styles.adSlot}>
        <AdBannerPlaceholder />
      </View>

      {/* ① 화면 테마 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>
          {t.settings.themeTitle}
        </Text>
        <GlassSurface style={styles.section}>
          <SegmentedControl
            accessibilityLabel={t.settings.themeTitle}
            options={themeOptions}
            value={themeMode}
            onChange={setThemeMode}
          />
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            {themeHint[themeMode]}
          </Text>
        </GlassSurface>
      </View>

      {/* ② 언어 — 5개라 세그먼트 대신 칩. 언어 이름은 각 언어로 쓴다 (시스템만 현재 언어) */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>
          {t.settings.languageTitle}
        </Text>
        <GlassSurface style={styles.section}>
          <View style={styles.chipRow}>
            {LANGUAGE_SETTINGS.map((value) => (
              <Chip
                key={value}
                label={t.settings.languageNames[value]}
                icon={
                  value === 'system' ? (
                    <Globe
                      size={14}
                      color={language === value ? colors.onChipSelected : colors.onGlass}
                    />
                  ) : undefined
                }
                selected={language === value}
                onPress={() => setLanguage(value)}
              />
            ))}
          </View>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            {language === 'system'
              ? t.settings.languageHintSystem(t.settings.languageNames[deviceLanguage()])
              : t.settings.languageHint}
          </Text>
        </GlassSurface>
      </View>

      {/* ③ 푸시 알림 설정 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>
          {t.settings.notificationsTitle}
        </Text>
        <GlassSurface style={styles.section}>
          <View style={styles.switchRow}>
            <Bell size={18} color={colors.textSecondary} />
            <View style={styles.flex}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>
                {t.settings.notificationsSwitch}
              </Text>
              <Text style={[styles.switchHint, { color: colors.textTertiary }]}>
                {notificationsEnabled
                  ? `${notifySummary} · ${timeLabel}`
                  : t.settings.notificationsOff}
              </Text>
            </View>
            <Switch
              accessibilityLabel={t.settings.notificationsSwitch}
              value={notificationsEnabled}
              onValueChange={handleToggleNotifications}
              trackColor={{ true: colors.success, false: colors.input }}
            />
          </View>

          {/* 꺼져 있으면 하위 옵션 비활성화 (자리는 유지해 레이아웃이 튀지 않게) */}
          <View
            pointerEvents={notificationsEnabled ? 'auto' : 'none'}
            accessibilityState={{ disabled: !notificationsEnabled }}
            style={[styles.subOptions, !notificationsEnabled && styles.disabled]}>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Text style={[styles.subLabel, { color: colors.textSecondary }]}>
              {t.settings.notifyDaysLabel}{' '}
              <Text style={{ color: colors.textTertiary }}>{t.settings.notifyDaysMulti}</Text>
            </Text>
            <View style={styles.chipRow}>
              {NOTIFY_DAY_OPTIONS.map((day) => (
                <Chip
                  key={day}
                  label={dayLabels[day]}
                  selected={notifyDaysBefore.includes(day)}
                  onPress={() => handleToggleDay(day)}
                />
              ))}
            </View>
            {dayHint ? (
              <Text style={[styles.switchHint, { color: colors.warning }]}>{dayHint}</Text>
            ) : null}

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.settings.notifyTimeA11y(timeLabel)}
              accessibilityState={{ expanded: timePickerOpen }}
              onPress={() => setTimePickerOpen((open) => !open)}
              style={({ pressed }) => [styles.timeRow, { opacity: pressed ? 0.6 : 1 }]}>
              <Clock size={18} color={colors.textSecondary} />
              <Text style={[styles.infoLabel, { color: colors.text }]}>{t.settings.notifyTime}</Text>
              <Text style={[styles.timeValue, { color: colors.primary }]}>{timeLabel}</Text>
              {timePickerOpen ? (
                <ChevronDown size={18} color={colors.textTertiary} />
              ) : (
                <ChevronRight size={18} color={colors.textTertiary} />
              )}
            </Pressable>
            {timePickerOpen ? (
              <TimePicker hour={notifyHour} minute={notifyMinute} onChange={setNotifyTime} />
            ) : null}
          </View>

          {/* 하위 옵션 비활성화와 무관하게 항상 누를 수 있게 subOptions 밖에 둔다 */}
          <Pressable
            accessibilityRole="button"
            onPress={() => openSetupGuide('notifications')}
            style={({ pressed }) => [styles.guideLink, { opacity: pressed ? 0.6 : 1 }]}>
            <Text style={[styles.guideLinkText, { color: colors.primary }]}>
              {t.settings.notifyGuideLink}
            </Text>
            <ChevronRight size={14} color={colors.primary} />
          </Pressable>
        </GlassSurface>
      </View>

      </View>

      <View style={[styles.column, columnStyle]}>
      {/* ④ 데이터 백업 및 복원 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>
          {t.settings.backupTitle}
        </Text>
        <Text style={[styles.groupDesc, { color: colors.textSecondary }]}>
          {t.settings.backupDesc}
        </Text>

        <GlassSurface style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.settings.exportTitle}</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            {t.settings.exportDesc(items.length)}
          </Text>
          <View style={styles.row}>
            <Button
              label={t.settings.copy}
              icon={(color) => <Copy size={16} color={color} />}
              onPress={handleCopy}
              style={styles.flex}
            />
            <Button
              tone="soft"
              label={t.settings.share}
              icon={(color) => <Share2 size={16} color={color} />}
              onPress={handleShare}
              style={styles.flex}
            />
          </View>
        </GlassSurface>

        <GlassSurface style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.settings.importTitle}</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            {t.settings.importDesc}
          </Text>
          <TextField
            accessibilityLabel={t.settings.importTitle}
            value={importText}
            onChangeText={(text) => {
              setImportText(text);
              if (error) setError(null);
            }}
            placeholder='{"app":"reset-day", ...}'
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            textAlignVertical="top"
            error={error}
            style={styles.textArea}
          />
          <View style={styles.row}>
            <Button
              tone="neutral"
              label={t.settings.paste}
              icon={(color) => <ClipboardPaste size={16} color={color} />}
              onPress={handlePaste}
              style={styles.flex}
            />
            <Button
              label={restoring ? t.settings.restoring : t.settings.restore}
              disabled={!canImport}
              onPress={handleImport}
              style={styles.flex}
            />
          </View>
        </GlassSurface>
      </View>

      {/* ⑤ 앱 정보 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>
          {t.settings.appInfoTitle}
        </Text>
        <GlassSurface style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Info size={18} color={colors.textSecondary} />
            <Text style={[styles.infoLabel, { color: colors.text }]}>{t.settings.version}</Text>
            <Text style={[styles.infoValue, { color: colors.textSecondary }]}>{APP_VERSION}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.settings.guideButton}
            onPress={() => setGuideOpen(true)}
            style={({ pressed }) => [styles.timeRow, { opacity: pressed ? 0.6 : 1 }]}>
            <BookOpen size={18} color={colors.textSecondary} />
            <Text style={[styles.infoLabel, { color: colors.text }]}>{t.settings.guideButton}</Text>
            <ChevronRight size={18} color={colors.textTertiary} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.settings.notifyGuideButton}
            onPress={() => openSetupGuide('notifications')}
            style={({ pressed }) => [styles.timeRow, { opacity: pressed ? 0.6 : 1 }]}>
            <BellRing size={18} color={colors.textSecondary} />
            <Text style={[styles.infoLabel, { color: colors.text }]}>
              {t.settings.notifyGuideButton}
            </Text>
            <ChevronRight size={18} color={colors.textTertiary} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.settings.widgetGuideButton}
            onPress={() => openSetupGuide('widgets')}
            style={({ pressed }) => [styles.timeRow, { opacity: pressed ? 0.6 : 1 }]}>
            <LayoutGrid size={18} color={colors.textSecondary} />
            <Text style={[styles.infoLabel, { color: colors.text }]}>
              {t.settings.widgetGuideButton}
            </Text>
            <ChevronRight size={18} color={colors.textTertiary} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Text style={[styles.infoNote, { color: colors.textSecondary }]}>
            {t.settings.appInfoNote(MAX_SCHEDULED_NOTIFICATIONS)}
          </Text>
          {/* 비공개 릴레이는 Safari만 프록시를 태워 앱에서 감지할 수 없으므로 사용자 안내로 보완.
              쿠팡 연결(한국어)에서만 해당하는 안내라 한국어에서만 보여준다 */}
          {lang === 'ko' ? (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.tipNote, { color: colors.textTertiary }]}>
                {PRIVATE_RELAY_TIP}
              </Text>
            </>
          ) : null}
        </GlassSurface>
      </View>

      {/* ⑥ 약관 및 정책 — 심사·오프라인 대비 인앱 전문 열람 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>
          {t.settings.legalTitle}
        </Text>
        <GlassSurface style={styles.infoCard}>
          {LEGAL_LINK_IDS.map((id) => ({ id, label: t.legal.titles[id] })).map((link, index) => (
            <View key={link.id} style={styles.legalItem}>
              {index > 0 ? (
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={link.label}
                onPress={() => openLegal(link.id)}
                style={({ pressed }) => [styles.timeRow, { opacity: pressed ? 0.6 : 1 }]}>
                {link.id === 'privacy' ? (
                  <ShieldCheck size={18} color={colors.textSecondary} />
                ) : (
                  <FileText size={18} color={colors.textSecondary} />
                )}
                <Text style={[styles.infoLabel, { color: colors.text }]}>{link.label}</Text>
                <ChevronRight size={18} color={colors.textTertiary} />
              </Pressable>
            </View>
          ))}
          {privacyOptionsRequired ? (
            <View style={styles.legalItem}>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.settings.adPrivacyOptions}
                onPress={() => void showPrivacyOptions()}
                style={({ pressed }) => [styles.timeRow, { opacity: pressed ? 0.6 : 1 }]}>
                <ShieldCheck size={18} color={colors.textSecondary} />
                <Text style={[styles.infoLabel, { color: colors.text }]}>
                  {t.settings.adPrivacyOptions}
                </Text>
                <ChevronRight size={18} color={colors.textTertiary} />
              </Pressable>
            </View>
          ) : null}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Text style={[styles.tipNote, { color: colors.textTertiary }]}>
            {t.settings.contact(LEGAL_CONTACT_EMAIL)}
          </Text>
        </GlassSurface>
      </View>
      </View>

      {/* 가이드 다시 보기 — 약관 모달처럼 설정 시트 위에 겹쳐 연다 */}
      <OnboardingModal visible={guideOpen} onClose={() => setGuideOpen(false)} />
      <SetupGuideModal
        visible={setupGuideOpen}
        topic={setupGuide}
        onClose={() => setSetupGuideOpen(false)}
      />
      <LegalDocumentModal
        visible={legalOpen}
        documentId={legalDoc}
        onClose={() => setLegalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    // 그룹 사이 간격 (이전 SheetModal 본문 gap과 동일)
    gap: spacing.xxl,
  },
  column: {
    // 열 안의 그룹 간격 (Compact에서는 두 열이 세로로 쌓이며 root gap이 열 사이를 띄운다)
    gap: spacing.xxl,
  },
  adSlot: {
    // 투명 배경, 유리 카드 없음. 큰 제목·테마 그룹과 분리
    alignItems: 'center',
  },
  group: {
    gap: spacing.sm,
  },
  groupTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    marginLeft: spacing.xs,
  },
  groupDesc: {
    fontSize: fontSize.xs,
    lineHeight: 18,
    marginHorizontal: spacing.xs,
    marginBottom: spacing.xs,
  },
  section: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  sectionDesc: {
    fontSize: fontSize.sm,
    lineHeight: 19,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  textArea: {
    minHeight: 110,
    maxHeight: 200,
    fontSize: fontSize.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  switchHint: {
    fontSize: fontSize.xs,
    lineHeight: 17,
    marginTop: spacing.xxs,
  },
  subOptions: {
    gap: spacing.md,
  },
  disabled: {
    opacity: 0.4,
  },
  subLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.touchTarget,
  },
  guideLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    minHeight: layout.touchTarget,
  },
  guideLinkText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  timeValue: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    fontVariant: ['tabular-nums'],
  },
  infoCard: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  legalItem: {
    gap: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  infoLabel: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  infoValue: {
    fontSize: fontSize.md,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  infoNote: {
    fontSize: fontSize.xs,
    lineHeight: 18,
    paddingBottom: spacing.sm,
  },
  tipNote: {
    fontSize: fontSize.caption,
    lineHeight: 16,
    paddingBottom: spacing.sm,
  },
});
