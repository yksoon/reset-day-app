import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const SETTINGS_STORAGE_KEY = 'reset-day-settings';
export const SETTINGS_STORAGE_VERSION = 1;

/** 화면 테마: 시스템 설정 따르기 / 항상 라이트 / 항상 다크 */
export type ThemeMode = 'system' | 'light' | 'dark';
export const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

interface PersistedSettings {
  themeMode: ThemeMode;
}

interface SettingsState extends PersistedSettings {
  hasHydrated: boolean;
  setThemeMode: (mode: ThemeMode) => void;
}

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (THEME_MODES as readonly string[]).includes(value);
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
      hasHydrated: false,
      setThemeMode: (mode) => {
        applyThemeMode(mode);
        set({ themeMode: mode });
      },
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: SETTINGS_STORAGE_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state): PersistedSettings => ({ themeMode: state.themeMode }),
      migrate: (persistedState) => {
        const state = (persistedState ?? {}) as Partial<PersistedSettings>;
        return { themeMode: isThemeMode(state.themeMode) ? state.themeMode : 'system' };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error) console.warn('[settings] 설정 복원 실패', error);
        applyThemeMode(state?.themeMode ?? 'system');
        useSettingsStore.setState({ hasHydrated: true });
      },
    },
  ),
);
