import { NativeTabs } from 'expo-router/native-tabs';
import { useEffect } from 'react';

import { useAppTheme } from '@/constants/theme';
import { useToday } from '@/hooks/useToday';
import { useI18n } from '@/i18n/useI18n';
import { useConsumableStore } from '@/store/useConsumableStore';

/**
 * 하단 탭: [소모품] [구독] [설정] — expo-router Native Tabs (iOS 시스템 탭 바 / Android Material 하단 바).
 * 탭 전환과 무관하게 한 번만 실행되어야 하는 effect는 여기에 둔다.
 */
export default function TabsLayout() {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const today = useToday();
  const rollSubscriptions = useConsumableStore((state) => state.rollSubscriptions);

  // 결제일이 지난 구독의 다음 결제일 갱신 (진입 시 1회 + 자정이 지나 today가 바뀔 때, 멱등)
  useEffect(() => {
    void rollSubscriptions(today);
  }, [rollSubscriptions, today]);

  return (
    // iOS: 시스템 Liquid Glass 탭 바를 그대로 쓰고 틴트만 차콜(onGlass)로 준다 (커스텀 배경·블러 금지).
    // Android: Material 하단 바에만 theme 토큰 배경·인디케이터를 준다 (iOS 26+에서는 무시됨).
    <NativeTabs
      tintColor={colors.onGlass}
      backgroundColor={colors.background}
      indicatorColor={colors.input}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t.tabs.consumables}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="shippingbox" md="inventory_2" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="subscriptions">
        <NativeTabs.Trigger.Label>{t.tabs.subscriptions}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="creditcard" md="credit_card" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{t.tabs.settings}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape" md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
