import * as Linking from 'expo-linking';
import { ExternalLink } from 'lucide-react-native';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LEGAL_DOCUMENTS } from '@/constants/legal.generated';
import { fontSize, fontWeight, radius, spacing, useAppTheme } from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import type { LegalDocumentId, LegalInline } from '@/types/legal';

import { GlassSurface } from './GlassSurface';
import { SheetModal } from './SheetModal';

interface LegalDocumentModalProps {
  visible: boolean;
  /** 보여줄 문서. 닫히는 애니메이션 동안 내용이 바뀌지 않도록 visible과 따로 받는다 */
  documentId: LegalDocumentId;
  onClose: () => void;
}

/**
 * 개인정보처리방침·서비스 이용약관 전문을 오프라인으로 보여주는 인앱 모달.
 * 문서 데이터는 `scripts/build-legal-docs.mjs`가 docs/legal 원본에서 생성한다.
 * 공개 URL이 설정돼 있으면 하단에 '웹에서 보기'를 둔다.
 * 전문은 한국어 원본(정본)만 제공한다 — 다른 언어에서는 제목·버튼만 번역하고 상단에 한국어 정본 안내를 띄운다.
 */
export function LegalDocumentModal({ visible, documentId, onClose }: LegalDocumentModalProps) {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const doc = LEGAL_DOCUMENTS[documentId];

  const renderInlines = (inlines: LegalInline[]) =>
    inlines.map((inline, index) => (
      <Text
        key={index}
        onPress={inline.url ? () => void Linking.openURL(inline.url!) : undefined}
        style={[
          inline.bold && { fontWeight: fontWeight.bold, color: colors.text },
          inline.url && { color: colors.primary, textDecorationLine: 'underline' },
        ]}>
        {inline.text}
      </Text>
    ));

  const footer = doc.publicUrl ? (
    <Pressable
      accessibilityRole="link"
      onPress={() => void Linking.openURL(doc.publicUrl)}
      style={({ pressed }) => [
        styles.webButton,
        { backgroundColor: colors.input, opacity: pressed ? 0.7 : 1 },
      ]}>
      <ExternalLink size={16} color={colors.textSecondary} />
      <Text style={[styles.webButtonText, { color: colors.textSecondary }]}>{t.legal.viewOnWeb}</Text>
    </Pressable>
  ) : undefined;

  return (
    <SheetModal
      visible={visible}
      eyebrow={t.legal.effective(doc.effectiveDate)}
      title={t.legal.titles[documentId]}
      onClose={onClose}
      footer={footer}>
      <GlassSurface style={styles.card}>
        {lang !== 'ko' ? (
          <View style={[styles.note, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.body, { color: colors.text }]}>{t.legal.koreanOnlyNote}</Text>
          </View>
        ) : null}
        {doc.blocks.map((block, index) => (
          <Fragment key={index}>
            {block.type === 'heading' ? (
              <Text
                accessibilityRole="header"
                style={[
                  block.level === 2 ? styles.h2 : styles.h3,
                  { color: colors.text },
                  index === 0 && styles.first,
                ]}>
                {block.text}
              </Text>
            ) : block.type === 'note' ? (
              <View style={[styles.note, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.body, { color: colors.text }]}>
                  {renderInlines(block.inlines)}
                </Text>
              </View>
            ) : block.type === 'bullet' ? (
              <View style={styles.bulletRow}>
                <Text style={[styles.body, { color: colors.textTertiary }]}>•</Text>
                <Text style={[styles.body, styles.flex, { color: colors.textSecondary }]}>
                  {renderInlines(block.inlines)}
                </Text>
              </View>
            ) : (
              <Text style={[styles.body, { color: colors.textSecondary }]}>
                {renderInlines(block.inlines)}
              </Text>
            )}
          </Fragment>
        ))}
      </GlassSurface>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    gap: spacing.sm,
  },
  h2: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    marginTop: spacing.lg,
  },
  h3: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.sm,
  },
  first: {
    marginTop: 0,
  },
  body: {
    fontSize: fontSize.sm,
    lineHeight: 21,
  },
  note: {
    padding: spacing.md,
    borderRadius: radius.md,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingLeft: spacing.xs,
  },
  flex: {
    flex: 1,
  },
  webButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  webButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
});
