/** 앱 표시 언어 (구매 링크 분기 기준이기도 하다: ko = 쿠팡 파트너스 / 그 외 = 구글 쇼핑) */
export const APP_LANGUAGES = ['ko', 'en', 'ja', 'zh'] as const;
export type AppLanguage = (typeof APP_LANGUAGES)[number];

/** 설정 > 언어. 'system'이면 기기 기본 언어를 따르고, 지원하지 않는 언어면 영어 */
export type LanguageSetting = 'system' | AppLanguage;
export const LANGUAGE_SETTINGS: readonly LanguageSetting[] = ['system', ...APP_LANGUAGES];

/** 지원하지 않는 기기 언어일 때의 기본값 */
export const FALLBACK_LANGUAGE: AppLanguage = 'en';

export function isAppLanguage(value: unknown): value is AppLanguage {
  return typeof value === 'string' && (APP_LANGUAGES as readonly string[]).includes(value);
}

export function isLanguageSetting(value: unknown): value is LanguageSetting {
  return value === 'system' || isAppLanguage(value);
}
