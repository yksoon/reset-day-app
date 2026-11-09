import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Clock,
  Copy,
  FileText,
  Info,
  Moon,
  Share2,
  ShieldCheck,
  Smartphone,
  Sun,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { LEGAL_CONTACT_EMAIL, LEGAL_DOCUMENTS } from '@/constants/legal.generated';
import {
  fontSize,
  fontWeight,
  layout,
  motion,
  radius,
  spacing,
  useAppTheme,
} from '@/constants/theme';
import { useConsumableStore } from '@/store/useConsumableStore';
import { useSettingsStore, type ThemeMode } from '@/store/useSettingsStore';
import type { LegalDocumentId } from '@/types/legal';
import { PRIVATE_RELAY_TIP } from '@/utils/affiliate';
import { parseBackup, serializeBackup } from '@/utils/backup';
import { formatTimeOfDay } from '@/utils/date';
import {
  MAX_SCHEDULED_NOTIFICATIONS,
  NOTIFY_DAY_LABELS,
  NOTIFY_DAY_OPTIONS,
  requestNotificationPermission,
  type NotifyDaysBefore,
} from '@/utils/notifications';

import { Chip } from './Chip';
import { GlassSurface } from './GlassSurface';
import { LegalDocumentModal } from './LegalDocumentModal';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';
import { SheetModal } from './SheetModal';
import { TimePicker } from './TimePicker';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

const THEME_OPTIONS: readonly SegmentOption<ThemeMode>[] = [
  { value: 'system', label: '시스템', icon: (color) => <Smartphone size={15} color={color} /> },
  { value: 'light', label: '라이트', icon: (color) => <Sun size={15} color={color} /> },
  { value: 'dark', label: '다크', icon: (color) => <Moon size={15} color={color} /> },
];

const LEGAL_LINKS: readonly { id: LegalDocumentId; label: string }[] = [
  { id: 'terms', label: LEGAL_DOCUMENTS.terms.title },
  { id: 'privacy', label: LEGAL_DOCUMENTS.privacy.title },
];

const THEME_HINT: Record<ThemeMode, string> = {
  system: '기기의 라이트/다크 모드 설정을 그대로 따라가요.',
  light: '항상 밝은 화면으로 보여드려요.',
  dark: '항상 어두운 화면으로 보여드려요.',
};

/**
 * 설정 모달: ① 화면 테마 ② 푸시 알림 설정 ③ 데이터 백업 및 복원 ④ 앱 정보 ⑤ 약관 및 정책
 * 백업/복원은 아이폰 ↔ 갤럭시처럼 OS 백업이 동작하지 않는 기기 변경을 위한 1초 JSON 백업.
 * 알림 설정을 바꾸면 루트 레이아웃의 구독이 전체 품목 알림을 즉시 재예약한다.
 */
export function SettingsModal({ visible, onClose }: SettingsModalProps) {
  const { colors } = useAppTheme();
  const items = useConsumableStore((state) => state.items);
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

  const [importText, setImportText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [dayHint, setDayHint] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocumentId>('terms');
  const [legalOpen, setLegalOpen] = useState(false);

  const openLegal = (id: LegalDocumentId) => {
    setLegalDoc(id);
    setLegalOpen(true);
  };

  const notifySummary = notifyDaysBefore.map((day) => NOTIFY_DAY_LABELS[day]).join(' · ');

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
      Alert.alert(
        '알림 권한이 꺼져 있어요',
        '기기 설정에서 리셋데이 알림을 허용해야 교체 알림을 받을 수 있어요.',
        [
          { text: '나중에', style: 'cancel' },
          { text: '설정 열기', onPress: () => void Linking.openSettings() },
        ],
      );
    }
  };

  const handleToggleDay = (day: NotifyDaysBefore) => {
    const toggled = toggleNotifyDay(day);
    setDayHint(
      toggled
        ? null
        : '알림 시점은 최소 1개를 선택해야 해요. 알림을 모두 끄려면 위 스위치를 꺼주세요.',
    );
  };

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(serializeBackup(items));
      Alert.alert('복사 완료', '백업 코드가 클립보드에 복사됐어요.\n메모장이나 메신저에 붙여넣어 보관하세요.');
    } catch {
      Alert.alert('복사 실패', '클립보드에 복사하지 못했어요. 공유하기를 이용해 주세요.');
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({ message: serializeBackup(items), title: '리셋데이 백업' });
    } catch {
      Alert.alert('공유 실패', '공유 창을 열지 못했어요.');
    }
  };

  const handlePaste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (!text) {
        setError('클립보드가 비어 있어요.');
        return;
      }
      setImportText(text);
      setError(null);
    } catch {
      setError('클립보드를 읽지 못했어요. 직접 붙여넣어 주세요.');
    }
  };

  const restore = async (nextItems: Parameters<typeof importItems>[0]) => {
    setRestoring(true);
    try {
      await importItems(nextItems);
      setImportText('');
      onClose();
      // 모달이 닫힌 뒤 Alert 표시 (닫히는 모달 위에 띄우면 iOS에서 사라질 수 있음)
      setTimeout(
        () => Alert.alert('복원 완료', `${nextItems.length}개 품목을 불러오고 알림을 다시 예약했어요.`),
        motion.modalTransitionMs,
      );
    } catch {
      Alert.alert('복원 실패', '데이터를 불러오는 중 문제가 생겼어요. 다시 시도해 주세요.');
    } finally {
      setRestoring(false);
    }
  };

  const handleImport = () => {
    const result = parseBackup(importText);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    Alert.alert(
      '데이터 복원',
      `현재 ${items.length}개 품목이 백업의 ${result.items.length}개 품목으로 교체돼요.\n계속할까요?`,
      [
        { text: '취소', style: 'cancel' },
        { text: '복원하기', style: 'destructive', onPress: () => void restore(result.items) },
      ],
    );
  };

  const canImport = !restoring && Boolean(importText.trim());

  return (
    <SheetModal visible={visible} title="설정" onClose={onClose}>
      {/* ① 화면 테마 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>화면 테마</Text>
        <GlassSurface style={styles.section}>
          <SegmentedControl
            accessibilityLabel="화면 테마"
            options={THEME_OPTIONS}
            value={themeMode}
            onChange={setThemeMode}
          />
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            {THEME_HINT[themeMode]}
          </Text>
        </GlassSurface>
      </View>

      {/* ② 푸시 알림 설정 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>푸시 알림 설정</Text>
        <GlassSurface style={styles.section}>
          <View style={styles.switchRow}>
            <Bell size={18} color={colors.textSecondary} />
            <View style={styles.flex}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>알림 받기</Text>
              <Text style={[styles.switchHint, { color: colors.textTertiary }]}>
                {notificationsEnabled
                  ? `${notifySummary} · ${formatTimeOfDay(notifyHour, notifyMinute)}`
                  : '모든 교체 알림이 꺼져 있어요'}
              </Text>
            </View>
            <Switch
              accessibilityLabel="알림 받기"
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
              알림 시점 <Text style={{ color: colors.textTertiary }}>(복수 선택)</Text>
            </Text>
            <View style={styles.chipRow}>
              {NOTIFY_DAY_OPTIONS.map((day) => (
                <Chip
                  key={day}
                  label={NOTIFY_DAY_LABELS[day]}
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
              accessibilityLabel={`알림 시간 ${formatTimeOfDay(notifyHour, notifyMinute)}`}
              accessibilityState={{ expanded: timePickerOpen }}
              onPress={() => setTimePickerOpen((open) => !open)}
              style={({ pressed }) => [styles.timeRow, { opacity: pressed ? 0.6 : 1 }]}>
              <Clock size={18} color={colors.textSecondary} />
              <Text style={[styles.infoLabel, { color: colors.text }]}>알림 시간</Text>
              <Text style={[styles.timeValue, { color: colors.primary }]}>
                {formatTimeOfDay(notifyHour, notifyMinute)}
              </Text>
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
        </GlassSurface>
      </View>

      {/* ③ 데이터 백업 및 복원 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>데이터 백업 및 복원</Text>
        <Text style={[styles.groupDesc, { color: colors.textSecondary }]}>
          같은 OS로 기기를 바꾸면 iCloud / Google 백업으로 자동 복원돼요. 아이폰 ↔ 갤럭시처럼
          OS가 바뀔 때는 아래 백업 코드를 이용하세요.
        </Text>

        <GlassSurface style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>내보내기</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            등록된 {items.length}개 품목을 백업 코드(JSON)로 만들어요.
          </Text>
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              onPress={handleCopy}
              style={({ pressed }) => [
                styles.button,
                styles.flex,
                { backgroundColor: colors.primary, opacity: pressed ? 0.75 : 1 },
              ]}>
              <Copy size={16} color={colors.onPrimary} />
              <Text style={[styles.buttonText, { color: colors.onPrimary }]}>복사하기</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleShare}
              style={({ pressed }) => [
                styles.button,
                styles.flex,
                { backgroundColor: colors.primarySoft, opacity: pressed ? 0.75 : 1 },
              ]}>
              <Share2 size={16} color={colors.primary} />
              <Text style={[styles.buttonText, { color: colors.primary }]}>공유하기</Text>
            </Pressable>
          </View>
        </GlassSurface>

        <GlassSurface style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>가져오기</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            백업 코드를 붙여넣으면 품목을 복원하고 알림을 다시 예약해요.
          </Text>
          <TextInput
            value={importText}
            onChangeText={(text) => {
              setImportText(text);
              if (error) setError(null);
            }}
            placeholder='{"app":"reset-day", ...}'
            placeholderTextColor={colors.textTertiary}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            textAlignVertical="top"
            style={[styles.textArea, { backgroundColor: colors.input, color: colors.text }]}
          />
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              onPress={handlePaste}
              style={({ pressed }) => [
                styles.button,
                styles.flex,
                { backgroundColor: colors.input, opacity: pressed ? 0.75 : 1 },
              ]}>
              <ClipboardPaste size={16} color={colors.textSecondary} />
              <Text style={[styles.buttonText, { color: colors.textSecondary }]}>붙여넣기</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!canImport}
              onPress={handleImport}
              style={({ pressed }) => [
                styles.button,
                styles.flex,
                {
                  backgroundColor: colors.primary,
                  opacity: !canImport ? 0.4 : pressed ? 0.75 : 1,
                },
              ]}>
              <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
                {restoring ? '복원 중…' : '복원하기'}
              </Text>
            </Pressable>
          </View>
        </GlassSurface>
      </View>

      {/* ④ 앱 정보 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>앱 정보</Text>
        <GlassSurface style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Info size={18} color={colors.textSecondary} />
            <Text style={[styles.infoLabel, { color: colors.text }]}>버전</Text>
            <Text style={[styles.infoValue, { color: colors.textSecondary }]}>{APP_VERSION}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Text style={[styles.infoNote, { color: colors.textSecondary }]}>
            리셋데이는 서버 없이 기기 안에서만 동작해요. 알림은 이 기기에 직접 예약되는 로컬
            알림이라 인터넷이 없어도 울리지만, 기기 설정에서 알림을 꺼두면 받을 수 없어요. 앱을
            다시 열면 모든 품목의 알림이 자동으로 다시 예약돼요. 기기 제한 때문에 가장 가까운
            알림부터 최대 {MAX_SCHEDULED_NOTIFICATIONS}개까지 미리 예약해 두고, 나머지는 앱을 열 때
            이어서 예약해요.
          </Text>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          {/* 비공개 릴레이는 Safari만 프록시를 태워 앱에서 감지할 수 없으므로 사용자 안내로 보완 */}
          <Text style={[styles.tipNote, { color: colors.textTertiary }]}>{PRIVATE_RELAY_TIP}</Text>
        </GlassSurface>
      </View>

      {/* ⑤ 약관 및 정책 — 심사·오프라인 대비 인앱 전문 열람 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>약관 및 정책</Text>
        <GlassSurface style={styles.infoCard}>
          {LEGAL_LINKS.map((link, index) => (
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
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Text style={[styles.tipNote, { color: colors.textTertiary }]}>
            문의 {LEGAL_CONTACT_EMAIL}
          </Text>
        </GlassSurface>
      </View>

      <LegalDocumentModal
        visible={legalOpen}
        documentId={legalDoc}
        onClose={() => setLegalOpen(false)}
      />
    </SheetModal>
  );
}

const styles = StyleSheet.create({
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
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  buttonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  textArea: {
    minHeight: 110,
    maxHeight: 200,
    fontSize: fontSize.xs,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  error: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    lineHeight: 19,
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
