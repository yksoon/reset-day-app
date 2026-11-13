import { getLocales, type Locale } from 'expo-localization';

import { FALLBACK_LANGUAGE, isAppLanguage, type AppLanguage, type LanguageSetting } from './types';

/** 기기 기본 언어(첫 번째 선호 언어) → 지원 언어. ko·en·ja·zh(간체·번체 모두 zh) 외에는 영어 */
export function deviceLanguage(locales?: readonly Pick<Locale, 'languageCode'>[]): AppLanguage {
  try {
    const code = (locales ?? getLocales())[0]?.languageCode?.toLowerCase();
    return isAppLanguage(code) ? code : FALLBACK_LANGUAGE;
  } catch {
    return FALLBACK_LANGUAGE;
  }
}

/** 언어 설정 → 실제로 쓸 언어 */
export function resolveLanguage(
  setting: LanguageSetting,
  locales?: readonly Pick<Locale, 'languageCode'>[],
): AppLanguage {
  return setting === 'system' ? deviceLanguage(locales) : setting;
}
