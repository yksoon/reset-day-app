import * as Linking from 'expo-linking';
import { Lightbulb, Settings } from 'lucide-react-native';
import { useState, type ComponentType, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSize, fontWeight, radius, spacing, useAppTheme } from '@/constants/theme';
import type { Messages } from '@/i18n/messages/ko';
import { useI18n } from '@/i18n/useI18n';
import { getAppDisplayName } from '@/utils/appVersion';

import { GlassSurface } from './GlassSurface';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';
import {
  AndroidBatteryPreview,
  AndroidChannelPreview,
  AndroidLongPressPreview,
  AndroidPermissionPreview,
  AndroidWidgetListPreview,
  AndroidWidgetPlacePreview,
  AndroidWidgetUsePreview,
  IosAllowPreview,
  IosEditModePreview,
  IosFocusPreview,
  IosNotifySettingsPreview,
  IosWidgetChoosePreview,
  IosWidgetSearchPreview,
  IosWidgetUsePreview,
  NotifyAppSwitchPreview,
} from './SetupGuidePreviews';
import { SheetModal } from './SheetModal';

export type SetupGuideTopic = 'notifications' | 'widgets';
type GuidePlatform = 'ios' | 'android';

interface SetupGuideModalProps {
  visible: boolean;
  topic: SetupGuideTopic;
  onClose: () => void;
}

interface GuideStep {
  key: string;
  title: string;
  desc: string;
  Preview: ComponentType;
}

/**
 * 설정 가이드 — 알림 설정 방법 / 홈 화면 위젯 추가 방법 (설정 > 앱 정보에서 연다).
 * 상단 세그먼트로 iPhone·Android 가이드를 고른다 (기본값은 지금 기기의 OS).
 * 단일 화면 원칙에 따라 라우트가 아니라 SheetModal이며, 단계마다 OS 화면을 축소한 일러스트(SetupGuidePreviews)를 붙인다.
 */
export function SetupGuideModal({ visible, topic, onClose }: SetupGuideModalProps) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const [platform, setPlatform] = useState<GuidePlatform>(
    Platform.OS === 'android' ? 'android' : 'ios',
  );

  const g = t.setupGuide;
  const app = getAppDisplayName(t.appName);
  const steps = buildSteps(t, topic, platform, app);
  const tip =
    topic === 'notifications' ? g.notifications[platform].tip : g.widgets[platform].tip;
  const appLabelNote = app === t.appName ? '' : g.appLabelNote(app);

  const platformOptions: readonly SegmentOption<GuidePlatform>[] = [
    { value: 'ios', label: g.platforms.ios },
    { value: 'android', label: g.platforms.android },
  ];

  // 알림 가이드는 기기 설정 바로가기(iOS: 앱 설정 화면 / Android: 앱 정보), 위젯 가이드는 닫기.
  // 다른 OS 가이드를 보고 있을 때는 이 기기의 설정을 여는 버튼이 어색하므로 닫기로 둔다.
  const showOpenSettings = topic === 'notifications' && platform === currentPlatform();
  const footer: ReactNode = (
    <Pressable
      accessibilityRole="button"
      onPress={showOpenSettings ? () => void Linking.openSettings() : onClose}
      style={({ pressed }) => [
        styles.footerButton,
        { backgroundColor: colors.primary, opacity: pressed ? 0.75 : 1 },
      ]}>
      {showOpenSettings ? <Settings size={18} color={colors.onPrimary} /> : null}
      <Text style={[styles.footerText, { color: colors.onPrimary }]}>
        {showOpenSettings ? g.openDeviceSettings : g.done}
      </Text>
    </Pressable>
  );

  return (
    <SheetModal
      visible={visible}
      eyebrow={g.eyebrow}
      title={g.titles[topic]}
      onClose={onClose}
      footer={footer}>
      <Text style={[styles.intro, { color: colors.textSecondary }]}>{g.intros[topic]}</Text>
      <SegmentedControl
        accessibilityLabel={g.platformA11y}
        options={platformOptions}
        value={platform}
        onChange={setPlatform}
      />
      {appLabelNote ? (
        <Text style={[styles.note, { color: colors.textTertiary }]}>{appLabelNote}</Text>
      ) : null}

      {steps.map(({ key, title, desc, Preview }, index) => (
        <GlassSurface key={`${platform}-${key}`} style={styles.card}>
          <Preview />
          <View style={styles.titleRow}>
            <View style={[styles.stepBadge, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.stepBadgeText, { color: colors.primary }]}>
                {t.onboarding.stepLabel(index + 1, steps.length)}
              </Text>
            </View>
            <Text accessibilityRole="header" style={[styles.stepTitle, { color: colors.text }]}>
              {title}
            </Text>
          </View>
          <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>{desc}</Text>
        </GlassSurface>
      ))}

      <GlassSurface style={styles.tipCard}>
        <View style={styles.tipTitleRow}>
          <Lightbulb size={16} color={colors.warning} />
          <Text style={[styles.tipTitle, { color: colors.text }]}>{g.tipTitle}</Text>
        </View>
        <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>{tip}</Text>
      </GlassSurface>
    </SheetModal>
  );
}

function currentPlatform(): GuidePlatform | null {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  return null;
}

function buildSteps(
  t: Messages,
  topic: SetupGuideTopic,
  platform: GuidePlatform,
  app: string,
): GuideStep[] {
  const g = t.setupGuide;
  const names = g.widgetNames;
  if (topic === 'notifications') {
    if (platform === 'ios') {
      const s = g.notifications.ios.steps;
      return [
        { key: 'appSwitch', title: s.appSwitch.title, desc: s.appSwitch.desc(), Preview: NotifyAppSwitchPreview },
        { key: 'openSettings', title: s.openSettings.title, desc: s.openSettings.desc(app), Preview: IosNotifySettingsPreview },
        { key: 'allow', title: s.allow.title, desc: s.allow.desc(), Preview: IosAllowPreview },
        { key: 'focus', title: s.focus.title, desc: s.focus.desc(app), Preview: IosFocusPreview },
      ];
    }
    const s = g.notifications.android.steps;
    return [
      { key: 'appSwitch', title: s.appSwitch.title, desc: s.appSwitch.desc(), Preview: NotifyAppSwitchPreview },
      { key: 'permission', title: s.permission.title, desc: s.permission.desc(), Preview: AndroidPermissionPreview },
      {
        key: 'channel',
        title: s.channel.title,
        desc: s.channel.desc(app, t.notifications.channelName),
        Preview: AndroidChannelPreview,
      },
      { key: 'battery', title: s.battery.title, desc: s.battery.desc(app), Preview: AndroidBatteryPreview },
    ];
  }
  if (platform === 'ios') {
    const s = g.widgets.ios.steps;
    return [
      { key: 'editMode', title: s.editMode.title, desc: s.editMode.desc(), Preview: IosEditModePreview },
      { key: 'search', title: s.search.title, desc: s.search.desc(app), Preview: IosWidgetSearchPreview },
      {
        key: 'choose',
        title: s.choose.title,
        desc: s.choose.desc(names.iosRoutine, names.iosDashboard),
        Preview: IosWidgetChoosePreview,
      },
      { key: 'use', title: s.use.title, desc: s.use.desc(names.iosRoutine), Preview: IosWidgetUsePreview },
    ];
  }
  const s = g.widgets.android.steps;
  return [
    { key: 'longPress', title: s.longPress.title, desc: s.longPress.desc(), Preview: AndroidLongPressPreview },
    { key: 'find', title: s.find.title, desc: s.find.desc(app), Preview: AndroidWidgetListPreview },
    {
      key: 'place',
      title: s.place.title,
      desc: s.place.desc(names.androidControl, names.androidAchievement),
      Preview: AndroidWidgetPlacePreview,
    },
    { key: 'use', title: s.use.title, desc: s.use.desc(), Preview: AndroidWidgetUsePreview },
  ];
}

const styles = StyleSheet.create({
  intro: {
    fontSize: fontSize.md,
    lineHeight: 22,
  },
  note: {
    fontSize: fontSize.xs,
    lineHeight: 17,
    marginHorizontal: spacing.xs,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
  },
  stepBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  stepTitle: {
    flex: 1,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  stepDesc: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  tipCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  tipTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  tipTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  footerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
  },
  footerText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
});
