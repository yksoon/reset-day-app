import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ConsumableDraft, ConsumableItem, ConsumablePreset } from '@/types/consumable';
import type { WidgetPendingAction } from '@/types/widget';
import { buildItem, isSubscription, itemToDraft, rollSubscriptionItems } from '@/utils/consumable';
import { isBeforeDateString, isValidDateString, todayString } from '@/utils/date';
import { rescheduleAllNotifications } from '@/utils/notifications';
import { updateDailyLog } from '@/utils/widgetSnapshot';

import { selectNotificationPreferences, useSettingsStore } from './useSettingsStore';

export const STORAGE_KEY = 'reset-day-storage';
/**
 * v2: 품목 알림 ID 단일(notificationId) → 다중(notificationIds)
 * v3: 전면 광고 제거 → '오늘 교체 완료' 누적 카운터(replaceCount) 삭제
 * v4: 위젯 스트릭용 dailyLog 추가
 * v5: 카테고리 '구독' + subscription 필드 (구독인데 subscription 없는 항목은 '기타'로 강등)
 */
export const STORAGE_VERSION = 5;

interface PersistedState {
  items: ConsumableItem[];
  /**
   * 'yyyy-MM-dd' → 그날 '지연 0'이었는가 (앱이 관찰한 마지막 값). 위젯 연속 스트릭 계산용.
   * 기기 종속 통계라 백업 JSON에는 넣지 않는다.
   */
  dailyLog: Record<string, boolean>;
}

interface ConsumableState extends PersistedState {
  hasHydrated: boolean;
  addItem: (draft: ConsumableDraft) => Promise<ConsumableItem>;
  addFromPreset: (preset: ConsumablePreset) => Promise<ConsumableItem>;
  updateItem: (id: string, draft: ConsumableDraft) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  /** 교체 완료 처리: 마지막 교체일 = 오늘 → 다음 주기 재계산 */
  markReplacedToday: (id: string) => Promise<void>;
  /** 결제일이 지난 구독의 다음 결제일을 다시 계산하고 알림을 재예약 (멱등). 바뀐 게 없으면 아무것도 하지 않는다 */
  rollSubscriptions: (today?: string) => Promise<void>;
  /** 백업 복원: 전체 덮어쓰기 후 알림 일괄 재예약 */
  importItems: (items: ConsumableItem[]) => Promise<void>;
  /**
   * 위젯에서 누른 '교체 완료'를 반영한다 (앱 실행·복귀 시 큐에서 꺼낸 것).
   * 같은 품목이 이미 그날(또는 이후)로 교체돼 있으면 건너뛴다 → 같은 액션이 두 번 와도 한 번만 반영.
   */
  applyWidgetActions: (actions: WidgetPendingAction[]) => Promise<void>;
  /** 오늘의 '지연 0' 여부를 dailyLog에 기록 (앱 실행·복귀·품목 변경 시) */
  recordDailyLog: () => void;
  /**
   * 저장된 모든 품목의 알림을 현재 알림 설정 기준으로 전체 재예약
   * (앱 시작 / 품목 변경 / 복원 / 알림 설정 변경 시).
   */
  resyncNotifications: () => Promise<void>;
}

/** v1 품목(단일 notificationId) → v2 품목(notificationIds). 실제 예약 정리는 전체 재예약이 담당 */
function migrateItem(raw: ConsumableItem): ConsumableItem {
  const { notificationId, ...rest } = raw;
  if (rest.category === '구독' && !rest.subscription) rest.category = '기타';
  const ids = Array.isArray(rest.notificationIds)
    ? rest.notificationIds.filter((value): value is string => typeof value === 'string')
    : notificationId
      ? [notificationId]
      : [];
  return { ...rest, notificationIds: ids };
}

function sanitizeDailyLog(value: unknown): Record<string, boolean> {
  if (typeof value !== 'object' || value === null) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, boolean] => isValidDateString(entry[0]) && typeof entry[1] === 'boolean',
    ),
  );
}

export const useConsumableStore = create<ConsumableState>()(
  persist(
    (set, get) => {
      /**
       * 상태 변경 후 전체 알림 재예약. iOS 64개 제한 때문에 어떤 알림을 예약할지는
       * 전체 품목을 함께 보고 정해야 하므로 단건 예약 대신 항상 전체 재예약을 쓴다.
       * 결과 반영 시 그 사이 수정/삭제된 품목(스냅샷과 다른 객체)은 건너뛴다 —
       * 해당 변경이 다시 요청한 재예약이 곧 실행되어 최종 상태를 맞춘다.
       */
      const resync = async () => {
        const result = await rescheduleAllNotifications(() => ({
          items: get().items,
          preferences: selectNotificationPreferences(useSettingsStore.getState()),
        }));
        const snapshot = new Set(result.items);
        set((state) => ({
          items: state.items.map((item) =>
            snapshot.has(item) ? { ...item, notificationIds: result.ids[item.id] ?? [] } : item,
          ),
        }));
      };

      const addItem = async (draft: ConsumableDraft) => {
        const item = buildItem(draft);
        set((state) => ({ items: [...state.items, item] }));
        await resync();
        return item;
      };

      return {
        items: [],
        dailyLog: {},
        hasHydrated: false,

        addItem,

        addFromPreset: (preset) =>
          addItem({
            name: preset.name,
            category: preset.category,
            iconName: preset.iconName,
            cycleDays: preset.cycleDays,
            lastReplacedDate: todayString(),
          }),

        updateItem: async (id, draft) => {
          const previous = get().items.find((item) => item.id === id);
          if (!previous) return;
          const updated = buildItem(draft, id, previous.notificationIds);
          set((state) => ({
            items: state.items.map((item) => (item.id === id ? updated : item)),
          }));
          await resync();
        },

        removeItem: async (id) => {
          if (!get().items.some((item) => item.id === id)) return;
          set((state) => ({ items: state.items.filter((item) => item.id !== id) }));
          // 전체 취소 후 남은 품목만 재예약 → 삭제된 품목의 알림이 모두 사라진다
          await resync();
        },

        markReplacedToday: async (id) => {
          const previous = get().items.find((item) => item.id === id);
          if (!previous || isSubscription(previous)) return;

          const updated = buildItem(
            { ...itemToDraft(previous), lastReplacedDate: todayString() },
            id,
            previous.notificationIds,
          );
          set((state) => ({
            items: state.items.map((item) => (item.id === id ? updated : item)),
          }));
          await resync();
        },

        rollSubscriptions: async (today = todayString()) => {
          const current = get().items;
          const rolled = rollSubscriptionItems(current, today);
          if (rolled === current) return;
          set({ items: rolled });
          await resync();
        },

        importItems: async (items) => {
          set({ items: items.map((item) => ({ ...migrateItem(item), notificationIds: [] })) });
          await resync();
        },

        applyWidgetActions: async (actions) => {
          const today = todayString();
          let changed = false;
          let items = get().items;
          for (const action of actions) {
            const previous = items.find((item) => item.id === action.itemId);
            // 삭제된 품목·미래 날짜·이미 그날 이후 교체된 품목은 건너뛴다
            if (!previous || isSubscription(previous) || isBeforeDateString(today, action.date)) continue;
            if (!isBeforeDateString(previous.lastReplacedDate, action.date)) continue;
            const updated = buildItem(
              { ...itemToDraft(previous), lastReplacedDate: action.date },
              previous.id,
              previous.notificationIds,
            );
            items = items.map((item) => (item.id === previous.id ? updated : item));
            changed = true;
          }
          if (!changed) return;
          set({ items });
          await resync();
        },

        recordDailyLog: () => {
          const { items, dailyLog } = get();
          set({ dailyLog: updateDailyLog(dailyLog, items) });
        },

        resyncNotifications: resync,
      };
    },
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state): PersistedState => ({
        items: state.items,
        dailyLog: state.dailyLog,
      }),
      migrate: (persistedState) => {
        // v1 → v2: notificationId(단일) → notificationIds(다중). 필드별로 검증·보정한다.
        // v2 → v3: replaceCount는 버린다. v3 → v4: dailyLog를 빈 기록으로 시작한다.
        // v4 → v5: 구독 필드 추가 (migrateItem이 subscription 없는 '구독'을 '기타'로 강등).
        const state = (persistedState ?? {}) as Partial<PersistedState>;
        return {
          items: Array.isArray(state.items) ? state.items.map(migrateItem) : [],
          dailyLog: sanitizeDailyLog(state.dailyLog),
        };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error) console.warn('[store] 데이터 복원 실패', error);
        useConsumableStore.setState({ hasHydrated: true });
      },
    },
  ),
);
