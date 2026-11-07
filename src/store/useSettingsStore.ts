import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ConsumableCategory } from '@/types/consumable';
import { isConsumableCategory } from '@/utils/consumable';

export const SETTINGS_STORAGE_KEY = 'reset-day-settings';
/** v2: 메인 리스트 보기 방식(listViewMode)·접힌 카테고리(collapsedCategories) 추가 */
export const SETTINGS_STORAGE_VERSION = 2;

/** 화면 테마: 시스템 설정 따르기 / 항상 라이트 / 항상 다크 */
export type ThemeMode = 'system' | 'light' | 'dark';
export const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

/** 메인 '내 소모품' 보기 방식: D-Day 임박순 / 카테고리별 묶어보기 */
export type ListViewMode = 'urgency' | 'category';
export const LIST_VIEW_MODES: readonly ListViewMode[] = ['urgency', 'category'];

interface PersistedSettings {
  themeMode: ThemeMode;
  listViewMode: ListViewMode;
  /** 카테고리별 보기에서 접어 둔 카테고리 */
  collapsedCategories: ConsumableCategory[];
}

interface SettingsState extends PersistedSettings {
  hasHydrated: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setListViewMode: (mode: ListViewMode) => void;
  toggleCategoryCollapsed: (category: ConsumableCategory) => void;
}

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (THEME_MODES as readonly string[]).includes(value);
}

function isListViewMode(value: unknown): value is ListViewMode {
  return typeof value === 'string' && (LIST_VIEW_MODES as readonly string[]).includes(value);
}

/**
 * 앱 전체 외관을 네이티브 수준에서 덮어쓴다.
 * JS 토큰뿐 아니라 BlurView 틴트·시스템 pageSheet·네이티브 Liquid Glass·키보드까지 같은 테마를 따른다.
 * ('system'이면 오버라이드를 해제하고 OS 설정을 따른다)
 */
function applyThemeMode(mode: ThemeMode) {
  try {
    Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
  } catch {
    // 일부 플랫폼(웹 등)은 네이티브 오버라이드를 지원하지 않는다 — JS 토큰(useAppTheme)만으로 대응
  }
}

/** 앱 환경설정 (기기 내부 AsyncStorage에 영구 저장) */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: 'system',
      listViewMode: 'urgency',
      collapsedCategories: [],
      hasHydrated: false,
      setThemeMode: (mode) => {
        applyThemeMode(mode);
        set({ themeMode: mode });
      },
      setListViewMode: (mode) => set({ listViewMode: mode }),
      toggleCategoryCollapsed: (category) =>
        set((state) => ({
          collapsedCategories: state.collapsedCategories.includes(category)
            ? state.collapsedCategories.filter((value) => value !== category)
            : [...state.collapsedCategories, category],
        })),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: SETTINGS_STORAGE_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state): PersistedSettings => ({
        themeMode: state.themeMode,
        listViewMode: state.listViewMode,
        collapsedCategories: state.collapsedCategories,
      }),
      // 버전과 무관하게 필드별로 검증·기본값 보정 (v1 → v2: 새 필드는 기본값)
      migrate: (persistedState): PersistedSettings => {
        const state = (persistedState ?? {}) as Partial<Record<keyof PersistedSettings, unknown>>;
        return {
          themeMode: isThemeMode(state.themeMode) ? state.themeMode : 'system',
          listViewMode: isListViewMode(state.listViewMode) ? state.listViewMode : 'urgency',
          collapsedCategories: Array.isArray(state.collapsedCategories)
            ? state.collapsedCategories.filter(isConsumableCategory)
            : [],
        };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error) console.warn('[settings] 설정 복원 실패', error);
        applyThemeMode(state?.themeMode ?? 'system');
        useSettingsStore.setState({ hasHydrated: true });
      },
    },
  ),
);
