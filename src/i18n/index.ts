import type { ConsumablePreset, PresetId } from '@/types/consumable';
import { normalizeName } from '@/utils/consumable';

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

/** 프리셋의 4개 언어 이름 (정규화: 공백 제거 + 소문자) */
export function presetNameVariants(id: PresetId): string[] {
  return [...new Set(Object.values(MESSAGES).map((messages) => normalizeName(messages.presets[id])))];
}

/**
 * 프리셋이 이미 등록됐는지 — 현재 언어 이름뿐 아니라 ko·en·ja·zh 어느 이름과 같아도 등록된 것으로 본다.
 * (예: 한국어로 '칫솔'을 추가한 뒤 영어로 바꿔도 'Toothbrush'는 '추가됨')
 * @param registeredNames 등록된 품목명을 normalizeName으로 정규화한 집합
 */
export function isPresetRegistered(id: PresetId, registeredNames: ReadonlySet<string>): boolean {
  return presetNameVariants(id).some((name) => registeredNames.has(name));
}
