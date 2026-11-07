import * as Clipboard from 'expo-clipboard';
import { ClipboardPaste, Copy, Share2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { fontSize, fontWeight, motion, radius, spacing, useAppTheme } from '@/constants/theme';
import { useConsumableStore } from '@/store/useConsumableStore';
import { parseBackup, serializeBackup } from '@/utils/backup';

import { GlassSurface } from './GlassSurface';
import { SheetModal } from './SheetModal';

interface BackupModalProps {
  visible: boolean;
  onClose: () => void;
}

/** 1초 JSON 수동 백업/복원 (아이폰 ↔ 갤럭시 교차 기기 변경 대비) */
export function BackupModal({ visible, onClose }: BackupModalProps) {
  const { colors } = useAppTheme();
  const items = useConsumableStore((state) => state.items);
  const importItems = useConsumableStore((state) => state.importItems);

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

  return (
    <SheetModal visible={visible} title="백업 · 복원" onClose={onClose}>
      <Text style={[styles.intro, { color: colors.textSecondary }]}>
        같은 OS로 기기를 바꾸면 iCloud / Google 백업으로 자동 복원돼요.{'\n'}
        아이폰 ↔ 갤럭시처럼 OS가 바뀔 때는 아래 백업 코드를 이용하세요.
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
            disabled={restoring || !importText.trim()}
            onPress={handleImport}
            style={({ pressed }) => [
              styles.button,
              styles.flex,
              {
                backgroundColor: colors.primary,
                opacity: restoring || !importText.trim() ? 0.4 : pressed ? 0.75 : 1,
              },
            ]}>
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
              {restoring ? '복원 중…' : '복원하기'}
            </Text>
          </Pressable>
        </View>
      </GlassSurface>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontSize: fontSize.sm,
    lineHeight: 20,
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
});
