import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ModalProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  fontSize,
  fontWeight,
  glass,
  layout,
  radius,
  spacing,
  useAppTheme,
} from '@/constants/theme';
import { useI18n } from '@/i18n/useI18n';
import { useResponsiveLayout } from '@/utils/useResponsiveLayout';

import { AmbientBackground } from './AmbientBackground';
import { GlassSurface } from './GlassSurface';

interface SheetModalProps {
  visible: boolean;
  title: string;
  /** 타이틀 위 작은 서브라벨 (예: '소모품 수정') */
  eyebrow?: string;
  /** 타이틀 왼쪽 아이콘 (예: 수정 중인 품목 아이콘) */
  titleIcon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** 스크롤 영역 아래 고정되는 하단 영역 (저장 버튼 등) */
  footer?: ReactNode;
}

/** iOS Modal은 기본값이 세로 전용이라, 회전·리사이즈를 막지 않도록 명시한다 */
export const MODAL_ORIENTATIONS: ModalProps['supportedOrientations'] = [
  'portrait',
  'portrait-upside-down',
  'landscape',
  'landscape-left',
  'landscape-right',
];

/**
 * 추가/수정·백업 모달 공용 레이아웃.
 *
 * 폴더블 원칙: 접고 펼 때 Modal을 다시 만들지 않는다 (입력 중인 폼·포커스·스크롤 유지).
 * 플랫폼별로 트리를 하나로 고정하고 스타일만 바꾼다.
 *
 * - iOS: 항상 시스템 pageSheet. 넓은 화면에서는 OS가 카드 크기로 줄이고,
 *        iPhone Duo 부분 접힘에서는 시트를 힌지 한쪽으로 옮겨 준다.
 *        내부 여백은 네이티브 SafeAreaView(4방향)로 레일·홈 인디케이터를 피한다.
 * - Android: 투명 Modal 하나. Compact에서는 전체 화면 유리 시트,
 *        Expanded(폴드 펼침)에서는 힌지를 피해 한쪽 절반에 놓인 카드형 다이얼로그.
 */
export function SheetModal({
  visible,
  title,
  eyebrow,
  titleIcon,
  onClose,
  children,
  footer,
}: SheetModalProps) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const { isExpanded, insets, dialog } = useResponsiveLayout();

  // 닫기 버튼은 왼쪽 위 (iOS 시트 표준). 오른쪽 위 구석은 기기에 따라 터치가 앱에 전달되지 않는다.
  const header = (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.common.close}
        onPress={onClose}
        style={({ pressed }) => [
          styles.closeButton,
          { backgroundColor: colors.input, opacity: pressed ? 0.6 : 1 },
        ]}>
        <X size={20} color={colors.textSecondary} />
      </Pressable>
      {titleIcon}
      <View style={styles.titleBox}>
        {eyebrow ? (
          <Text style={[styles.eyebrow, { color: colors.textTertiary }]} numberOfLines={1}>
            {eyebrow}
          </Text>
        ) : null}
        {/* 긴 품목명은 한 줄 말줄임 */}
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
          numberOfLines={1}
          ellipsizeMode="tail">
          {title}
        </Text>
      </View>
    </View>
  );

  const asCard = Platform.OS === 'android' && isExpanded;

  const body = (
    <ScrollView
      style={asCard ? styles.cardScroll : styles.flex}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      {children}
    </ScrollView>
  );

  const footerView = footer ? (
    <View style={[styles.footer, { borderTopColor: colors.border }]}>{footer}</View>
  ) : null;

  if (Platform.OS === 'ios') {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onClose}
        supportedOrientations={MODAL_ORIENTATIONS}>
        <View style={styles.flex}>
          <AmbientBackground />
          <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.flex}>
            <KeyboardAvoidingView style={styles.flex} behavior="padding">
              {header}
              {body}
              {footerView}
            </KeyboardAvoidingView>
          </SafeAreaView>
        </View>
      </Modal>
    );
  }

  // Android: 단일 트리 — Compact/Expanded 전환 시 스타일만 바뀐다
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      supportedOrientations={MODAL_ORIENTATIONS}>
      {/* statusBarTranslucent / navigationBarTranslucent는 넘기지 않는다 — targetSdk 36에서는
          RN이 edge-to-edge를 강제하므로(isEdgeToEdgeFeatureFlagOn) 두 값이 항상 true로 동작한다. */}
      <View style={[styles.flex, { backgroundColor: asCard ? colors.overlay : 'transparent' }]}>
        {asCard ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.common.close}
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <AmbientBackground />
        )}
        <KeyboardAvoidingView
          behavior="height"
          style={[
            styles.flex,
            styles.passThrough,
            asCard && [styles.cardPositioner, { paddingLeft: dialog.left }],
          ]}>
          <GlassSurface
            variant="thick"
            intensity={glass.modal}
            radius={asCard ? radius.xxl : 0}
            shadow={asCard}
            style={
              asCard
                ? { width: dialog.width, maxHeight: dialog.maxHeight }
                : [
                    styles.flex,
                    {
                      paddingTop: insets.top,
                      paddingBottom: insets.bottom,
                      paddingLeft: insets.left,
                      paddingRight: insets.right,
                    },
                  ]
            }>
            {header}
            {body}
            {footerView}
          </GlassSurface>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  passThrough: {
    pointerEvents: 'box-none',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  titleBox: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  closeButton: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    borderRadius: layout.touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.xxl,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  // ── Android Expanded: 힌지를 피한 카드형 다이얼로그 ──
  cardPositioner: {
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  cardScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
});
