import { DarkTheme, DefaultTheme, Slot, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { palette, useAppTheme } from '@/constants/theme';
import { useConsumableStore } from '@/store/useConsumableStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { initializeAds } from '@/utils/admob';
import { loadAffiliateConfig } from '@/utils/affiliate';
import {
  configureNotificationHandler,
  ensureAndroidChannel,
  requestNotificationPermission,
} from '@/utils/notifications';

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

  // 제휴 링크 원격 설정 (실패 시 로컬 폴백, 앱 사용을 막지 않음)
  // AdMob SDK 초기화 (Expo Go에서는 아무것도 하지 않음)
  useEffect(() => {
    void loadAffiliateConfig();
    void initializeAds();
  }, []);

  // 하이드레이션 완료 후: 권한/채널 준비 → 저장된 전체 품목 알림 재동기화 (기기 변경 대비)
  useEffect(() => {
    if (!hasHydrated) return;
    void SplashScreen.hideAsync();
    void (async () => {
      await ensureAndroidChannel();
      await requestNotificationPermission();
      await resyncNotifications();
    })();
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
