import { AppState } from 'react-native';

import ResetDayWidget from '../../modules/reset-day-widget';

import { resolveLanguage } from '@/i18n';
import { useConsumableStore } from '@/store/useConsumableStore';
import { useSettingsStore } from '@/store/useSettingsStore';

import { buildWidgetSnapshot, parsePendingActions } from './widgetSnapshot';

/**
 * 앱 ↔ 홈 화면 위젯 동기화 (설계: docs/widgets/ARCHITECTURE.md §1).
 *
 * - 앱 → 위젯: 품목·언어가 바뀔 때마다 스냅샷 JSON을 공유 저장소에 쓰고 위젯을 다시 그린다.
 *   (위젯 고정 문구는 스냅샷의 language로 현지화된다. 'system' 설정은 기기 언어로 풀어서 보낸다)
 * - 위젯 → 앱: 앱 실행·복귀 때 위젯 액션 큐를 비우며 store 액션으로 반영한다 (→ 알림 전체 재예약).
 * - Expo Go·웹(네이티브 모듈 없음)에서는 dailyLog 기록만 하고 나머지는 아무것도 하지 않는다.
 *
 * 하이드레이션 이후 1회 호출하고, 반환된 함수로 정리한다.
 */
export function startWidgetSync(): () => void {
  let disposed = false;

  const syncWidgetSnapshot = async () => {
    const { items, dailyLog } = useConsumableStore.getState();
    if (!ResetDayWidget) return;
    const language = resolveLanguage(useSettingsStore.getState().language);
    try {
      await ResetDayWidget.setSnapshot(JSON.stringify(buildWidgetSnapshot(items, dailyLog, language)));
      await ResetDayWidget.reloadAll();
    } catch (error) {
      console.warn('[widget] 스냅샷 전송 실패', error);
    }
  };

  /** 위젯 큐 반영 → 오늘 기록 → 최신 스냅샷 전송 */
  const sync = async () => {
    if (disposed) return;
    if (ResetDayWidget) {
      try {
        const actions = parsePendingActions(await ResetDayWidget.takePendingActions());
        if (actions.length > 0) await useConsumableStore.getState().applyWidgetActions(actions);
      } catch (error) {
        console.warn('[widget] 위젯 액션 반영 실패', error);
      }
    }
    useConsumableStore.getState().recordDailyLog();
    await syncWidgetSnapshot();
  };

  const unsubscribeStore = useConsumableStore.subscribe((state, prev) => {
    if (state.items === prev.items) return;
    useConsumableStore.getState().recordDailyLog();
    void syncWidgetSnapshot();
  });
  // 설정 > 언어 변경 → 위젯 문구도 새 언어로 (기기 언어 변경은 앱 복귀 시 sync가 반영)
  const unsubscribeSettings = useSettingsStore.subscribe((state, prev) => {
    if (state.language !== prev.language) void syncWidgetSnapshot();
  });
  const appStateSubscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') void sync();
  });
  void sync();

  return () => {
    disposed = true;
    unsubscribeStore();
    unsubscribeSettings();
    appStateSubscription.remove();
  };
}
