import { Check, Plus, Settings } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AdBannerPlaceholder, InterstitialAdModal } from '@/components/AdComponents';
import { AffiliateDisclosure } from '@/components/AffiliateDisclosure';
import { AmbientBackground } from '@/components/AmbientBackground';
import { Chip } from '@/components/Chip';
import { ConsumableCard } from '@/components/ConsumableCard';
import { GlassSurface } from '@/components/GlassSurface';
import { ItemFormModal } from '@/components/ItemFormModal';
import { ItemIcon } from '@/components/ItemIcon';
import { LiquidGlassButton } from '@/components/LiquidGlassButton';
import { SettingsModal } from '@/components/SettingsModal';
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
import {
  countByCategory,
  countByUrgency,
  normalizeName,
  sortByUrgency,
} from '@/utils/consumable';
import { calcNextReplaceDate, formatDisplayDate } from '@/utils/date';
import { useResponsiveLayout } from '@/utils/useResponsiveLayout';

type CategoryFilter = '전체' | ConsumableCategory;
const FILTERS: CategoryFilter[] = ['전체', ...CONSUMABLE_CATEGORIES];
/** 상단 안전 영역이 0으로 보고되는 경우(일부 환경)에도 확보할 최소 상단 여백 */
const MIN_TOP_INSET = 20;
/** 설정 버튼 터치 인식 확장 영역 */
const SETTINGS_HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const today = useToday();
  // 4방향 안전 영역 + 창 폭 기반 레이아웃 (iPhone Duo 세로 레일·폴드 대응)
  const { insets, columns, columnGap, itemWidth, paddingLeft, paddingRight, floatingRight } =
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
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [interstitialVisible, setInterstitialVisible] = useState(false);

  const sortedItems = sortByUrgency(items, today);
  const visibleItems =
    filter === '전체' ? sortedItems : sortedItems.filter((item) => item.category === filter);
  const { overdue, urgent } = countByUrgency(items, today);
  const categoryCounts = countByCategory(items);
  const registeredNames = new Set(items.map((item) => normalizeName(item.name)));

  // 2열 그리드를 numColumns 대신 "행 단위 데이터"로 만든다.
  // numColumns는 런타임에 바꿀 수 없어 리스트를 다시 만들어야 하고(스크롤 위치 초기화),
  // 행 단위로 묶으면 접고 펼 때도 같은 FlatList가 유지된다.
  const rows: ConsumableItem[][] = [];
  for (let index = 0; index < visibleItems.length; index += columns) {
    rows.push(visibleItems.slice(index, index + columns));
  }

  // 상단 여백: 상태바·다이나믹 아일랜드·Expo Go 오버레이와 겹치지 않도록 최소 20pt를 보장한 뒤 여유를 더한다
  const listTopSpace = Math.max(insets.top, MIN_TOP_INSET) + spacing.lg;
  // 배너는 화면 맨 아래에 고정된 영역(리스트 바깥)이므로, 리스트는 FAB만 피하면 된다
  const fabBottom = spacing.lg;
  const listBottomSpace = fabBottom + layout.fabSize + spacing.lg;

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
      <View style={styles.titleRow}>
        <View style={styles.titleBox}>
          <Text style={[styles.appTitle, { color: colors.text }]}>리셋데이</Text>
          <Text style={[styles.appSubtitle, { color: colors.textSecondary }]}>
            잊기 쉬운 소모품, 교체할 때 알려드려요
          </Text>
        </View>
        {/*
          설정: 애플 순정 앱 스타일 투명 유리 원형 버튼.
          화면 구석에 고정하지 않고 타이틀 행(스크롤 콘텐츠) 안에 두며, 타이틀·부제 블록 세로 가운데에
          맞춰 안전 영역 상단에서 충분히 떨어뜨린다 (오른쪽 위 구석 터치 미전달 이슈 회피).
        */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="설정"
          hitSlop={SETTINGS_HIT_SLOP}
          onPress={() => setSettingsVisible(true)}>
          {({ pressed }) => (
            <GlassSurface
              variant="clear"
              radius={radius.pill}
              pressed={pressed}
              style={styles.settingsButton}>
              <Settings size={20} color={colors.onGlass} strokeWidth={2.1} />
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
              // 카드 안의 보조 박스: iOS 순정 그룹 셀처럼 아주 옅은 시스템 필
              <View key={stat.label} style={[styles.statPill, { backgroundColor: colors.input }]}>
                <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
              </View>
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
                count={value === '전체' ? items.length : categoryCounts[value]}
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
      {/* 배경은 레일·상태바 아래까지 깔고(pointerEvents="none"), 안전 영역은 콘텐츠 컨테이너에만 적용한다 */}
      <AmbientBackground />
      {/* 콘텐츠 영역: 하단 광고 영역을 제외한 나머지 전체 */}
      <View style={styles.content}>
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
          // Edge-to-Edge: 리스트는 콘텐츠 영역 맨 위(상태바 뒤)부터 깔리고,
          // 여백은 콘텐츠 컨테이너에서만 확보한다 (스크롤 영역을 잘라먹지 않음)
          style={StyleSheet.absoluteFill}
          contentContainerStyle={{
            paddingTop: listTopSpace,
            paddingLeft,
            paddingRight,
            // FAB 아래로 마지막 카드가 가려지지 않도록
            paddingBottom: listBottomSpace,
          }}
          scrollIndicatorInsets={{ top: insets.top }}
          showsVerticalScrollIndicator={false}
        />

        {/*
          상단에는 어떤 고정 오버레이도 두지 않는다 — 콘텐츠가 가로 경계선 없이 화면 맨 위까지 올라간다.
          FAB: iOS 26+에서는 네이티브 Liquid Glass(렌즈 굴절·interactive), 그 외에는 투명 유리 폴백.
          가이드: right는 insets.right + 여백 (floatingRight)
        */}
        <LiquidGlassButton
          size={layout.fabSize}
          accessibilityLabel="새 소모품 추가"
          onPress={openCreateForm}
          style={[styles.fab, { right: floatingRight, bottom: fabBottom }]}>
          <Plus size={28} color={colors.onGlass} strokeWidth={2.4} />
        </LiquidGlassButton>
      </View>

      {/*
        하단 광고: 떠 있는 필이 아니라 메인 화면 맨 아래에 고정된 영역.
        리스트와 겹치지 않는 별도 행이며, 홈 인디케이터와 좌우 레일(insets)을 피한다.
      */}
      <View
        style={[
          styles.bannerBar,
          {
            backgroundColor: colors.background,
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}>
        <AdBannerPlaceholder />
      </View>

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
      {settingsVisible ? (
        <SettingsModal visible onClose={() => setSettingsVisible(false)} />
      ) : null}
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
  content: {
    flex: 1,
  },
  bannerBar: {
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  headerArea: {
    // 헤더(설정 버튼 포함)가 형제 레이어보다 항상 위에서 터치를 받도록
    zIndex: 20,
    gap: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  titleBox: {
    flex: 1,
    gap: spacing.xs,
  },
  appTitle: {
    fontSize: fontSize.display,
    fontWeight: fontWeight.heavy,
    letterSpacing: -0.5,
  },
  appSubtitle: {
    fontSize: fontSize.sm,
  },
  settingsButton: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingVertical: spacing.md,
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
    // 가로 ScrollView는 세로로 잘리므로 유리 캡슐 그림자가 보일 만큼 여유를 준다
    paddingVertical: spacing.md,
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
