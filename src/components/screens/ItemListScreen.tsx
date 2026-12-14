import { router, useLocalSearchParams } from 'expo-router';
import { CalendarClock, Check, Clock, Plus } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AdBannerPlaceholder } from '@/components/AdComponents';
import { AffiliateDisclosure } from '@/components/AffiliateDisclosure';
import { AmbientBackground } from '@/components/AmbientBackground';
import { CategorySectionHeader } from '@/components/CategorySectionHeader';
import { Chip } from '@/components/Chip';
import { ConsumableCard } from '@/components/ConsumableCard';
import { EmptyState } from '@/components/EmptyState';
import { FadeIn } from '@/components/FadeIn';
import { GlassSurface } from '@/components/GlassSurface';
import { GlassToggle, type GlassToggleOption } from '@/components/GlassToggle';
import { ItemFormModal, type ItemKind } from '@/components/ItemFormModal';
import { ItemIcon } from '@/components/ItemIcon';
import { LiquidGlassButton } from '@/components/LiquidGlassButton';
import { OnboardingModal } from '@/components/OnboardingModal';
import { Toast } from '@/components/Toast';
import { H1, H2, Caption, Soft } from '@/components/Typography';
import { CONSUMABLE_PRESETS } from '@/constants/presets';
import {
  fontSize,
  fontWeight,
  glass,
  layout,
  radius,
  spacing,
  useAppTheme,
} from '@/constants/theme';
import { useToday } from '@/hooks/useToday';
import { isPresetRegistered, localizePreset } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { useConsumableStore } from '@/store/useConsumableStore';
import {
  CONSUMABLE_CATEGORIES,
  type ConsumableCategory,
  type ConsumableDraft,
  type ConsumableItem,
  type ConsumablePreset,
} from '@/types/consumable';
import { openPurchaseLink } from '@/utils/affiliate';
import { useSettingsStore, type ListViewMode } from '@/store/useSettingsStore';
import {
  countByCategory,
  getConsumableSummary,
  getSubscriptionSummary,
  groupByCategory,
  isSubscription,
  normalizeName,
  sortByUrgency,
  type CategoryGroup,
} from '@/utils/consumable';
import { formatAmount } from '@/utils/currency';
import { calcNextReplaceDate, formatDisplayDate } from '@/utils/date';
import { useResponsiveLayout } from '@/utils/useResponsiveLayout';

/** 필터 키. '전체'·카테고리 값은 내부 키이고, 화면에는 현재 언어 라벨을 보여준다 */
type CategoryFilter = '전체' | ConsumableCategory;
/** 소모품 탭 칩: 구독은 별도 탭이므로 제외 */
const FILTERS: CategoryFilter[] = ['전체', ...CONSUMABLE_CATEGORIES.filter((c) => c !== '구독')];
/** 상단 안전 영역이 0으로 보고되는 경우(일부 환경)에도 확보할 최소 상단 여백 */
const MIN_TOP_INSET = 20;

/** 단일 FlatList의 행: 카드 행(1~2열) 또는 카테고리 섹션 헤더 행 */
type ListRow =
  | { kind: 'cards'; key: string; items: ConsumableItem[] }
  | {
      kind: 'header';
      key: string;
      group: CategoryGroup;
      collapsed: boolean;
      first: boolean;
    };

interface ItemListScreenProps {
  kind: ItemKind;
  /** 최초 실행 가이드와 위젯 딥링크(?action=add)는 소모품 탭(첫 화면)에서만 처리한다 */
  isPrimary?: boolean;
}

/**
 * 소모품·구독 탭 공용 골격: 배경 + 단일 FlatList(행 단위 1~2열) + FAB + 토스트 + 추가/수정 폼.
 * 두 탭은 헤더·요약 카드·빈 상태만 다르다.
 */
export function ItemListScreen({ kind, isPrimary = false }: ItemListScreenProps) {
  const isSubKind = kind === 'subscription';
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const today = useToday();
  // 프리셋 칩 이름 = 탭해서 만들어지는 품목명 (현재 언어)
  const presets = CONSUMABLE_PRESETS.map((preset) => localizePreset(preset, lang));
  const viewModeOptions: readonly GlassToggleOption<ListViewMode>[] = [
    { value: 'urgency', label: t.home.viewUrgency },
    { value: 'category', label: t.home.viewCategory },
  ];
  // 4방향 안전 영역 + 창 폭 기반 레이아웃 (iPhone Duo 세로 레일·폴드 대응)
  const { insets, columns, columnGap, itemWidth, paddingLeft, paddingRight, floatingRight } =
    useResponsiveLayout();

  const allItems = useConsumableStore((state) => state.items);
  // 탭별 분리: 소모품 탭에는 구독이 0건, 구독 탭에는 소모품이 0건
  const items = allItems.filter((item) => isSubscription(item) === isSubKind);
  const addItem = useConsumableStore((state) => state.addItem);
  const addFromPreset = useConsumableStore((state) => state.addFromPreset);
  const updateItem = useConsumableStore((state) => state.updateItem);
  const removeItem = useConsumableStore((state) => state.removeItem);
  const markReplacedToday = useConsumableStore((state) => state.markReplacedToday);

  const [filter, setFilter] = useState<CategoryFilter>('전체');
  const [formVisible, setFormVisible] = useState(false);
  const [formTarget, setFormTarget] = useState<ConsumableItem | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  // 위젯 '+' 버튼 딥링크(resetdayapp://?action=add) → 추가 모달. 닫을 때 파라미터를 지운다.
  const { action } = useLocalSearchParams<{ action?: string }>();
  const deepLinkCreate = isPrimary && action === 'add' && !formVisible;
  const formShown = formVisible || deepLinkCreate;
  const clearDeepLink = () => {
    if (action) router.setParams({ action: undefined });
  };

  const listViewMode = useSettingsStore((state) => state.listViewMode);
  const setListViewMode = useSettingsStore((state) => state.setListViewMode);
  const collapsedCategories = useSettingsStore((state) => state.collapsedCategories);
  const toggleCategoryCollapsed = useSettingsStore((state) => state.toggleCategoryCollapsed);
  const hasSeenOnboarding = useSettingsStore((state) => state.hasSeenOnboarding);
  const setHasSeenOnboarding = useSettingsStore((state) => state.setHasSeenOnboarding);
  // 최초 실행 가이드: 루트 레이아웃이 하이드레이션 후에만 이 화면을 그리므로 저장값이 복원된 뒤에 판단된다.
  // 다른 모달(추가·설정)이 떠 있으면 기다린다 — 네이티브 모달은 한 번에 하나만.
  const onboardingShown = isPrimary && !hasSeenOnboarding && !formShown;

  const sortedItems = sortByUrgency(items, today);
  const visibleItems =
    filter === '전체' ? sortedItems : sortedItems.filter((item) => item.category === filter);
  const consumableSummary = getConsumableSummary(items, today);
  const { overdue, urgent } = consumableSummary;
  const subSummary = getSubscriptionSummary(items, today);
  const categoryCounts = countByCategory(items);
  const registeredNames = new Set(allItems.map((item) => normalizeName(item.name)));

  // 카테고리별 묶어보기는 '전체' 칩일 때만 그룹 헤더를 쓴다.
  // 특정 카테고리 칩을 고르면 그룹 헤더 없이 그 카테고리의 임박순 리스트를 바로 보여준다.
  const grouped = !isSubKind && listViewMode === 'category' && filter === '전체';

  // 2열 그리드를 numColumns 대신 "행 단위 데이터"로 만든다.
  // numColumns는 런타임에 바꿀 수 없어 리스트를 다시 만들어야 하고(스크롤 위치 초기화),
  // 행 단위로 묶으면 접고 펼 때·보기 방식을 바꿀 때도 같은 FlatList가 유지된다.
  // 카테고리별 보기에서는 섹션 헤더도 하나의 행으로 끼워 넣는다.
  const rows: ListRow[] = [];
  const pushCardRows = (list: ConsumableItem[]) => {
    for (let index = 0; index < list.length; index += columns) {
      const chunk = list.slice(index, index + columns);
      rows.push({ kind: 'cards', key: `cards-${chunk[0].id}`, items: chunk });
    }
  };
  if (grouped) {
    groupByCategory(items, today).forEach((group, index) => {
      const collapsed = collapsedCategories.includes(group.category);
      rows.push({
        kind: 'header',
        key: `header-${group.category}`,
        group,
        collapsed,
        first: index === 0,
      });
      if (!collapsed) pushCardRows(group.items);
    });
  } else {
    pushCardRows(visibleItems);
  }

  // 상단 여백: 상태바·다이나믹 아일랜드·Expo Go 오버레이와 겹치지 않도록 최소 20pt를 보장한 뒤 여유를 더한다
  const listTopSpace = Math.max(insets.top, MIN_TOP_INSET) + spacing.lg;
  // 배너는 스크롤 콘텐츠 맨 끝(푸터)에 있으므로 FAB은 홈 인디케이터 바로 위로 내린다
  const fabBottom = insets.bottom + spacing.lg;
  // 맨 끝까지 스크롤하면 푸터(배너)가 FAB 위로 올라와 가려지지 않도록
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

  const closeForm = () => {
    setFormVisible(false);
    clearDeepLink();
  };

  // 카테고리별 보기는 '전체'에서 의미가 있으므로, 특정 카테고리 칩이 선택된 상태라면 '전체'로 함께 전환
  const handleViewModeChange = (mode: ListViewMode) => {
    setListViewMode(mode);
    if (mode === 'category') setFilter('전체');
  };

  const handleSubmitForm = async (draft: ConsumableDraft) => {
    if (formTarget && !deepLinkCreate) await updateItem(formTarget.id, draft);
    else await addItem(draft);
    closeForm();
  };

  const handleDelete = async (item: ConsumableItem) => {
    setFormVisible(false);
    await removeItem(item.id);
  };

  const handlePreset = (preset: ConsumablePreset) => {
    if (isPresetRegistered(preset.id, registeredNames)) {
      Alert.alert(t.home.duplicateTitle, t.home.duplicateBody(preset.name), [
        { text: t.common.cancel, style: 'cancel' },
        { text: t.common.add, onPress: () => void addFromPreset(preset) },
      ]);
      return;
    }
    void addFromPreset(preset);
  };

  const handleReplace = (item: ConsumableItem) => {
    const nextDate = calcNextReplaceDate(today, item.cycleDays);
    Alert.alert(
      t.home.replaceTitle(item.name),
      t.home.replaceBody(formatDisplayDate(nextDate, lang)),
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.home.replaceConfirm,
          onPress: () => {
            void markReplacedToday(item.id);
            setToast({
              id: Date.now(),
              message: t.home.replacedToast(item.name, formatDisplayDate(nextDate, lang)),
            });
          },
        },
      ],
    );
  };

  const handlePurchase = async (item: ConsumableItem) => {
    // 링크 결정(사용자 링크 → [ko] 쿠팡 슬롯·앱 검색·홈 / [en·ja·zh] 구글 쇼핑)·실패 안내는 affiliate.ts가 처리한다
    await openPurchaseLink(item, lang);
  };

  // ── 렌더 조각 ────────────────────────────────────────────
  const summaryText =
    overdue > 0
      ? t.home.summaryOverdue(overdue)
      : urgent > 0
        ? t.home.summaryUrgent(urgent)
        : t.home.summaryAllGood;
  const summaryColor = overdue > 0 ? colors.danger : urgent > 0 ? colors.warning : colors.success;

  const stats = [
    {
      key: 'managed',
      label: t.home.statManaged,
      value: items.length,
      color: colors.primary,
    },
    {
      key: 'urgent',
      label: t.home.statUrgent,
      value: urgent,
      color: colors.warning,
    },
    {
      key: 'overdue',
      label: t.home.statOverdue,
      value: overdue,
      color: colors.danger,
    },
  ];

  /**
   * 가로 스크롤(추천·필터)은 화면 끝까지 확장하되, 첫/마지막 항목은 레일·여백을 피하도록
   * 자체 시작/끝 패딩을 준다 (가이드: 전폭 캐러셀은 자체 끝 패딩 필요).
   */
  const bleedStyle = { marginLeft: -paddingLeft, marginRight: -paddingRight };
  const bleedContent = { paddingLeft, paddingRight };

  const consumableSummaryCard = (
    <GlassSurface style={styles.summaryCard}>
      <Caption style={styles.summaryLabel}>{t.home.summaryLabel}</Caption>
      <Text style={[styles.summaryText, { color: summaryColor }]}>{summaryText}</Text>
      <View style={styles.statRow}>
        {stats.map((stat) => (
          // 카드 안의 보조 박스: iOS 순정 그룹 셀처럼 아주 옅은 시스템 필
          <View key={stat.key} style={[styles.statPill, { backgroundColor: colors.input }]}>
            <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
          </View>
        ))}
      </View>
    </GlassSurface>
  );

  const monthlyLabel = formatAmount(subSummary.monthly.total, subSummary.monthly.currency, lang);
  const subAccent = colors.category['구독'];
  const subscriptionSummaryCard = (
    <GlassSurface style={styles.summaryCard}>
      <View
        accessible
        accessibilityLabel={`${t.subscription.monthlyTotal} ${monthlyLabel}`}
        style={styles.subTotalRow}>
        <Text style={[styles.subTotalLabel, { color: colors.textSecondary }]}>
          {t.subscription.monthlyTotal}
        </Text>
        <Text style={[styles.subTotalValue, { color: subAccent }]}>{monthlyLabel}</Text>
      </View>
      <Caption>{t.subscription.monthlyTotalHint}</Caption>
      {subSummary.monthly.otherCurrencyCount > 0 ? (
        <Caption>{t.subscription.otherCurrency(subSummary.monthly.otherCurrencyCount)}</Caption>
      ) : null}
      <View style={[styles.subTotalBox, { backgroundColor: colors.input }]}>
        {/* 슬롯 ①: 이번 달 결제 예정 (항상 표시) */}
        <View style={styles.subInfoRow}>
          <CalendarClock size={16} color={subAccent} />
          <Text style={[styles.subInfoText, { color: colors.text }]}>
            {subSummary.dueTotal > 0
              ? t.subscriptionHome.dueThisMonth(
                  subSummary.dueCount,
                  formatAmount(subSummary.dueTotal, subSummary.monthly.currency, lang),
                )
              : t.subscriptionHome.dueThisMonthNoAmount(subSummary.dueCount)}
          </Text>
        </View>
        {subSummary.dueOtherCurrencyCount > 0 ? (
          <Caption>{t.subscription.otherCurrency(subSummary.dueOtherCurrencyCount)}</Caption>
        ) : null}
        {/* 슬롯 ②: 체험 종료 임박 — 0건이면 내용만 숨기고 슬롯(위치)은 고정한다 */}
        {subSummary.trialEndingCount > 0 ? (
          <View style={styles.subInfoRow}>
            <Clock size={16} color={colors.warningStrong} />
            <Text style={[styles.subInfoText, { color: colors.warningStrong }]}>
              {t.subscriptionHome.trialEnding(
                subSummary.trialEndingCount,
                subSummary.trialEndingName ?? '',
              )}
            </Text>
          </View>
        ) : null}
      </View>
    </GlassSurface>
  );

  const listHeader = (
    <View style={styles.headerArea}>
      <View style={styles.titleBox}>
        <H1>{isSubKind ? t.subscriptionHome.title : t.appName}</H1>
        <Soft>{isSubKind ? t.subscriptionHome.subtitle : t.home.subtitle}</Soft>
      </View>

      {isSubKind ? subscriptionSummaryCard : consumableSummaryCard}

      {isSubKind ? null : (
        <>
          <View style={styles.sectionHeader}>
            <H2>{t.home.presetsTitle}</H2>
            <Caption>{t.home.presetsHint}</Caption>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.presetRow, bleedContent]}
            style={bleedStyle}>
            {presets.map((preset) => {
              const added = isPresetRegistered(preset.id, registeredNames);
              return (
                <Pressable
                  key={preset.id}
                  accessibilityRole="button"
                  accessibilityLabel={t.home.presetA11y(preset.name, preset.cycleDays)}
                  onPress={() => handlePreset(preset)}>
                  {({ pressed }) => (
                    <GlassSurface
                      pressed={pressed}
                      radius={radius.lg}
                      intensity={glass.chip}
                      style={styles.presetCard}>
                      <ItemIcon
                        iconName={preset.iconName}
                        color={colors.category[preset.category]}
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
                            {
                              color: added ? colors.success : colors.textTertiary,
                            },
                          ]}>
                          {added ? t.home.registered : t.common.days(preset.cycleDays)}
                        </Text>
                      </View>
                    </GlassSurface>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      )}

      {!isSubKind && items.length > 0 ? (
        <>
          <View style={[styles.sectionHeader, styles.sectionHeaderRow]}>
            <H2>{t.home.myItems}</H2>
            <GlassToggle
              accessibilityLabel={t.home.viewModeA11y}
              options={viewModeOptions}
              value={listViewMode}
              onChange={handleViewModeChange}
            />
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.filterRow, bleedContent]}
            style={bleedStyle}>
            {FILTERS.map((value) => (
              <Chip
                key={value}
                label={value === '전체' ? t.allCategories : t.categories[value]}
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

  const emptyState = isSubKind ? (
    <EmptyState
      emoji="💳"
      title={t.subscriptionHome.emptyTitle}
      description={t.subscriptionHome.emptyDesc}
    />
  ) : (
    <EmptyState
      emoji={items.length === 0 ? '🧺' : '🔍'}
      title={items.length === 0 ? t.home.emptyTitle : t.home.emptyFilteredTitle}
      description={items.length === 0 ? t.home.emptyDesc : t.home.emptyFilteredDesc}
    />
  );

  // 리스트 맨 아래 푸터: 대가성 문구 → 배너 광고 (플로팅 없이 스크롤 콘텐츠 끝에 정박)
  // 광고 ①②: 해당 탭에 항목이 1개 이상일 때만 노출 (빈 화면에 광고만 남지 않게)
  const listFooter = (
    <View style={styles.footer}>
      {isSubKind ? null : <AffiliateDisclosure />}
      {items.length > 0 ? (
        <View style={styles.bannerSlot}>
          <AdBannerPlaceholder />
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.root}>
      {/* 배경은 레일·상태바 아래까지 깔고(pointerEvents="none"), 안전 영역은 콘텐츠 컨테이너에만 적용한다 */}
      <AmbientBackground />
      <FlatList
        // 단일 FlatList를 유지 → 폴드 접힘/펼침·Split View 리사이즈에도 스크롤 위치 보존
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={({ item: row }) =>
          row.kind === 'header' ? (
            <View style={!row.first && styles.groupGap}>
              <CategorySectionHeader
                group={row.group}
                collapsed={row.collapsed}
                onToggle={toggleCategoryCollapsed}
              />
            </View>
          ) : (
            <FadeIn style={[styles.gridRow, { gap: columnGap }]}>
              {row.items.map((item) => (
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
            </FadeIn>
          )
        }
        extraData={`${today}-${columns}-${itemWidth}-${listViewMode}`}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={emptyState}
        ListFooterComponent={listFooter}
        ItemSeparatorComponent={Separator}
        // Edge-to-Edge: 리스트는 화면 맨 위(상태바 뒤)~맨 아래까지 전체에 깔리고,
        // 여백은 콘텐츠 컨테이너에서만 확보한다 (스크롤 영역을 잘라먹지 않음)
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{
          paddingTop: listTopSpace,
          paddingLeft,
          paddingRight,
          // 끝까지 스크롤했을 때 푸터(배너)가 FAB·홈 인디케이터에 가려지지 않도록
          paddingBottom: listBottomSpace,
        }}
        scrollIndicatorInsets={{ top: insets.top, bottom: insets.bottom }}
        showsVerticalScrollIndicator={false}
      />

      {/*
        상단에는 어떤 고정 오버레이도 두지 않는다 — 콘텐츠가 가로 경계선 없이 화면 맨 위까지 올라간다.
        FAB: iOS 26+에서는 네이티브 Liquid Glass(렌즈 굴절·interactive), 그 외에는 투명 유리 폴백.
        가이드: right는 insets.right + 여백 (floatingRight), bottom은 홈 인디케이터 위
      */}
      <LiquidGlassButton
        size={layout.fabSize}
        accessibilityLabel={isSubKind ? t.subscriptionHome.addA11y : t.home.addA11y}
        onPress={openCreateForm}
        style={[styles.fab, { right: floatingRight, bottom: fabBottom }]}>
        <Plus size={28} color={colors.onGlass} strokeWidth={2.4} />
      </LiquidGlassButton>

      <Toast
        id={toast?.id ?? 0}
        message={toast?.message ?? null}
        onHide={hideToast}
        bottom={fabBottom + layout.fabSize + spacing.md}
        left={paddingLeft}
        right={paddingRight}
      />

      {/*
        모달은 열 때 마운트 / 닫을 때 언마운트한다.
        한 번에 하나의 네이티브 모달만 존재하도록 보장한다.
      */}
      {formShown ? (
        <ItemFormModal
          visible
          kind={kind}
          item={deepLinkCreate ? null : formTarget}
          onClose={closeForm}
          onSubmit={handleSubmitForm}
          onDelete={handleDelete}
        />
      ) : null}
      {onboardingShown ? (
        <OnboardingModal visible onClose={() => setHasSeenOnboarding(true)} />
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
  headerArea: {
    // 헤더(설정 버튼 포함)가 형제 레이어보다 항상 위에서 터치를 받도록
    zIndex: 20,
    gap: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  titleBox: {
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  summaryCard: {
    padding: spacing.xl,
    gap: spacing.sm,
  },
  summaryLabel: {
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
  subTotalBox: {
    padding: spacing.md,
    borderRadius: radius.lg,
    gap: spacing.xxs,
  },
  subInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.touchTarget - spacing.md,
  },
  subInfoText: {
    flex: 1,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  subTotalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  subTotalLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  subTotalValue: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  sectionHeader: {
    gap: spacing.xxs,
    marginTop: spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  /** 카테고리 섹션 사이 간격 (구분선 대신 여백으로 구분) */
  groupGap: {
    marginTop: spacing.md,
  },
  presetRow: {
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  presetCard: {
    // 가로 ScrollView 행이 Pressable을 가장 큰 카드 높이로 늘리므로, 카드가 그 높이를 채워 모두 같아진다
    flex: 1,
    width: 108,
    padding: spacing.md,
    gap: spacing.sm,
  },
  presetName: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
  presetMetaRow: {
    // '등록됨'(체크 아이콘 + 글자)과 'N일'의 줄 높이를 같게 고정한다
    height: fontSize.xs + spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  presetMeta: {
    fontSize: fontSize.xs,
    lineHeight: fontSize.xs + spacing.xs,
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
  footer: {
    marginTop: spacing.xxl,
    gap: spacing.lg,
  },
  bannerSlot: {
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    width: layout.fabSize,
    height: layout.fabSize,
  },
});
