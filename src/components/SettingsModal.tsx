import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import {
  Bell,
  ClipboardPaste,
  Copy,
  Info,
  Moon,
  Share2,
  Smartphone,
  Sun,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { fontSize, fontWeight, motion, radius, spacing, useAppTheme } from '@/constants/theme';
import { useConsumableStore } from '@/store/useConsumableStore';
import { useSettingsStore, type ThemeMode } from '@/store/useSettingsStore';
import { parseBackup, serializeBackup } from '@/utils/backup';
import { NOTIFICATION_HOUR } from '@/utils/date';

import { GlassSurface } from './GlassSurface';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';
import { SheetModal } from './SheetModal';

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

const THEME_HINT: Record<ThemeMode, string> = {
  system: '기기의 라이트/다크 모드 설정을 그대로 따라가요.',
  light: '항상 밝은 화면으로 보여드려요.',
  dark: '항상 어두운 화면으로 보여드려요.',
};

/**
 * 설정 모달: ① 화면 테마 ② 데이터 백업 및 복원 ③ 앱 정보
 * 백업/복원은 아이폰 ↔ 갤럭시처럼 OS 백업이 동작하지 않는 기기 변경을 위한 1초 JSON 백업.
 */
export function SettingsModal({ visible, onClose }: SettingsModalProps) {
  const { colors } = useAppTheme();
  const items = useConsumableStore((state) => state.items);
  const importItems = useConsumableStore((state) => state.importItems);
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);

  const [importText, setImportText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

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

      {/* ② 데이터 백업 및 복원 */}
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

      {/* ③ 앱 정보 */}
      <View style={styles.group}>
        <Text style={[styles.groupTitle, { color: colors.textTertiary }]}>앱 정보</Text>
        <GlassSurface style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Info size={18} color={colors.textSecondary} />
            <Text style={[styles.infoLabel, { color: colors.text }]}>버전</Text>
            <Text style={[styles.infoValue, { color: colors.textSecondary }]}>{APP_VERSION}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.infoRow}>
            <Bell size={18} color={colors.textSecondary} />
            <Text style={[styles.infoLabel, { color: colors.text }]}>알림</Text>
            <Text style={[styles.infoValue, { color: colors.textSecondary }]}>
              교체일 오전 {NOTIFICATION_HOUR}시
            </Text>
          </View>
          <Text style={[styles.infoNote, { color: colors.textSecondary }]}>
            리셋데이는 서버 없이 기기 안에서만 동작해요. 알림은 이 기기에 직접 예약되는 로컬
            알림이라 인터넷이 없어도 울리지만, 기기 설정에서 알림을 꺼두면 받을 수 없어요. 앱을
            다시 열면 모든 품목의 알림이 자동으로 다시 예약돼요.
          </Text>
        </GlassSurface>
      </View>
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
  infoCard: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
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
});
