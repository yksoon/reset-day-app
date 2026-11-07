import { Check, DatabaseBackup, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdBannerPlaceholder, InterstitialAdModal } from '@/components/AdComponents';
import { AffiliateDisclosure } from '@/components/AffiliateDisclosure';
import { BackupModal } from '@/components/BackupModal';
import { Chip } from '@/components/Chip';
import { ConsumableCard } from '@/components/ConsumableCard';
import { ItemFormModal } from '@/components/ItemFormModal';
import { ItemIcon } from '@/components/ItemIcon';
import { CONSUMABLE_PRESETS } from '@/constants/presets';
import {
  cardShadow,
  categoryColors,
  fontSize,
  fontWeight,
  layout,
  motion,
  radius,
  spacing,
  useAppTheme,
} from '@/constants/theme';
import { useToday } from '@/hooks/useToday';
import { useConsumableStore } from '@/store/useConsumableStore';
import {
  CONSUMABLE_CATEGORIES,
  type ConsumableCategory,
  type ConsumableDraft,
  type ConsumableItem,
  type ConsumablePreset,
} from '@/types/consumable';
import { openPurchaseLink } from '@/utils/affiliate';
import { countByUrgency, normalizeName, sortByUrgency } from '@/utils/consumable';import { calcNextReplaceDate, formatDisplayDate } from '@/utils/date';

type CategoryFilter = '전체' | ConsumableCategory;
const FILTERS: CategoryFilter[] = ['전체', ...CONSUMABLE_CATEGORIES];

export default function HomeScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();

  const items = useConsumableStore((state) => state.items);
  const addItem = useConsumableStore((state) => state.addItem);
  const addFromPreset = useConsumableStore((state) => state.addFromPreset);
  const updateItem = useConsumableStore((state) => state.updateItem);
  const removeItem = useConsumableStore((state) => state.removeItem);
  const markReplacedToday = useConsumableStore((state) => state.markReplacedToday);

  const [filter, setFilter] = useState<CategoryFilter>('전체');
  const [formVisible, setFormVisible] = useState(false);
  const [formTarget, setFormTarget] = useState<ConsumableItem | null>(null);
  const [backupVisible, setBackupVisible] = useState(false);
  const [interstitialVisible, setInterstitialVisible] = useState(false);

  const sortedItems = sortByUrgency(items, today);
  const visibleItems =
    filter === '전체' ? sortedItems : sortedItems.filter((item) => item.category === filter);
  const { overdue, urgent } = countByUrgency(items, today);
  const registeredNames = new Set(items.map((item) => normalizeName(item.name)));

  const bottomInset = layout.bannerHeight + insets.bottom;

  // ── 핸들러 ──────────────────────────────────────────────
  const openCreateForm = () => {
    setFormTarget(null);
    setFormVisible(true);
  };

  const openEditForm = (item: ConsumableItem) => {
    setFormTarget(item);
    setFormVisible(true);
  };

  const closeForm = () => setFormVisible(false);

  const handleSubmitForm = async (draft: ConsumableDraft) => {
    if (formTarget) await updateItem(formTarget.id, draft);
    else await addItem(draft);
    setFormVisible(false);
  };

  const handleDelete = async (item: ConsumableItem) => {
    setFormVisible(false);
    await removeItem(item.id);
  };

  const handlePreset = (preset: ConsumablePreset) => {
    if (registeredNames.has(normalizeName(preset.name))) {
      Alert.alert('이미 등록된 품목', `'${preset.name}'은(는) 이미 목록에 있어요.\n하나 더 추가할까요?`, [
        { text: '취소', style: 'cancel' },
        { text: '추가', onPress: () => void addFromPreset(preset) },
      ]);
      return;
    }
    void addFromPreset(preset);
  };

  const handleReplace = (item: ConsumableItem) => {
    const nextDate = calcNextReplaceDate(today, item.cycleDays);
    Alert.alert(
      `${item.name} 교체 완료`,
      `오늘 새것으로 교체했나요?\n다음 교체일은 ${formatDisplayDate(nextDate)}이에요.`,
      [
        { text: '취소', style: 'cancel' },
        {
          text: '교체 완료',
          onPress: async () => {
            const { showInterstitial } = await markReplacedToday(item.id);
            // Alert가 완전히 닫힌 뒤 모달을 띄운다 (iOS 연속 표시 무시 방지)
            if (showInterstitial) {
              setTimeout(() => setInterstitialVisible(true), motion.modalTransitionMs);
            }
          },
        },
      ],
    );
  };

  const handlePurchase = async (item: ConsumableItem) => {
    const opened = await openPurchaseLink(item);
    if (!opened) Alert.alert('링크를 열 수 없어요', '구매 링크 주소를 확인해 주세요.');
  };

  // ── 렌더 조각 ────────────────────────────────────────────
  const summaryText =
    overdue > 0
      ? `교체일이 지난 품목이 ${overdue}개 있어요`
      : urgent > 0
        ? `3일 안에 교체할 품목이 ${urgent}개 있어요`
        : '모든 소모품이 아직 쌩쌩해요 ✨';
  const summaryColor = overdue > 0 ? colors.danger : urgent > 0 ? colors.warning : colors.success;

  const listHeader = (
    <View style={styles.headerArea}>
      <View style={styles.titleBox}>
        <Text style={[styles.appTitle, { color: colors.text }]}>리셋데이</Text>
        <Text style={[styles.appSubtitle, { color: colors.textSecondary }]}>
          잊기 쉬운 소모품, 교체할 때 알려드려요
        </Text>
        {/* 오른쪽 위 구석은 기기에 따라 터치가 앱에 전달되지 않아 왼쪽에 배치한다 */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="백업 및 복원, 알림 테스트"
          onPress={() => setBackupVisible(true)}
          style={({ pressed }) => [
            styles.backupButton,
            { backgroundColor: colors.card, opacity: pressed ? 0.6 : 1 },
          ]}>
          <DatabaseBackup size={16} color={colors.textSecondary} />
          <Text style={[styles.backupButtonText, { color: colors.textSecondary }]}>
            백업 · 복원 · 알림 테스트
          </Text>
        </Pressable>
      </View>

      {items.length > 0 ? (
        <View style={[styles.summaryCard, cardShadow(isDark), { backgroundColor: colors.card }]}>
          <Text style={[styles.summaryCount, { color: colors.textTertiary }]}>
            총 {items.length}개 관리 중
          </Text>
          <Text style={[styles.summaryText, { color: summaryColor }]}>{summaryText}</Text>
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>원터치 추천</Text>
        <Text style={[styles.sectionHint, { color: colors.textTertiary }]}>
          탭하면 오늘 교체한 것으로 바로 등록돼요
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.presetRow}
        style={styles.bleed}>
        {CONSUMABLE_PRESETS.map((preset) => {
          const added = registeredNames.has(normalizeName(preset.name));
          return (
            <Pressable
              key={preset.name}
              accessibilityRole="button"
              accessibilityLabel={`${preset.name} ${preset.cycleDays}일 주기 추가`}
              onPress={() => handlePreset(preset)}
              style={({ pressed }) => [
                styles.presetCard,
                cardShadow(isDark),
                { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
              ]}>
              <ItemIcon iconName={preset.iconName} color={categoryColors[preset.category]} size={36} />
              <Text style={[styles.presetName, { color: colors.text }]} numberOfLines={1}>
                {preset.name}
              </Text>
              <View style={styles.presetMetaRow}>
                {added ? <Check size={12} color={colors.success} strokeWidth={3} /> : null}
                <Text
                  style={[
                    styles.presetMeta,
                    { color: added ? colors.success : colors.textTertiary },
                  ]}>
                  {added ? '등록됨' : `${preset.cycleDays}일`}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {items.length > 0 ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>내 소모품</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
            style={styles.bleed}>
            {FILTERS.map((value) => (
              <Chip
                key={value}
                label={value}
                selected={filter === value}
                onPress={() => setFilter(value)}
              />
            ))}
          </ScrollView>
        </>
      ) : null}
    </View>
  );

  const emptyState = (
    <View style={[styles.empty, { backgroundColor: colors.card }]}>
      <Text style={styles.emptyEmoji}>{items.length === 0 ? '🧺' : '🔍'}</Text>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>
        {items.length === 0 ? '아직 등록된 소모품이 없어요' : '이 카테고리에는 품목이 없어요'}
      </Text>
      <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
        {items.length === 0
          ? '위 추천 품목을 탭하거나\n오른쪽 아래 + 버튼으로 직접 추가해 보세요.'
          : '다른 카테고리를 선택하거나 새 품목을 추가해 보세요.'}
      </Text>
    </View>
  );

  const listFooter = <AffiliateDisclosure style={styles.disclosure} />;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={visibleItems}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ConsumableCard
            item={item}
            today={today}
            onPress={openEditForm}
            onReplace={handleReplace}
            onPurchase={handlePurchase}
          />
        )}
        extraData={today}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={emptyState}
        ListFooterComponent={listFooter}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: layout.fabSize + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="새 소모품 추가"
        onPress={openCreateForm}
        style={({ pressed }) => [
          styles.fab,
          cardShadow(isDark),
          {
            bottom: bottomInset + spacing.lg,
            backgroundColor: colors.primary,
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
        ]}>
        <Plus size={28} color={colors.onPrimary} strokeWidth={2.6} />
      </Pressable>

      <View style={{ paddingBottom: insets.bottom, backgroundColor: colors.adBackground }}>
        <AdBannerPlaceholder />
      </View>

      {/*
        모달은 열 때 마운트 / 닫을 때 언마운트한다.
        iOS(pageSheet)에서 이미 마운트된 Modal의 visible 전환이 반영되지 않는 문제를 피하고,
        한 번에 하나의 네이티브 모달만 존재하도록 보장한다.
      */}
      {formVisible ? (
        <ItemFormModal
          visible
          item={formTarget}
          onClose={closeForm}
          onSubmit={handleSubmitForm}
          onDelete={handleDelete}
        />
      ) : null}
      {backupVisible ? <BackupModal visible onClose={() => setBackupVisible(false)} /> : null}
      {interstitialVisible ? (
        <InterstitialAdModal visible onClose={() => setInterstitialVisible(false)} />
      ) : null}
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.xl,
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },
  headerArea: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  titleBox: {
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  appTitle: {
    fontSize: fontSize.display,
    fontWeight: fontWeight.heavy,
  },
  appSubtitle: {
    fontSize: fontSize.sm,
  },
  backupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: layout.touchTarget,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  backupButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  summaryCard: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.xs,
  },
  summaryCount: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  summaryText: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  sectionHeader: {
    gap: spacing.xxs,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  sectionHint: {
    fontSize: fontSize.xs,
  },
  /** 가로 스크롤이 화면 끝까지 닿도록 리스트 좌우 패딩만큼 확장 */
  bleed: {
    marginHorizontal: -spacing.xl,
  },
  presetRow: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  presetCard: {
    width: 104,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  presetName: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
  presetMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  presetMeta: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  filterRow: {
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  separator: {
    height: spacing.md,
  },
  empty: {
    alignItems: 'center',
    borderRadius: radius.xl,
    paddingVertical: spacing.huge,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyEmoji: {
    fontSize: 40,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  emptyDesc: {
    fontSize: fontSize.sm,
    lineHeight: 20,
    textAlign: 'center',
  },
  disclosure: {
    marginTop: spacing.xxl,
  },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    width: layout.fabSize,
    height: layout.fabSize,
    borderRadius: layout.fabSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
