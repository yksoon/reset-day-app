import { DarkTheme, DefaultTheme, Slot, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { palette, useAppTheme } from '@/constants/theme';
import { getCurrentLanguage } from '@/i18n/useI18n';
import { useConsumableStore } from '@/store/useConsumableStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { initializeAds } from '@/utils/adsConsent';
import { loadAffiliateConfig } from '@/utils/affiliate';
import {
  configureNotificationHandler,
  ensureAndroidChannel,
  requestNotificationPermission,
} from '@/utils/notifications';
import { startWidgetSync } from '@/utils/widgetSync';

void SplashScreen.preventAutoHideAsync();
configureNotificationHandler();

const lightNavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: palette.light.primary,
    background: palette.light.background,
    card: palette.light.card,
    text: palette.light.text,
    border: palette.light.border,
  },
};

const darkNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: palette.dark.primary,
    background: palette.dark.background,
    card: palette.dark.card,
    text: palette.dark.text,
    border: palette.dark.border,
  },
};

export default function RootLayout() {
  const { isDark } = useAppTheme();
  const itemsHydrated = useConsumableStore((state) => state.hasHydrated);
  // 테마 설정이 복원되기 전에 그리면 시스템 테마로 한 번 깜빡이므로 함께 기다린다
  const settingsHydrated = useSettingsStore((state) => state.hasHydrated);
  const hasHydrated = itemsHydrated && settingsHydrated;
  const resyncNotifications = useConsumableStore((state) => state.resyncNotifications);
  const hasSeenOnboarding = useSettingsStore((state) => state.hasSeenOnboarding);

  // 제휴 링크 원격 설정 (실패 시 로컬 폴백, 앱 사용을 막지 않음)
  // AdMob SDK 초기화 (Expo Go에서는 아무것도 하지 않음)
  useEffect(() => {
    void loadAffiliateConfig();
    void initializeAds();
  }, []);

  // 하이드레이션 완료 후: 권한/채널 준비 → 저장된 전체 품목 알림 재동기화 (기기 변경 대비)
  // 최초 실행 가이드가 떠 있는 동안에는 시스템 알림 권한 팝업이 가이드를 가리므로,
  // 권한 요청은 가이드를 닫은 뒤(hasSeenOnboarding → true)로 미룬다. 그때 이 effect가 다시 돈다.
  useEffect(() => {
    if (!hasHydrated) return;
    void SplashScreen.hideAsync();
    void (async () => {
      await ensureAndroidChannel(getCurrentLanguage());
      if (hasSeenOnboarding) await requestNotificationPermission();
      await resyncNotifications();
    })();
  }, [hasHydrated, hasSeenOnboarding, resyncNotifications]);

  // 홈 화면 위젯 동기화: 위젯에서 누른 '교체 완료' 반영 + 품목 변경 시 위젯 갱신 (네이티브 모듈 없으면 기록만)
  useEffect(() => {
    if (!hasHydrated) return;
    return startWidgetSync();
  }, [hasHydrated]);

  // 알림 설정(ON/OFF·시점·시각)이나 언어가 바뀌면 전체 품목 알림을 새 기준(문구 언어 포함)으로 즉시 재예약한다.
  // 하이드레이션 이후에만 구독하므로 설정 복원 자체로는 트리거되지 않는다 (위 effect가 1회 동기화).
  useEffect(() => {
    if (!hasHydrated) return;
    return useSettingsStore.subscribe((state, prev) => {
      if (
        state.notificationsEnabled !== prev.notificationsEnabled ||
        state.notifyDaysBefore !== prev.notifyDaysBefore ||
        state.notifyHour !== prev.notifyHour ||
        state.notifyMinute !== prev.notifyMinute
      ) {
        void resyncNotifications();
      } else if (state.language !== prev.language) {
        // Android 채널 이름도 새 언어로 갱신한 뒤 재예약
        void ensureAndroidChannel(getCurrentLanguage()).then(() => resyncNotifications());
      }
    });
  }, [hasHydrated, resyncNotifications]);

  if (!hasHydrated) return null;

  return (
    <ThemeProvider value={isDark ? darkNavTheme : lightNavTheme}>
      {/*
        단일 화면 앱이라 네이티브 Stack(react-native-screens) 대신 Slot으로 라우트를 직접 렌더링한다.
        Stack은 headerShown: false여도 숨겨진 네이티브 내비게이션 바(UINavigationBar)가 남아
        iOS 상단 영역 터치를 가로챌 수 있다 → 내비게이터·헤더 자체를 없애 원천 차단.
        (화면을 추가해 스택 이동이 필요해지면 Stack + screenOptions={{ headerShown: false }}로 되돌린다)
      */}
      <Slot />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}
