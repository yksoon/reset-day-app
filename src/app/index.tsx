import { Check, DatabaseBackup, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AdBannerPlaceholder, InterstitialAdModal } from '@/components/AdComponents';
import { AffiliateDisclosure } from '@/components/AffiliateDisclosure';
import { AmbientBackground } from '@/components/AmbientBackground';
import { BackupModal } from '@/components/BackupModal';
import { Chip } from '@/components/Chip';
import { ConsumableCard } from '@/components/ConsumableCard';
import { GlassSurface } from '@/components/GlassSurface';
import { ItemFormModal } from '@/components/ItemFormModal';
import { ItemIcon } from '@/components/ItemIcon';
import { StatusBarBlur } from '@/components/StatusBarBlur';
import { CONSUMABLE_PRESETS } from '@/constants/presets';
import {
  categoryColors,
  fontSize,
  fontWeight,
  glass,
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
import { countByUrgency, normalizeName, sortByUrgency } from '@/utils/consumable';
import { calcNextReplaceDate, formatDisplayDate } from '@/utils/date';
import { useResponsiveLayout } from '@/utils/useResponsiveLayout';

type CategoryFilter = '전체' | ConsumableCategory;
const FILTERS: CategoryFilter[] = ['전체', ...CONSUMABLE_CATEGORIES];

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const today = useToday();
  // 4방향 안전 영역 + 창 폭 기반 레이아웃 (iPhone Duo 세로 레일·폴드 대응)
  const { width, insets, columns, columnGap, itemWidth, paddingLeft, paddingRight, floatingRight } =
    useResponsiveLayout();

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

  // 2열 그리드를 numColumns 대신 "행 단위 데이터"로 만든다.
  // numColumns는 런타임에 바꿀 수 없어 리스트를 다시 만들어야 하고(스크롤 위치 초기화),
  // 행 단위로 묶으면 접고 펼 때도 같은 FlatList가 유지된다.
  const rows: ConsumableItem[][] = [];
  for (let index = 0; index < visibleItems.length; index += columns) {
    rows.push(visibleItems.slice(index, index + columns));
  }

  // 플로팅 배너 필: 홈 인디케이터 위로 살짝 띄우고, 좌우 레일을 피해 가운데 정렬 (넓은 화면에서는 최대 폭 제한)
  const bannerBottom = insets.bottom + layout.bannerFloatGap;
  const bannerAvailable = width - insets.left - insets.right - spacing.md * 2;
  const bannerWidth = Math.min(layout.bannerMaxWidth, bannerAvailable);
  const bannerLeft = insets.left + spacing.md + (bannerAvailable - bannerWidth) / 2;
  // FAB은 배너 필 위에
  const fabBottom = bannerBottom + layout.bannerHeight + spacing.md;
  // 마지막 카드가 배너·FAB에 가려지지 않도록 리스트 하단 여백 (insets.bottom 제외분)
  const listBottomSpace = fabBottom - insets.bottom + layout.fabSize + spacing.md;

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

  const stats = [
    { label: '관리 중', value: items.length, color: colors.primary },
    { label: '3일 이내', value: urgent, color: colors.warning },
    { label: '교체 지남', value: overdue, color: colors.danger },
  ];

  /**
   * 가로 스크롤(추천·필터)은 화면 끝까지 확장하되, 첫/마지막 항목은 레일·여백을 피하도록
   * 자체 시작/끝 패딩을 준다 (가이드: 전폭 캐러셀은 자체 끝 패딩 필요).
   */
  const bleedStyle = { marginLeft: -paddingLeft, marginRight: -paddingRight };
  const bleedContent = { paddingLeft, paddingRight };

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
          accessibilityLabel="백업 및 복원"
          onPress={() => setBackupVisible(true)}
          style={styles.backupPressable}>
          {({ pressed }) => (
            <GlassSurface
              intensity={glass.chip}
              radius={radius.pill}
              pressed={pressed}
              shadow={false}
              style={styles.backupButton}>
              <DatabaseBackup size={16} color={colors.textSecondary} />
              <Text style={[styles.backupButtonText, { color: colors.textSecondary }]}>
                백업 · 복원
              </Text>
            </GlassSurface>
          )}
        </Pressable>
      </View>

      {items.length > 0 ? (
        <GlassSurface style={styles.summaryCard}>
          <Text style={[styles.summaryLabel, { color: colors.textTertiary }]}>오늘의 리셋 현황</Text>
          <Text style={[styles.summaryText, { color: summaryColor }]}>{summaryText}</Text>
          <View style={styles.statRow}>
            {stats.map((stat) => (
              <GlassSurface
                key={stat.label}
                intensity={glass.chip}
                radius={radius.lg}
                shadow={false}
                style={styles.statPill}>
                <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
              </GlassSurface>
            ))}
          </View>
        </GlassSurface>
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
        contentContainerStyle={[styles.presetRow, bleedContent]}
        style={bleedStyle}>
        {CONSUMABLE_PRESETS.map((preset) => {
          const added = registeredNames.has(normalizeName(preset.name));
          return (
            <Pressable
              key={preset.name}
              accessibilityRole="button"
              accessibilityLabel={`${preset.name} ${preset.cycleDays}일 주기 추가`}
              onPress={() => handlePreset(preset)}>
              {({ pressed }) => (
                <GlassSurface
                  pressed={pressed}
                  radius={radius.lg}
                  intensity={glass.chip}
                  style={styles.presetCard}>
                  <ItemIcon
                    iconName={preset.iconName}
                    color={categoryColors[preset.category]}
                    size={36}
                  />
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
                </GlassSurface>
              )}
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
            contentContainerStyle={[styles.filterRow, bleedContent]}
            style={bleedStyle}>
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
    <GlassSurface style={styles.empty}>
      <Text style={styles.emptyEmoji}>{items.length === 0 ? '🧺' : '🔍'}</Text>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>
        {items.length === 0 ? '아직 등록된 소모품이 없어요' : '이 카테고리에는 품목이 없어요'}
      </Text>
      <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
        {items.length === 0
          ? '위 추천 품목을 탭하거나\n오른쪽 아래 + 버튼으로 직접 추가해 보세요.'
          : '다른 카테고리를 선택하거나 새 품목을 추가해 보세요.'}
      </Text>
    </GlassSurface>
  );

  const listFooter = <AffiliateDisclosure style={styles.disclosure} />;

  return (
    <View style={styles.root}>
      {/* 배경은 레일·상태바 아래까지 깔고, 안전 영역은 콘텐츠 컨테이너에만 적용한다 */}
      <AmbientBackground />
      <FlatList
        // 단일 FlatList를 유지 → 폴드 접힘/펼침·Split View 리사이즈에도 스크롤 위치 보존
        data={rows}
        keyExtractor={(row) => row[0].id}
        renderItem={({ item: row }) => (
          <View style={[styles.gridRow, { gap: columnGap }]}>
            {row.map((item) => (
              <View key={item.id} style={{ width: itemWidth }}>
                <ConsumableCard
                  item={item}
                  today={today}
                  onPress={openEditForm}
                  onReplace={handleReplace}
                  onPurchase={handlePurchase}
                />
              </View>
            ))}
          </View>
        )}
        extraData={`${today}-${columns}-${itemWidth}`}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={emptyState}
        ListFooterComponent={listFooter}
        ItemSeparatorComponent={Separator}
        // Edge-to-Edge: 리스트는 화면 맨 위(상태바 뒤)~맨 아래까지 전체에 깔리고,
        // 여백은 콘텐츠 컨테이너에서만 확보한다 (스크롤 영역을 잘라먹지 않음)
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingLeft,
          paddingRight,
          // 플로팅 배너 필 + FAB 아래로 마지막 카드가 가려지지 않도록
          paddingBottom: insets.bottom + listBottomSpace,
        }}
        scrollIndicatorInsets={{ top: insets.top, bottom: insets.bottom + layout.bannerHeight }}
        showsVerticalScrollIndicator={false}
      />

      {/* 상태바 뒤 소프트 블러 (경계선 없음, 세로 레일 모드에서는 top=0이라 렌더링 안 함) */}
      <StatusBarBlur height={insets.top} />

      {/* 브랜드 컬러 리퀴드 글래스 FAB — 가이드: right는 insets.right + 여백 (floatingRight) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="새 소모품 추가"
        onPress={openCreateForm}
        style={({ pressed }) => [
          styles.fab,
          { right: floatingRight, bottom: fabBottom, transform: [{ scale: pressed ? 0.94 : 1 }] },
        ]}>
        <GlassSurface
          radius={layout.fabSize / 2}
          intensity={glass.chip}
          tintColor={colors.glassTint}
          style={styles.fabSurface}>
          <Plus size={28} color={colors.onPrimary} strokeWidth={2.6} />
        </GlassSurface>
      </Pressable>

      {/* 하단 배너: 전폭 띠 대신 하단에 떠 있는 리퀴드 글래스 필. 홈 인디케이터·좌우 레일을 피한다 */}
      <GlassSurface
        radius={radius.xl}
        style={[
          styles.bannerPill,
          { bottom: bannerBottom, left: bannerLeft, width: bannerWidth },
        ]}>
        <AdBannerPlaceholder />
      </GlassSurface>

      {/*
        모달은 열 때 마운트 / 닫을 때 언마운트한다.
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
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  gridRow: {
    flexDirection: 'row',
  },
  bannerPill: {
    position: 'absolute',
  },
  fabSurface: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    letterSpacing: -0.5,
  },
  appSubtitle: {
    fontSize: fontSize.sm,
  },
  backupPressable: {
    marginTop: spacing.sm,
  },
  backupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: layout.touchTarget,
    paddingHorizontal: spacing.lg,
  },
  backupButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  summaryCard: {
    padding: spacing.xl,
    gap: spacing.sm,
  },
  summaryLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  summaryText: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  statPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    gap: spacing.xxs,
  },
  statValue: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.heavy,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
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
  presetRow: {
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  presetCard: {
    width: 108,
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
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  separator: {
    height: spacing.lg,
  },
  empty: {
    alignItems: 'center',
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
    width: layout.fabSize,
    height: layout.fabSize,
  },
});
