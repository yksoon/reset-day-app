import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleCheck,
  Clock,
  Flame,
  Globe,
  Hand,
  Image as ImageIcon,
  Inbox,
  LayoutGrid,
  Lock,
  Moon,
  PanelTop,
  Plus,
  Pointer,
  RotateCw,
  Search,
  Settings,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { CONSUMABLE_PRESETS } from '@/constants/presets';
import { fontSize, fontWeight, glass, radius, spacing, useAppTheme } from '@/constants/theme';
import { localizePreset } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { getAppDisplayName } from '@/utils/appVersion';
import { formatTimeOfDay } from '@/utils/date';
import { NOTIFY_DAY_OPTIONS, type NotifyDaysBefore } from '@/utils/notifications';

import { GlassSurface } from './GlassSurface';
import { MiniRing, PreviewFrame } from './OnboardingPreviews';

/**
 * 설정 가이드(알림·위젯 × iOS·Android)의 단계별 일러스트.
 * 온보딩 프리뷰와 같은 원칙: 정적 스크린샷 대신 OS 화면을 축소해 컴포넌트로 그린다 →
 * 현재 언어(t)·테마(colors)가 그림 속 메뉴 이름·색에 그대로 반영된다. 장식용(PreviewFrame이 터치·접근성 숨김).
 */

const APP_ICON = require('../../assets/images/icon.png');

const APP_ICON_SIZE = 22;
const ROW_ICON = 16;
const TOGGLE_WIDTH = 26;
const TOGGLE_HEIGHT = 15;
const TOGGLE_KNOB = 11;
const RADIO_SIZE = 12;
const RADIO_DOT = 6;
const HOME_ICON = 30;
const WIDGET_SIZE = 96;
const CONTROL_WIDGET_HEIGHT = 84;
const WIDGET_BUTTON = 22;
const SAMPLE_DAYS: readonly NotifyDaysBefore[] = [3, 0];
const SAMPLE_HOUR = 9;
const SAMPLE_RATIO = 0.86;
const SAMPLE_STREAK = 12;
const SAMPLE_DUE = 2;
const JIGGLE = ['-3deg', '2deg', '-2deg', '3deg'] as const;

// ── 공용 조각 ────────────────────────────────────────────

/** OS 설정·위젯 목록에 보이는 앱 이름 (app.json name) */
function useAppLabel() {
  const { t } = useI18n();
  return getAppDisplayName(t.appName);
}

function usePresetNames() {
  const { lang } = useI18n();
  return CONSUMABLE_PRESETS.map((preset) => localizePreset(preset, lang));
}

function AppIconImage({ size = APP_ICON_SIZE }: { size?: number }) {
  return (
    <Image
      source={APP_ICON}
      style={[styles.appIcon, { width: size, height: size, borderRadius: size * 0.23 }]}
    />
  );
}

function MiniToggle({ on }: { on: boolean }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.toggle,
        { backgroundColor: on ? colors.success : colors.input },
        on ? styles.toggleOn : styles.toggleOff,
      ]}>
      <View style={[styles.toggleKnob, { backgroundColor: colors.onPrimary }]} />
    </View>
  );
}

function MiniRadio({ on }: { on: boolean }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.radio, { borderColor: on ? colors.primary : colors.textTertiary }]}>
      {on ? <View style={[styles.radioDot, { backgroundColor: colors.primary }]} /> : null}
    </View>
  );
}

/** 손가락 표시 — 지금 눌러야 할 곳 */
function TapPointer({ style }: { style: StyleProp<ViewStyle> }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.pointer, style]}>
      <Pointer size={20} color={colors.primary} fill={colors.primarySoft} strokeWidth={2} />
    </View>
  );
}

function Breadcrumb({ parts }: { parts: string[] }) {
  const { colors } = useAppTheme();
  return (
    <Text style={[styles.micro, { color: colors.textTertiary }]} numberOfLines={1}>
      {parts.join('  ›  ')}
    </Text>
  );
}

type RowAccessory = 'chevron' | 'toggleOn' | 'toggleOff' | 'radioOn' | 'radioOff' | 'none';

interface OsRowProps {
  label: string;
  value?: string;
  icon?: ReactNode;
  iconColor?: string;
  accessory?: RowAccessory;
  highlight?: boolean;
  divider?: boolean;
}

/** OS 설정 목록의 한 줄 */
function OsRow({
  label,
  value,
  icon,
  iconColor,
  accessory = 'chevron',
  highlight = false,
  divider = false,
}: OsRowProps) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.osRow,
        highlight && { borderColor: colors.primary, backgroundColor: colors.primarySoft },
        divider && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}>
      {icon ? (
        <View style={[styles.rowIcon, { backgroundColor: iconColor ?? colors.primary }]}>{icon}</View>
      ) : null}
      <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
        {label}
      </Text>
      {value ? (
        <Text style={[styles.micro, styles.rowValue, { color: colors.textTertiary }]} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {accessory === 'chevron' ? <ChevronRight size={11} color={colors.textTertiary} /> : null}
      {accessory === 'toggleOn' || accessory === 'toggleOff' ? (
        <MiniToggle on={accessory === 'toggleOn'} />
      ) : null}
      {accessory === 'radioOn' || accessory === 'radioOff' ? (
        <MiniRadio on={accessory === 'radioOn'} />
      ) : null}
    </View>
  );
}

function OsGroup({ children }: { children: ReactNode }) {
  return (
    <GlassSurface radius={radius.md} style={styles.osGroup}>
      {children}
    </GlassSurface>
  );
}

// ── 홈 화면 위젯 목업 ────────────────────────────────────

function RoutineWidgetMock({ firstDone = true }: { firstDone?: boolean }) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const [first, second] = usePresetNames();
  return (
    <View style={[styles.widget, styles.routineWidget, { backgroundColor: colors.widgetPreviewBg }]}>
      <Text style={[styles.microBold, { color: colors.widgetPreviewText }]} numberOfLines={1}>
        {t.setupGuide.widgetNames.iosRoutine}
      </Text>
      {[
        { item: first, done: firstDone },
        { item: second, done: false },
      ].map(({ item, done }) => (
        <View key={item.id} style={[styles.routineRow, { backgroundColor: colors.widgetPreviewGlass }]}>
          {done ? (
            <CircleCheck size={12} color={colors.widgetPreviewRing} strokeWidth={2.6} />
          ) : (
            <Circle size={12} color={colors.widgetPreviewMuted} strokeWidth={2.2} />
          )}
          <Text
            style={[styles.micro, styles.flex, { color: colors.widgetPreviewText, opacity: done ? 0.55 : 1 }]}
            numberOfLines={1}>
            {item.name}
          </Text>
        </View>
      ))}
    </View>
  );
}

function RingWidgetMock() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  return (
    <View style={[styles.widget, { backgroundColor: colors.widgetPreviewBg }]}>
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
  );
}

/** Android '하루를 리셋하다' 4x2 위젯 */
function ControlWidgetMock({ pointerOnCheck = false }: { pointerOnCheck?: boolean }) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const [first] = usePresetNames();
  const buttons = [
    { key: 'add', render: (color: string) => <Plus size={12} color={color} strokeWidth={2.6} /> },
    { key: 'done', render: (color: string) => <Check size={12} color={color} strokeWidth={2.6} /> },
    { key: 'refresh', render: (color: string) => <RotateCw size={11} color={color} strokeWidth={2.4} /> },
  ];
  return (
    <View style={[styles.controlWidget, { backgroundColor: colors.widgetPreviewBg }]}>
      <View style={styles.ringBox}>
        <MiniRing />
        <Text style={[styles.ringValue, { color: colors.widgetPreviewText }]}>
          {Math.round(SAMPLE_RATIO * 100)}%
        </Text>
      </View>
      <View style={[styles.flex, styles.controlBody]}>
        <Text style={[styles.microBold, { color: colors.widgetPreviewText }]} numberOfLines={1}>
          {t.setupGuide.widgetNames.androidControl}
        </Text>
        <Text style={[styles.micro, { color: colors.widgetPreviewMuted }]} numberOfLines={1}>
          {t.setupGuide.mock.todayCount(SAMPLE_DUE)}
        </Text>
        <View style={[styles.routineRow, { backgroundColor: colors.widgetPreviewGlass }]}>
          <Circle size={10} color={colors.widgetPreviewMuted} strokeWidth={2.2} />
          <Text style={[styles.micro, styles.flex, { color: colors.widgetPreviewText }]} numberOfLines={1}>
            {first.name}
          </Text>
        </View>
      </View>
      <View style={styles.controlButtons}>
        {buttons.map(({ key, render }) => (
          <View
            key={key}
            style={[
              styles.widgetButton,
              {
                backgroundColor:
                  key === 'done' && pointerOnCheck ? colors.widgetPreviewRing : colors.widgetPreviewGlass,
              },
            ]}>
            {render(colors.widgetPreviewText)}
          </View>
        ))}
      </View>
      {pointerOnCheck ? <TapPointer style={styles.pointerControlCheck} /> : null}
    </View>
  );
}

function HomeIconPlaceholder({ index }: { index: number }) {
  const { colors } = useAppTheme();
  return <View style={[styles.homeIcon, { backgroundColor: colors.input }, index % 3 === 0 && styles.homeIconAlt]} />;
}

// ── 알림: 공통 1단계 (앱 안 알림 스위치) ───────────────────

export function NotifyAppSwitchPreview() {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const timeLabel = formatTimeOfDay(SAMPLE_HOUR, 0, lang);
  const dayLabels = t.notifications.dayLabels;

  return (
    <PreviewFrame>
      <Breadcrumb parts={[t.settings.title, t.settings.notificationsTitle]} />
      <GlassSurface radius={radius.md} style={styles.appCard}>
        <View style={[styles.osRow, { borderColor: colors.primary, backgroundColor: colors.primarySoft }]}>
          <Bell size={13} color={colors.textSecondary} />
          <View style={styles.flex}>
            <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
              {t.settings.notificationsSwitch}
            </Text>
            <Text style={[styles.micro, { color: colors.textTertiary }]} numberOfLines={1}>
              {`${SAMPLE_DAYS.map((day) => dayLabels[day]).join(' · ')} · ${timeLabel}`}
            </Text>
          </View>
          <MiniToggle on />
        </View>
        <View style={styles.chipRow}>
          {NOTIFY_DAY_OPTIONS.map((day) => {
            const selected = SAMPLE_DAYS.includes(day);
            return (
              <View
                key={day}
                style={[styles.miniChip, { backgroundColor: selected ? colors.chipSelected : colors.input }]}>
                <Text
                  style={[styles.microBold, { color: selected ? colors.onChipSelected : colors.textSecondary }]}
                  numberOfLines={1}>
                  {dayLabels[day]}
                </Text>
              </View>
            );
          })}
        </View>
        <View style={styles.inlineRow}>
          <Clock size={12} color={colors.textSecondary} />
          <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
            {t.settings.notifyTime}
          </Text>
          <Text style={[styles.microBold, { color: colors.primary }]}>{timeLabel}</Text>
        </View>
      </GlassSurface>
      <TapPointer style={styles.pointerSwitch} />
    </PreviewFrame>
  );
}

// ── 알림: iOS ────────────────────────────────────────────

export function IosNotifySettingsPreview() {
  const { colors } = useAppTheme();
  const { lang, t } = useI18n();
  const app = useAppLabel();
  const m = t.setupGuide.mock;
  return (
    <PreviewFrame>
      <Breadcrumb parts={[m.settings, m.apps, app]} />
      <View style={styles.appHeader}>
        <AppIconImage size={32} />
        <Text style={[styles.headerText, { color: colors.text }]} numberOfLines={1}>
          {app}
        </Text>
      </View>
      <OsGroup>
        <OsRow
          label={m.notifications}
          value={m.notificationsValue}
          icon={<Bell size={10} color={colors.onPrimary} strokeWidth={2.6} />}
          iconColor={colors.danger}
          highlight
          divider
        />
        <OsRow
          label={t.settings.languageTitle}
          value={t.settings.languageNames[lang]}
          icon={<Globe size={10} color={colors.onPrimary} strokeWidth={2.6} />}
          iconColor={colors.primary}
        />
      </OsGroup>
      <TapPointer style={styles.pointerFirstRowRight} />
    </PreviewFrame>
  );
}

export function IosAllowPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const app = useAppLabel();
  const m = t.setupGuide.mock;
  const tiles = [
    { key: 'lock', label: m.lockScreen, render: (c: string) => <Lock size={14} color={c} /> },
    { key: 'center', label: m.notificationCenter, render: (c: string) => <Inbox size={14} color={c} /> },
    { key: 'banner', label: m.banners, render: (c: string) => <PanelTop size={14} color={c} /> },
  ];
  return (
    <PreviewFrame>
      <Breadcrumb parts={[app, m.notifications]} />
      <OsGroup>
        <OsRow label={m.allowNotifications} accessory="toggleOn" highlight />
      </OsGroup>
      <View style={styles.tileRow}>
        {tiles.map((tile) => (
          <View key={tile.key} style={[styles.styleTile, { backgroundColor: colors.input }]}>
            {tile.render(colors.textSecondary)}
            <Text style={[styles.micro, { color: colors.text }]} numberOfLines={1}>
              {tile.label}
            </Text>
            <CircleCheck size={11} color={colors.primary} strokeWidth={2.6} />
          </View>
        ))}
      </View>
      <OsGroup>
        <OsRow label={m.bannerStyle} value={m.persistent} />
      </OsGroup>
      <TapPointer style={styles.pointerToggleTop} />
    </PreviewFrame>
  );
}

export function IosFocusPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const app = useAppLabel();
  const [first] = usePresetNames();
  const m = t.setupGuide.mock;
  return (
    <PreviewFrame>
      <GlassSurface variant="clear" radius={radius.md} intensity={glass.chip} style={styles.banner}>
        <AppIconImage size={18} />
        <View style={styles.flex}>
          <Text style={[styles.microBold, { color: colors.onGlass }]} numberOfLines={1}>
            {app}
          </Text>
          <Text style={[styles.micro, { color: colors.onGlass }]} numberOfLines={1}>
            {t.notifications.titleD0(first.name)}
          </Text>
        </View>
      </GlassSurface>
      <OsGroup>
        <OsRow
          label={m.focus}
          icon={<Moon size={10} color={colors.onPrimary} strokeWidth={2.6} fill={colors.onPrimary} />}
          iconColor={colors.category['생활/가전']}
          highlight
          divider
        />
        <OsRow
          label={m.scheduledSummary}
          icon={<Clock size={10} color={colors.onPrimary} strokeWidth={2.6} />}
          iconColor={colors.warning}
          accessory="toggleOff"
        />
      </OsGroup>
      <TapPointer style={styles.pointerFocus} />
    </PreviewFrame>
  );
}

// ── 알림: Android ────────────────────────────────────────

export function AndroidPermissionPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const app = useAppLabel();
  const m = t.setupGuide.mock;
  return (
    <PreviewFrame>
      <View style={styles.dialogWrap}>
        <GlassSurface variant="thick" radius={radius.lg} style={styles.dialog}>
          <View style={[styles.dialogIcon, { backgroundColor: colors.primarySoft }]}>
            <Bell size={14} color={colors.primary} />
          </View>
          <Text style={[styles.dialogText, { color: colors.text }]} numberOfLines={2}>
            {m.permissionPrompt(app)}
          </Text>
          <View style={[styles.dialogButton, { backgroundColor: colors.primary }]}>
            <Text style={[styles.microBold, { color: colors.onPrimary }]}>{m.allow}</Text>
          </View>
          <View style={[styles.dialogButton, { backgroundColor: colors.input }]}>
            <Text style={[styles.microBold, { color: colors.textSecondary }]}>{m.dontAllow}</Text>
          </View>
        </GlassSurface>
      </View>
      <TapPointer style={styles.pointerDialog} />
    </PreviewFrame>
  );
}

export function AndroidChannelPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const app = useAppLabel();
  const m = t.setupGuide.mock;
  return (
    <PreviewFrame>
      <Breadcrumb parts={[m.apps, app, m.notifications]} />
      <OsGroup>
        <OsRow label={m.showNotifications} accessory="toggleOn" />
      </OsGroup>
      <Text style={[styles.microBold, styles.sectionLabel, { color: colors.textTertiary }]}>
        {m.categories}
      </Text>
      <OsGroup>
        <OsRow label={t.notifications.channelName} accessory="toggleOn" highlight />
      </OsGroup>
      <TapPointer style={styles.pointerChannel} />
    </PreviewFrame>
  );
}

export function AndroidBatteryPreview() {
  const { t } = useI18n();
  const app = useAppLabel();
  const m = t.setupGuide.mock;
  return (
    <PreviewFrame>
      <Breadcrumb parts={[m.apps, app, m.battery]} />
      <OsGroup>
        <OsRow label={m.unrestricted} accessory="radioOn" highlight divider />
        <OsRow label={m.optimized} accessory="radioOff" divider />
        <OsRow label={m.restricted} accessory="radioOff" />
      </OsGroup>
      <TapPointer style={styles.pointerBattery} />
    </PreviewFrame>
  );
}

// ── 위젯: iOS ────────────────────────────────────────────

export function IosEditModePreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const m = t.setupGuide.mock;
  return (
    <PreviewFrame>
      <View style={styles.editBar}>
        <GlassSurface
          variant="clear"
          radius={radius.pill}
          intensity={glass.chip}
          style={[styles.editPill, { borderColor: colors.primary }]}>
          <Text style={[styles.microBold, { color: colors.onGlass }]}>{m.edit}</Text>
        </GlassSurface>
        <GlassSurface variant="clear" radius={radius.pill} intensity={glass.chip} style={styles.editPill}>
          <Text style={[styles.microBold, { color: colors.onGlass }]}>{m.done}</Text>
        </GlassSurface>
      </View>
      <View style={styles.homeGrid}>
        {Array.from({ length: 8 }, (_, index) =>
          index === 5 ? (
            <View key={index} style={{ transform: [{ rotate: JIGGLE[index % 4] }] }}>
              <AppIconImage size={HOME_ICON} />
            </View>
          ) : (
            <View key={index} style={{ transform: [{ rotate: JIGGLE[index % 4] }] }}>
              <HomeIconPlaceholder index={index} />
            </View>
          ),
        )}
      </View>
      <GlassSurface variant="thick" radius={radius.md} style={styles.editMenu}>
        <Plus size={11} color={colors.primary} strokeWidth={2.6} />
        <Text style={[styles.microBold, { color: colors.primary }]} numberOfLines={1}>
          {m.addWidget}
        </Text>
      </GlassSurface>
      <TapPointer style={styles.pointerEditMenu} />
    </PreviewFrame>
  );
}

export function IosWidgetSearchPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const app = useAppLabel();
  return (
    <PreviewFrame>
      <View style={[styles.searchBar, { backgroundColor: colors.input }]}>
        <Search size={11} color={colors.textTertiary} />
        <Text style={[styles.micro, { color: colors.textTertiary }]} numberOfLines={1}>
          {t.setupGuide.mock.searchWidgets}
        </Text>
      </View>
      <View style={[styles.listRow, { borderColor: colors.primary, backgroundColor: colors.primarySoft }]}>
        <AppIconImage />
        <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
          {app}
        </Text>
        <ChevronRight size={12} color={colors.textTertiary} />
      </View>
      {[0.6, 0.45].map((ratio) => (
        <View key={ratio} style={styles.listRow}>
          <View style={[styles.placeholderIcon, { backgroundColor: colors.input }]} />
          <View style={[styles.placeholderBar, { backgroundColor: colors.input, width: `${ratio * 100}%` }]} />
        </View>
      ))}
      <TapPointer style={styles.pointerListRow} />
    </PreviewFrame>
  );
}

export function IosWidgetChoosePreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const app = useAppLabel();
  const m = t.setupGuide.mock;
  return (
    <PreviewFrame>
      <View style={styles.chooseHeader}>
        <AppIconImage size={16} />
        <Text style={[styles.microBold, { color: colors.text }]} numberOfLines={1}>
          {app}
        </Text>
      </View>
      <View style={styles.chooseBody}>
        <RoutineWidgetMock firstDone={false} />
        <View style={[styles.flex, styles.chooseInfo]}>
          <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
            {t.setupGuide.widgetNames.iosRoutine}
          </Text>
          <Text style={[styles.micro, { color: colors.textTertiary }]} numberOfLines={1}>
            {m.sizeSmall}
          </Text>
          <View style={styles.dots}>
            {[0, 1, 2].map((dot) => (
              <View
                key={dot}
                style={[styles.dot, { backgroundColor: dot === 0 ? colors.text : colors.input }]}
              />
            ))}
          </View>
          <View style={[styles.addButton, { backgroundColor: colors.primary }]}>
            <Plus size={11} color={colors.onPrimary} strokeWidth={2.8} />
            <Text style={[styles.microBold, { color: colors.onPrimary }]} numberOfLines={1}>
              {m.addWidget}
            </Text>
          </View>
        </View>
      </View>
      <TapPointer style={styles.pointerAddButton} />
    </PreviewFrame>
  );
}

export function IosWidgetUsePreview() {
  return (
    <PreviewFrame>
      <View style={styles.widgetRow}>
        <View>
          <RoutineWidgetMock />
          <TapPointer style={styles.pointerRoutineCheck} />
        </View>
        <RingWidgetMock />
      </View>
    </PreviewFrame>
  );
}

// ── 위젯: Android ────────────────────────────────────────

export function AndroidLongPressPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const m = t.setupGuide.mock;
  const tiles = [
    { key: 'wallpaper', label: m.wallpaper, render: (c: string) => <ImageIcon size={14} color={c} /> },
    { key: 'widgets', label: m.widgets, render: (c: string) => <LayoutGrid size={14} color={c} /> },
    { key: 'settings', label: m.homeSettings, render: (c: string) => <Settings size={14} color={c} /> },
  ];
  return (
    <PreviewFrame>
      <View style={[styles.homeGrid, styles.dimmed]}>
        {Array.from({ length: 4 }, (_, index) => (
          <HomeIconPlaceholder key={index} index={index} />
        ))}
      </View>
      <View style={styles.flex} />
      <View style={styles.tileRow}>
        {tiles.map((tile) => {
          const active = tile.key === 'widgets';
          return (
            <View
              key={tile.key}
              style={[
                styles.styleTile,
                { backgroundColor: active ? colors.primarySoft : colors.input },
                active && { borderColor: colors.primary },
              ]}>
              {tile.render(active ? colors.primary : colors.textSecondary)}
              <Text
                style={[styles.microBold, { color: active ? colors.primary : colors.text }]}
                numberOfLines={1}>
                {tile.label}
              </Text>
            </View>
          );
        })}
      </View>
      <TapPointer style={styles.pointerTileCenter} />
    </PreviewFrame>
  );
}

export function AndroidWidgetListPreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const app = useAppLabel();
  const names = t.setupGuide.widgetNames;
  return (
    <PreviewFrame>
      <View style={[styles.searchBar, { backgroundColor: colors.input }]}>
        <Search size={11} color={colors.textTertiary} />
        <Text style={[styles.micro, { color: colors.textTertiary }]} numberOfLines={1}>
          {app}
        </Text>
      </View>
      <View style={[styles.listRow, { borderColor: colors.primary, backgroundColor: colors.primarySoft }]}>
        <AppIconImage />
        <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
          {app}
        </Text>
        <Text style={[styles.microBold, { color: colors.textTertiary }]}>2</Text>
        <ChevronDown size={12} color={colors.textTertiary} />
      </View>
      <View style={styles.thumbRow}>
        <View style={styles.thumbItem}>
          <View style={[styles.thumbWide, { backgroundColor: colors.widgetPreviewBg }]} />
          <Text style={[styles.micro, { color: colors.text }]} numberOfLines={1}>
            {`${names.androidControl} 4×2`}
          </Text>
        </View>
        <View style={styles.thumbItem}>
          <View style={[styles.thumbSquare, { backgroundColor: colors.widgetPreviewBg }]} />
          <Text style={[styles.micro, { color: colors.text }]} numberOfLines={1}>
            {`${names.androidAchievement} 2×2`}
          </Text>
        </View>
      </View>
      <TapPointer style={styles.pointerListRow} />
    </PreviewFrame>
  );
}

export function AndroidWidgetPlacePreview() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  return (
    <PreviewFrame>
      <View style={[styles.homeGrid, styles.dimmed]}>
        {Array.from({ length: 4 }, (_, index) => (
          <HomeIconPlaceholder key={index} index={index} />
        ))}
      </View>
      <View style={[styles.dropZone, { borderColor: colors.primary }]}>
        <ControlWidgetMock />
      </View>
      <View style={styles.dragHint}>
        <Hand size={20} color={colors.primary} fill={colors.primarySoft} strokeWidth={2} />
        <View style={[styles.bubble, { backgroundColor: colors.chipSelected }]}>
          <Text style={[styles.microBold, { color: colors.onChipSelected }]} numberOfLines={1}>
            {t.setupGuide.mock.holdAndDrag}
          </Text>
        </View>
      </View>
    </PreviewFrame>
  );
}

export function AndroidWidgetUsePreview() {
  return (
    <PreviewFrame>
      <View style={styles.flex} />
      <ControlWidgetMock pointerOnCheck />
      <View style={styles.flex} />
    </PreviewFrame>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  micro: {
    fontSize: fontSize.micro,
    fontWeight: fontWeight.medium,
  },
  microBold: {
    fontSize: fontSize.micro,
    fontWeight: fontWeight.bold,
  },
  appIcon: {
    resizeMode: 'cover',
  },
  toggle: {
    width: TOGGLE_WIDTH,
    height: TOGGLE_HEIGHT,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xxs,
    justifyContent: 'center',
  },
  toggleOn: {
    alignItems: 'flex-end',
  },
  toggleOff: {
    alignItems: 'flex-start',
  },
  toggleKnob: {
    width: TOGGLE_KNOB,
    height: TOGGLE_KNOB,
    borderRadius: TOGGLE_KNOB / 2,
  },
  radio: {
    width: RADIO_SIZE,
    height: RADIO_SIZE,
    borderRadius: RADIO_SIZE / 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: RADIO_DOT,
    height: RADIO_DOT,
    borderRadius: RADIO_DOT / 2,
  },
  pointer: {
    position: 'absolute',
  },
  osGroup: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
  },
  osRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  rowIcon: {
    width: ROW_ICON,
    height: ROW_ICON,
    borderRadius: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    fontSize: fontSize.tiny,
    fontWeight: fontWeight.semibold,
  },
  rowValue: {
    maxWidth: '40%',
  },
  sectionLabel: {
    marginLeft: spacing.sm,
  },
  appCard: {
    padding: spacing.sm,
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  miniChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs + 1,
    borderRadius: radius.pill,
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.heavy,
  },
  tileRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  styleTile: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingVertical: spacing.xs + 1,
    paddingHorizontal: spacing.xs,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  dialogWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialog: {
    width: '78%',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  dialogIcon: {
    width: APP_ICON_SIZE + spacing.xs,
    height: APP_ICON_SIZE + spacing.xs,
    borderRadius: (APP_ICON_SIZE + spacing.xs) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogText: {
    fontSize: fontSize.tiny,
    fontWeight: fontWeight.semibold,
    textAlign: 'center',
  },
  dialogButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
  },
  editBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  editPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  editMenu: {
    position: 'absolute',
    top: spacing.huge,
    left: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  homeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    rowGap: spacing.md,
    paddingTop: spacing.sm,
  },
  homeIcon: {
    width: HOME_ICON,
    height: HOME_ICON,
    borderRadius: HOME_ICON * 0.23,
  },
  homeIconAlt: {
    opacity: 0.6,
  },
  dimmed: {
    opacity: 0.5,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.sm,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  placeholderIcon: {
    width: APP_ICON_SIZE,
    height: APP_ICON_SIZE,
    borderRadius: APP_ICON_SIZE * 0.23,
  },
  placeholderBar: {
    height: spacing.sm,
    borderRadius: radius.pill,
  },
  chooseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  chooseBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  chooseInfo: {
    gap: spacing.xs,
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  dot: {
    width: spacing.xs + 1,
    height: spacing.xs + 1,
    borderRadius: radius.pill,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
  },
  widgetRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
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
  routineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  ringBox: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    position: 'absolute',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.heavy,
    fontVariant: ['tabular-nums'],
  },
  controlWidget: {
    height: CONTROL_WIDGET_HEIGHT,
    borderRadius: radius.lg,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  controlBody: {
    gap: spacing.xxs + 1,
  },
  controlButtons: {
    gap: spacing.xs,
  },
  widgetButton: {
    width: WIDGET_BUTTON,
    height: WIDGET_BUTTON,
    borderRadius: WIDGET_BUTTON / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  thumbItem: {
    gap: spacing.xxs,
    flexShrink: 1,
  },
  thumbWide: {
    width: 92,
    height: 44,
    borderRadius: radius.sm,
  },
  thumbSquare: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
  },
  dropZone: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.lg + spacing.xs,
    padding: spacing.xs,
    marginTop: spacing.xs,
  },
  dragHint: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  bubble: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  // 손가락 위치 (프레임 기준)
  pointerSwitch: {
    right: spacing.lg,
    top: 44,
  },
  pointerFirstRowRight: {
    right: spacing.xxl,
    top: 92,
  },
  pointerToggleTop: {
    right: spacing.lg,
    top: 40,
  },
  pointerFocus: {
    right: spacing.xxl,
    top: 80,
  },
  pointerDialog: {
    right: '28%',
    top: 120,
  },
  pointerChannel: {
    right: spacing.lg,
    top: 112,
  },
  pointerBattery: {
    right: spacing.xl,
    top: 40,
  },
  pointerEditMenu: {
    left: spacing.huge + spacing.xxl,
    top: 72,
  },
  pointerListRow: {
    right: spacing.huge,
    top: 50,
  },
  pointerAddButton: {
    right: spacing.huge,
    top: 120,
  },
  pointerRoutineCheck: {
    left: spacing.md,
    top: 58,
  },
  pointerControlCheck: {
    right: spacing.xxs,
    top: 40,
  },
  pointerTileCenter: {
    left: '47%',
    bottom: spacing.xs,
  },
});
