import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ConsumableDraft, ConsumableItem, ConsumablePreset } from '@/types/consumable';
import { buildItem, itemToDraft } from '@/utils/consumable';
import { todayString } from '@/utils/date';
import {
  cancelItemNotification,
  rescheduleItemNotification,
  scheduleItemNotification,
  syncAllNotifications,
} from '@/utils/notifications';

export const STORAGE_KEY = 'reset-day-storage';
export const STORAGE_VERSION = 1;
/** '오늘 교체 완료' 누적 N회마다 전면 광고 */
export const INTERSTITIAL_TRIGGER_COUNT = 3;

interface PersistedState {
  items: ConsumableItem[];
  /** 전면 광고용 '오늘 교체 완료' 누적 카운터 */
  replaceCount: number;
}

interface ConsumableState extends PersistedState {
  hasHydrated: boolean;
  addItem: (draft: ConsumableDraft) => Promise<ConsumableItem>;
  addFromPreset: (preset: ConsumablePreset) => Promise<ConsumableItem>;
  updateItem: (id: string, draft: ConsumableDraft) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  /** 교체 완료 처리. 전면 광고를 띄워야 하면 showInterstitial: true */
  markReplacedToday: (id: string) => Promise<{ showInterstitial: boolean }>;
  /** 백업 복원: 전체 덮어쓰기 후 알림 일괄 재예약 */
  importItems: (items: ConsumableItem[]) => Promise<void>;
  setNotificationId: (id: string, notificationId: string | null) => void;
  /** 저장된 모든 품목의 알림 재동기화 (앱 시작 / 복원 시) */
  resyncNotifications: () => Promise<void>;
}

export const useConsumableStore = create<ConsumableState>()(
  persist(
    (set, get) => {
      /**
       * 비동기 예약 결과 반영. 예약하는 사이 품목이 수정/삭제되었다면
       * (snapshot이 현재 객체와 다르면) 이 예약은 낡은 것이므로 취소한다.
       */
      const applyScheduledId = (snapshot: ConsumableItem, notificationId: string | null) => {
        const current = get().items.find((item) => item.id === snapshot.id);
        if (current !== snapshot) {
          if (notificationId) void cancelItemNotification(notificationId);
          return;
        }
        if (current.notificationId === notificationId) return;
        set((state) => ({
          items: state.items.map((item) =>
            item === snapshot ? { ...item, notificationId } : item,
          ),
        }));
      };

      const addItem = async (draft: ConsumableDraft) => {
        const item = buildItem(draft);
        set((state) => ({ items: [...state.items, item] }));
        const notificationId = await scheduleItemNotification(item);
        applyScheduledId(item, notificationId);
        return item;
      };

      return {
        items: [],
        replaceCount: 0,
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
          const updated = buildItem(draft, id, previous.notificationId);
          set((state) => ({
            items: state.items.map((item) => (item.id === id ? updated : item)),
          }));
          const notificationId = await rescheduleItemNotification(previous.notificationId, updated);
          applyScheduledId(updated, notificationId);
        },

        removeItem: async (id) => {
          const target = get().items.find((item) => item.id === id);
          if (!target) return;
          set((state) => ({ items: state.items.filter((item) => item.id !== id) }));
          await cancelItemNotification(target.notificationId);
        },

        markReplacedToday: async (id) => {
          const previous = get().items.find((item) => item.id === id);
          if (!previous) return { showInterstitial: false };

          const updated = buildItem(
            { ...itemToDraft(previous), lastReplacedDate: todayString() },
            id,
            previous.notificationId,
          );
          const nextCount = get().replaceCount + 1;
          const showInterstitial = nextCount >= INTERSTITIAL_TRIGGER_COUNT;

          set((state) => ({
            items: state.items.map((item) => (item.id === id ? updated : item)),
            replaceCount: showInterstitial ? 0 : nextCount,
          }));

          const notificationId = await rescheduleItemNotification(previous.notificationId, updated);
          applyScheduledId(updated, notificationId);
          return { showInterstitial };
        },

        importItems: async (items) => {
          set({ items: items.map((item) => ({ ...item, notificationId: null })) });
          await get().resyncNotifications();
        },

        setNotificationId: (id, notificationId) => {
          set((state) => ({
            items: state.items.map((item) => (item.id === id ? { ...item, notificationId } : item)),
          }));
        },

        resyncNotifications: async () => {
          const snapshot = get().items;
          const scheduled = await syncAllNotifications(snapshot);
          for (const item of snapshot) {
            applyScheduledId(item, scheduled[item.id] ?? null);
          }
        },
      };
    },
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state): PersistedState => ({
        items: state.items,
        replaceCount: state.replaceCount,
      }),
      migrate: (persistedState) => {
        // v1이 최초 스키마. 이후 버전 변경 시 version 값에 따라 변환 로직을 추가한다.
        const state = (persistedState ?? {}) as Partial<PersistedState>;
        return {
          items: Array.isArray(state.items) ? state.items : [],
          replaceCount: typeof state.replaceCount === 'number' ? state.replaceCount : 0,
        };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error) console.warn('[store] 데이터 복원 실패', error);
        useConsumableStore.setState({ hasHydrated: true });
      },
    },
  ),
);
