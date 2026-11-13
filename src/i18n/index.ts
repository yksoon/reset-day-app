import type { ConsumablePreset } from '@/types/consumable';

import { en } from './messages/en';
import { ja } from './messages/ja';
import { ko, type Messages } from './messages/ko';
import { zh } from './messages/zh';
import type { AppLanguage } from './types';

export { formatBackupError, type Messages } from './messages/ko';
export * from './types';
export { deviceLanguage, resolveLanguage } from './resolve';

/** 언어별 사전. 한국어(ko.ts)가 원본이고, 나머지는 같은 모양(Messages)을 따른다 */
export const MESSAGES: Record<AppLanguage, Messages> = { ko, en, ja, zh };

export function getMessages(language: AppLanguage): Messages {
  return MESSAGES[language];
}

/** 프리셋 표시 이름 = 탭해서 만들어지는 품목명 (현재 언어) */
export function localizePreset(preset: ConsumablePreset, language: AppLanguage): ConsumablePreset {
  return { ...preset, name: MESSAGES[language].presets[preset.id] };
}
