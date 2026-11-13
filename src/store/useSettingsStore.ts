import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { isLanguageSetting, resolveLanguage, type LanguageSetting } from '@/i18n';
import type { ConsumableCategory } from '@/types/consumable';
import { isConsumableCategory } from '@/utils/consumable';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  isNotifyDaysBefore,
  NOTIFY_DAY_OPTIONS,
  type NotificationPreferences,
  type NotifyDaysBefore,
} from '@/utils/notifications';

export const SETTINGS_STORAGE_KEY = 'reset-day-settings';
/**
 * v2: 메인 리스트 보기 방식(listViewMode)·접힌 카테고리(collapsedCategories)
 * v3: 푸시 알림 설정(notificationsEnabled·notifyDaysBefore·notifyHour·notifyMinute)
 * v4: 언어(language, 기본 'system')
 * v5: 최초 실행 가이드를 봤는지(hasSeenOnboarding, 기본 false)
 */
export const SETTINGS_STORAGE_VERSION = 5;

/** 화면 테마: 시스템 설정 따르기 / 항상 라이트 / 항상 다크 */
export type ThemeMode = 'system' | 'light' | 'dark';
export const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

/** 메인 '내 소모품' 보기 방식: D-Day 임박순 / 카테고리별 묶어보기 */
export type ListViewMode = 'urgency' | 'category';
export const LIST_VIEW_MODES: readonly ListViewMode[] = ['urgency', 'category'];

interface PersistedSettings {
  themeMode: ThemeMode;
  /** 표시 언어. 'system'이면 기기 언어(ko·en·ja·zh 외에는 en) */
  language: LanguageSetting;
  listViewMode: ListViewMode;
  /** 카테고리별 보기에서 접어 둔 카테고리 */
  collapsedCategories: ConsumableCategory[];
  /** 알림 마스터 스위치 */
  notificationsEnabled: boolean;
  /** 알림 시점 (교체일 기준 며칠 전, 1개 이상) */
  notifyDaysBefore: NotifyDaysBefore[];
  notifyHour: number;
  notifyMinute: number;
  /** 최초 실행 가이드(OnboardingModal)를 닫았거나 '시작하기'를 눌렀는지 */
  hasSeenOnboarding: boolean;
}

interface SettingsState extends PersistedSettings {
  hasHydrated: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setLanguage: (language: LanguageSetting) => void;
  setListViewMode: (mode: ListViewMode) => void;
  toggleCategoryCollapsed: (category: ConsumableCategory) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  /** 알림 시점 토글. 마지막 1개를 해제하려 하면 무시하고 false 반환 */
  toggleNotifyDay: (day: NotifyDaysBefore) => boolean;
  setNotifyTime: (hour: number, minute: number) => void;
  setHasSeenOnboarding: (seen: boolean) => void;
}

/** 저장된 설정 → 알림 예약용 스냅샷 */
export function selectNotificationPreferences(state: PersistedSettings): NotificationPreferences {
  return {
    enabled: state.notificationsEnabled,
    daysBefore: state.notifyDaysBefore,
    hour: state.notifyHour,
    minute: state.notifyMinute,
    language: resolveLanguage(state.language),
  };
}

/** 알림 시점은 항상 표시 순서(7 → 3 → 1 → 0)로 정렬해 저장 */
function sortNotifyDays(days: NotifyDaysBefore[]): NotifyDaysBefore[] {
  return NOTIFY_DAY_OPTIONS.filter((day) => days.includes(day));
}

function isValidHour(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 23;
}

function isValidMinute(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 59;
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
    (set, get) => ({
      themeMode: 'system',
      language: 'system',
      listViewMode: 'urgency',
      collapsedCategories: [],
      notificationsEnabled: DEFAULT_NOTIFICATION_PREFERENCES.enabled,
      notifyDaysBefore: [...DEFAULT_NOTIFICATION_PREFERENCES.daysBefore],
      notifyHour: DEFAULT_NOTIFICATION_PREFERENCES.hour,
      notifyMinute: DEFAULT_NOTIFICATION_PREFERENCES.minute,
      hasSeenOnboarding: false,
      hasHydrated: false,
      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
      toggleNotifyDay: (day) => {
        const current = get().notifyDaysBefore;
        if (current.includes(day)) {
          if (current.length <= 1) return false;
          set({ notifyDaysBefore: current.filter((value) => value !== day) });
        } else {
          set({ notifyDaysBefore: sortNotifyDays([...current, day]) });
        }
        return true;
      },
      setNotifyTime: (hour, minute) => {
        if (!isValidHour(hour) || !isValidMinute(minute)) return;
        set({ notifyHour: hour, notifyMinute: minute });
      },
      setThemeMode: (mode) => {
        applyThemeMode(mode);
        set({ themeMode: mode });
      },
      setLanguage: (language) => set({ language }),
      setListViewMode: (mode) => set({ listViewMode: mode }),
      setHasSeenOnboarding: (seen) => set({ hasSeenOnboarding: seen }),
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
        language: state.language,
        listViewMode: state.listViewMode,
        collapsedCategories: state.collapsedCategories,
        notificationsEnabled: state.notificationsEnabled,
        notifyDaysBefore: state.notifyDaysBefore,
        notifyHour: state.notifyHour,
        notifyMinute: state.notifyMinute,
        hasSeenOnboarding: state.hasSeenOnboarding,
      }),
      // 버전과 무관하게 필드별로 검증·기본값 보정 (이전 버전에 없던 필드는 기본값)
      migrate: (persistedState): PersistedSettings => {
        const state = (persistedState ?? {}) as Partial<Record<keyof PersistedSettings, unknown>>;
        const days = Array.isArray(state.notifyDaysBefore)
          ? sortNotifyDays(state.notifyDaysBefore.filter(isNotifyDaysBefore))
          : [];
        return {
          notificationsEnabled:
            typeof state.notificationsEnabled === 'boolean'
              ? state.notificationsEnabled
              : DEFAULT_NOTIFICATION_PREFERENCES.enabled,
          notifyDaysBefore: days.length > 0 ? days : [...DEFAULT_NOTIFICATION_PREFERENCES.daysBefore],
          notifyHour: isValidHour(state.notifyHour)
            ? state.notifyHour
            : DEFAULT_NOTIFICATION_PREFERENCES.hour,
          notifyMinute: isValidMinute(state.notifyMinute)
            ? state.notifyMinute
            : DEFAULT_NOTIFICATION_PREFERENCES.minute,
          themeMode: isThemeMode(state.themeMode) ? state.themeMode : 'system',
          // v3 이하에는 없던 필드 → 'system' (기존 한국어 사용자는 기기 언어가 한국어면 그대로 한국어)
          language: isLanguageSetting(state.language) ? state.language : 'system',
          listViewMode: isListViewMode(state.listViewMode) ? state.listViewMode : 'urgency',
          // v4 이하에는 없던 필드 → false (업데이트한 기존 사용자도 새 가이드를 한 번 본다)
          hasSeenOnboarding: state.hasSeenOnboarding === true,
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
