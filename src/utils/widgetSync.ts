import { AppState } from 'react-native';

import ResetDayWidget from '../../modules/reset-day-widget';

import { useConsumableStore } from '@/store/useConsumableStore';

import { buildWidgetSnapshot, parsePendingActions } from './widgetSnapshot';

/**
 * 앱 ↔ 홈 화면 위젯 동기화 (설계: docs/widgets/ARCHITECTURE.md §1).
 *
 * - 앱 → 위젯: 품목이 바뀔 때마다 스냅샷 JSON을 공유 저장소에 쓰고 위젯을 다시 그린다.
 * - 위젯 → 앱: 앱 실행·복귀 때 위젯 액션 큐를 비우며 store 액션으로 반영한다 (→ 알림 전체 재예약).
 * - Expo Go·웹(네이티브 모듈 없음)에서는 dailyLog 기록만 하고 나머지는 아무것도 하지 않는다.
 *
 * 하이드레이션 이후 1회 호출하고, 반환된 함수로 정리한다.
 */
export function startWidgetSync(): () => void {
  let disposed = false;

  const push = async () => {
    const { items, dailyLog } = useConsumableStore.getState();
    if (!ResetDayWidget) return;
    try {
      await ResetDayWidget.setSnapshot(JSON.stringify(buildWidgetSnapshot(items, dailyLog)));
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
    await push();
  };

  const unsubscribeStore = useConsumableStore.subscribe((state, prev) => {
    if (state.items === prev.items) return;
    useConsumableStore.getState().recordDailyLog();
    void push();
  });
  const appStateSubscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') void sync();
  });
  void sync();

  return () => {
    disposed = true;
    unsubscribeStore();
    appStateSubscription.remove();
  };
}
