import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { palette, useAppTheme } from '@/constants/theme';
import { useConsumableStore } from '@/store/useConsumableStore';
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
  const hasHydrated = useConsumableStore((state) => state.hasHydrated);
  const resyncNotifications = useConsumableStore((state) => state.resyncNotifications);

  // 제휴 링크 원격 설정 (실패 시 로컬 폴백, 앱 사용을 막지 않음)
  useEffect(() => {
    void loadAffiliateConfig();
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
      <Stack screenOptions={{ headerShown: false }} />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}
