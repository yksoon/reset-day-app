import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ConsumableDraft, ConsumableItem, ConsumablePreset } from '@/types/consumable';
import { buildItem, itemToDraft } from '@/utils/consumable';
import { todayString } from '@/utils/date';
import { rescheduleAllNotifications } from '@/utils/notifications';

import { selectNotificationPreferences, useSettingsStore } from './useSettingsStore';

export const STORAGE_KEY = 'reset-day-storage';
/** v2: 품목 알림 ID 단일(notificationId) → 다중(notificationIds) */
export const STORAGE_VERSION = 2;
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
  /**
   * 저장된 모든 품목의 알림을 현재 알림 설정 기준으로 전체 재예약
   * (앱 시작 / 품목 변경 / 복원 / 알림 설정 변경 시).
   */
  resyncNotifications: () => Promise<void>;
}

/** v1 품목(단일 notificationId) → v2 품목(notificationIds). 실제 예약 정리는 전체 재예약이 담당 */
function migrateItem(raw: ConsumableItem): ConsumableItem {
  const { notificationId, ...rest } = raw;
  const ids = Array.isArray(rest.notificationIds)
    ? rest.notificationIds.filter((value): value is string => typeof value === 'string')
    : notificationId
      ? [notificationId]
      : [];
  return { ...rest, notificationIds: ids };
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
          if (!previous) return { showInterstitial: false };

          const updated = buildItem(
            { ...itemToDraft(previous), lastReplacedDate: todayString() },
            id,
            previous.notificationIds,
          );
          const nextCount = get().replaceCount + 1;
          const showInterstitial = nextCount >= INTERSTITIAL_TRIGGER_COUNT;

          set((state) => ({
            items: state.items.map((item) => (item.id === id ? updated : item)),
            replaceCount: showInterstitial ? 0 : nextCount,
          }));

          await resync();
          return { showInterstitial };
        },

        importItems: async (items) => {
          set({ items: items.map((item) => ({ ...migrateItem(item), notificationIds: [] })) });
          await resync();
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
        replaceCount: state.replaceCount,
      }),
      migrate: (persistedState) => {
        // v1 → v2: notificationId(단일) → notificationIds(다중). 필드별로 검증·보정한다.
        const state = (persistedState ?? {}) as Partial<PersistedState>;
        return {
          items: Array.isArray(state.items) ? state.items.map(migrateItem) : [],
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
