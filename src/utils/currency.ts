import { getLocales } from 'expo-localization';

import type { AppLanguage } from '@/i18n/types';

const LOCALE_TAGS: Record<AppLanguage, string> = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' };

export function isCurrencyCode(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z]{3}$/.test(value);
}

/** 기기 통화 코드 (없으면 USD). 구독 생성 시 한 번 항목에 고정 저장한다 */
export function getDeviceCurrency(): string {
  try {
    const code = getLocales()[0]?.currencyCode;
    return isCurrencyCode(code) ? code : 'USD';
  } catch {
    return 'USD';
  }
}

/** 금액 표시. Intl이 지원하지 않으면 "금액 통화코드" */
export function formatAmount(amount: number, currency: string, language: AppLanguage): string {
  try {
    return new Intl.NumberFormat(LOCALE_TAGS[language], { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}
