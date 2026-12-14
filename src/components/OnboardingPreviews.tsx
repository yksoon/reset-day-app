import { Bell, Check, Circle, CircleCheck, Copy, Flame, Lock, Pointer, ShieldCheck, Smartphone } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle as SvgCircle } from 'react-native-svg';

import { CONSUMABLE_PRESETS } from '@/constants/presets';
import { fontSize, fontWeight, glass, radius, spacing, useAppTheme } from '@/constants/theme';
import { useToday } from '@/hooks/useToday';
import { localizePreset } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { calcNextReplaceDate, formatDDay, formatDisplayDate } from '@/utils/date';

import { GlassSurface } from './GlassSurface';
import { ItemIcon } from './ItemIcon';

/**
 * 온보딩 가이드의 '미니 앱 화면 프리뷰'.
 * 정적 스크린샷 대신 실제 화면 구성요소(유리 카드·칩·D-Day 배지·버튼)를 축소해 그린다 →
 * 현재 언어(t)·테마(colors)가 프리뷰 안의 글자·색에도 그대로 반영된다. 장식용이라 터치를 받지 않는다.
 */

const PREVIEW_HEIGHT = 188;
const ISLAND_WIDTH = 44;
const ISLAND_HEIGHT = 6;
const PRESET_CARD_WIDTH = 76;
const MINI_ICON = 24;
const MINI_TAB_HEIGHT = 24;
const MINI_TRACK_HEIGHT = 4;
const WIDGET_SIZE = 96;
const RING_SIZE = 50;
const RING_STROKE = 6;
const SAMPLE_RATIO = 0.86;
const SAMPLE_STREAK = 12;
const MONO_FONT = Platform.select({ ios: 'Menlo', default: 'monospace' });

/** 폰 화면 모양의 프레임 (상단 다이나믹 아일랜드 + 앱 배경색) */
export function PreviewFrame({ children }: { children: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.frame, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <View style={[styles.island, { backgroundColor: colors.text }]} />
      {children}
    </View>
  );
}

function usePresetNames() {
  const { lang } = useI18n();
  return CONSUMABLE_PRESETS.map((preset) => localizePreset(preset, lang));
}

// ── Step 1: 1초 소모품 등록 ─────────────────────────────────
export function AddPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const presets = usePresetNames().slice(0, 3);

  return (
    <PreviewFrame>
      <Text style={[styles.miniTitle, { color: colors.text }]}>{t.appName}</Text>
      <Text style={[styles.miniSection, { color: colors.text }]}>{t.home.presetsTitle}</Text>
      <View style={styles.presetRow}>
        {presets.map((preset, index) => {
          const tapped = index === 0;
          return (
            <GlassSurface
              key={preset.id}
              radius={radius.md}
              intensity={glass.chip}
              style={[
                styles.presetCard,
                tapped && { borderWidth: 1.5, borderColor: colors.primary },
              ]}>
              <ItemIcon iconName={preset.iconName} color={colors.category[preset.category]} size={MINI_ICON} />
              <Text style={[styles.microBold, { color: colors.text }]} numberOfLines={1}>
                {preset.name}
              </Text>
              <View style={styles.inlineRow}>
                {tapped ? <Check size={9} color={colors.success} strokeWidth={3} /> : null}
                <Text style={[styles.micro, { color: tapped ? colors.success : colors.textTertiary }]}>
                  {tapped ? t.onboarding.preview.added : t.common.days(preset.cycleDays)}
                </Text>
              </View>
            </GlassSurface>
          );
        })}
      </View>
      {/* 첫 칩을 탭하는 손가락 + 말풍선 */}
      <View style={styles.tapHint}>
        <Pointer size={22} color={colors.primary} fill={colors.primarySoft} strokeWidth={2} />
        <View style={[styles.bubble, { backgroundColor: colors.chipSelected }]}>
          <Text style={[styles.microBold, { color: colors.onChipSelected }]}>
            {t.onboarding.preview.tapToAdd}
          </Text>
        </View>
      </View>
      {/* 하단 탭 바: 소모품(선택) · 구독 · 설정 — 실제 탭 구조를 축소해 보여준다 */}
      <GlassSurface variant="clear" radius={radius.pill} intensity={glass.chip} style={styles.miniTabBar}>
        {[t.tabs.consumables, t.tabs.subscriptions, t.tabs.settings].map((label, index) => (
          <View
            key={label}
            style={[styles.miniTab, index === 0 && { backgroundColor: colors.chipSelected }]}>
            <Text
              style={[
                styles.microBold,
                { color: index === 0 ? colors.onChipSelected : colors.onGlass },
              ]}
              numberOfLines={1}>
              {label}
            </Text>
          </View>
        ))}
      </GlassSurface>
    </PreviewFrame>
  );
}

// ── Step 2: 맞춤 알림 & 원터치 리셋 ─────────────────────────
export function RemindPreview() {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const today = useToday();
  const [first, second] = usePresetNames();
  const soonDate = formatDisplayDate(calcNextReplaceDate(today, 3), lang);

  const miniCard = (
    item: typeof first,
    dday: number,
    status: string,
    progress: number,
    withButton: boolean,
  ) => (
    <GlassSurface radius={radius.lg} style={styles.miniCard}>
      <View style={styles.inlineRow}>
        <ItemIcon iconName={item.iconName} color={colors.category[item.category]} size={MINI_ICON} />
        <View style={styles.flex}>
          <Text style={[styles.microBold, { color: colors.text }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[styles.micro, { color: colors.textTertiary }]} numberOfLines={1}>
            {t.card.meta(t.categories[item.category], item.cycleDays)}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: colors.warningSoft }]}>
          <Text style={[styles.badgeText, { color: colors.warning }]}>{formatDDay(dday)}</Text>
        </View>
      </View>
      <View style={[styles.track, { backgroundColor: colors.input }]}>
        <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: colors.warning }]} />
      </View>
      <Text style={[styles.micro, { color: colors.warning }]} numberOfLines={1}>
        {status}
      </Text>
      {withButton ? (
        <View style={[styles.miniButton, { backgroundColor: colors.primary }]}>
          <Check size={10} color={colors.onPrimary} strokeWidth={3} />
          <Text style={[styles.microBold, { color: colors.onPrimary }]} numberOfLines={1}>
            {t.card.replaceToday}
          </Text>
        </View>
      ) : null}
    </GlassSurface>
  );

  return (
    <PreviewFrame>
      {/* 알림 배너 */}
      <GlassSurface variant="clear" radius={radius.md} intensity={glass.chip} style={styles.banner}>
        <Bell size={11} color={colors.onGlass} />
        <Text style={[styles.micro, styles.flex, { color: colors.onGlass }]} numberOfLines={1}>
          {t.notifications.titleD0(first.name)}
        </Text>
      </GlassSurface>
      {miniCard(first, 0, t.card.dueToday, 1, true)}
      {miniCard(second, 3, t.card.dueOn(soonDate), 0.95, false)}
    </PreviewFrame>
  );
}

// ── Step 3: 최저가 구매 & 홈 화면 위젯 ──────────────────────
export function MiniRing() {
  const { colors } = useAppTheme();
  const r = (RING_SIZE - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * r;
  return (
    <Svg width={RING_SIZE} height={RING_SIZE}>
      <SvgCircle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={r}
        stroke={colors.widgetPreviewTrack}
        strokeWidth={RING_STROKE}
        fill="none"
      />
      <SvgCircle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={r}
        stroke={colors.widgetPreviewRing}
        strokeWidth={RING_STROKE}
        strokeLinecap="round"
        strokeDasharray={`${circumference * SAMPLE_RATIO} ${circumference}`}
        fill="none"
        transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
      />
    </Svg>
  );
}

export function BuyPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const [first, second] = usePresetNames();
  const widget = [styles.widget, { backgroundColor: colors.widgetPreviewBg }];

  return (
    <PreviewFrame>
      <View style={[styles.buyButton, { backgroundColor: colors.warning }]}>
        <Text style={[styles.buyText, { color: colors.onPrimary }]} numberOfLines={1}>
          {t.card.buyUrgent}
        </Text>
      </View>
      <View style={styles.widgetRow}>
        {/* 관리 양호율 링 위젯 */}
        <View style={widget}>
          <View style={styles.ringBox}>
            <MiniRing />
            <Text style={[styles.ringValue, { color: colors.widgetPreviewText }]}>
              {Math.round(SAMPLE_RATIO * 100)}%
            </Text>
          </View>
          <Text style={[styles.micro, { color: colors.widgetPreviewMuted }]} numberOfLines={1}>
            {t.onboarding.preview.widgetHealthy}
          </Text>
          <View style={styles.inlineRow}>
            <Flame size={10} color={colors.warning} fill={colors.warning} />
            <Text style={[styles.microBold, { color: colors.warning }]} numberOfLines={1}>
              {t.onboarding.preview.widgetStreak(SAMPLE_STREAK)}
            </Text>
          </View>
        </View>
        {/* 오늘의 리셋 체크박스 위젯 */}
        <View style={[widget, styles.routineWidget]}>
          <Text style={[styles.microBold, { color: colors.widgetPreviewText }]} numberOfLines={1}>
            {t.onboarding.preview.widgetRoutine}
          </Text>
          {[
            { item: first, done: true },
            { item: second, done: false },
          ].map(({ item, done }) => (
            <View
              key={item.id}
              style={[styles.routineRow, { backgroundColor: colors.widgetPreviewGlass }]}>
              {done ? (
                <CircleCheck size={12} color={colors.widgetPreviewRing} strokeWidth={2.6} />
              ) : (
                <Circle size={12} color={colors.widgetPreviewMuted} strokeWidth={2.2} />
              )}
              <Text
                style={[
                  styles.micro,
                  styles.flex,
                  { color: colors.widgetPreviewText, opacity: done ? 0.55 : 1 },
                ]}
                numberOfLines={1}>
                {item.name}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </PreviewFrame>
  );
}

// ── Step 4: 기기 내부 저장 & 1초 백업 ───────────────────────
export function BackupPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const points = [t.onboarding.preview.noAccount, t.onboarding.preview.onDevice, t.onboarding.preview.noServer];

  return (
    <PreviewFrame>
      <View style={styles.backupTop}>
        <View style={[styles.deviceCircle, { backgroundColor: colors.primarySoft }]}>
          <Smartphone size={26} color={colors.primary} strokeWidth={2} />
          <View style={[styles.lockBadge, { backgroundColor: colors.success }]}>
            <Lock size={9} color={colors.onPrimary} strokeWidth={3} />
          </View>
        </View>
        <View style={styles.points}>
          {points.map((point) => (
            <View key={point} style={styles.inlineRow}>
              <ShieldCheck size={11} color={colors.success} strokeWidth={2.4} />
              <Text style={[styles.microBold, { color: colors.text }]} numberOfLines={1}>
                {point}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <GlassSurface radius={radius.md} style={styles.codeCard}>
        <Text style={[styles.code, { color: colors.textSecondary }]} numberOfLines={2}>
          {'{"app":"reset-day","version":1,"items":[{"name":"…","cycleDays":30}]}'}
        </Text>
        <View style={styles.codeActions}>
          <View style={[styles.copyChip, { backgroundColor: colors.primary }]}>
            <Copy size={10} color={colors.onPrimary} />
            <Text style={[styles.microBold, { color: colors.onPrimary }]}>{t.settings.copy}</Text>
          </View>
          <View style={[styles.copyChip, { backgroundColor: colors.successSoft }]}>
            <Check size={10} color={colors.success} strokeWidth={3} />
            <Text style={[styles.microBold, { color: colors.success }]}>
              {t.onboarding.preview.copied}
            </Text>
          </View>
        </View>
      </GlassSurface>
    </PreviewFrame>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: PREVIEW_HEIGHT,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    overflow: 'hidden',
  },
  island: {
    alignSelf: 'center',
    width: ISLAND_WIDTH,
    height: ISLAND_HEIGHT,
    borderRadius: radius.pill,
    opacity: 0.85,
    marginBottom: spacing.xxs,
  },
  flex: {
    flex: 1,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  miniTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.heavy,
  },
  miniSection: {
    fontSize: fontSize.tiny,
    fontWeight: fontWeight.bold,
  },
  micro: {
    fontSize: fontSize.micro,
    fontWeight: fontWeight.medium,
  },
  microBold: {
    fontSize: fontSize.micro,
    fontWeight: fontWeight.bold,
  },
  presetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  presetCard: {
    width: PRESET_CARD_WIDTH,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  tapHint: {
    position: 'absolute',
    left: spacing.md + PRESET_CARD_WIDTH - spacing.xl,
    bottom: spacing.md + MINI_TAB_HEIGHT + spacing.xs,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  miniTabBar: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.sm,
    height: MINI_TAB_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xxs,
  },
  miniTab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  bubble: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 1,
  },
  miniCard: {
    padding: spacing.sm,
    gap: spacing.xs,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.heavy,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: MINI_TRACK_HEIGHT,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  miniButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.sm,
  },
  buyButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  buyText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.heavy,
  },
  widgetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  widget: {
    width: WIDGET_SIZE,
    height: WIDGET_SIZE,
    borderRadius: radius.lg,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
  },
  routineWidget: {
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    gap: spacing.xs,
  },
  ringBox: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    position: 'absolute',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.heavy,
    fontVariant: ['tabular-nums'],
  },
  routineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  backupTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  deviceCircle: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: spacing.lg,
    height: spacing.lg,
    borderRadius: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  points: {
    flex: 1,
    gap: spacing.xs,
  },
  codeCard: {
    padding: spacing.sm,
    gap: spacing.sm,
  },
  code: {
    fontSize: fontSize.micro,
    fontFamily: MONO_FONT,
  },
  codeActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  copyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
});
