import { useLocales } from 'expo-localization';

import { useSettingsStore } from '@/store/useSettingsStore';

import { MESSAGES } from './index';
import { resolveLanguage } from './resolve';

/**
 * 현재 언어와 사전. 설정(시스템/한국어/English/日本語/中文)과 기기 언어 변경을 모두 반영한다.
 * 화면 문구는 항상 이 훅으로 읽는다 (컴포넌트에 문자열 하드코딩 금지).
 */
export function useI18n() {
  const setting = useSettingsStore((state) => state.language);
  const locales = useLocales();
  const lang = resolveLanguage(setting, locales);
  return { lang, t: MESSAGES[lang] };
}

/** 훅 밖(스토어 액션·유틸)에서 현재 언어 */
export function getCurrentLanguage() {
  return resolveLanguage(useSettingsStore.getState().language);
}
