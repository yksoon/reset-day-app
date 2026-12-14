import { Platform } from 'react-native';

import type { AppLanguage } from '@/i18n/types';
import type { ConsumableItem, SubscriptionUnit } from '@/types/consumable';

/** 플랫폼 기본 구독 관리 페이지 (항목에 manageUrl이 없을 때) */
export const IOS_SUBSCRIPTIONS_URL = 'https://apps.apple.com/account/subscriptions';
export const ANDROID_SUBSCRIPTIONS_URL = 'https://play.google.com/store/account/subscriptions';

/** 구독 프리셋 식별자 — 표시 이름은 언어별 사전 `subscriptionPresets`에 있다 (텍스트만, 로고·브랜드 아이콘 금지) */
export const SUBSCRIPTION_PRESET_IDS = [
  'netflix',
  'youtubePremium',
  'disneyPlus',
  'spotify',
  'icloud',
  'googleOne',
  'tving',
  'coupangPlay',
  'wavve',
  'watcha',
] as const;
export type SubscriptionPresetId = (typeof SUBSCRIPTION_PRESET_IDS)[number];

export interface SubscriptionPreset {
  id: SubscriptionPresetId;
  unit: SubscriptionUnit;
  /** `ICON_MAP` 키 — 일반 아이콘만 (tv·play·music·cloud) */
  iconName: string;
  /** 서비스 구독 관리 페이지 (https). 없으면 플랫폼 기본 페이지 */
  manageUrl?: string;
  /** true면 한국어(ko)에서만 노출 */
  koOnly?: boolean;
}

/** 금액은 프리필하지 않는다 (사용자가 입력) */
export const SUBSCRIPTION_PRESETS: readonly SubscriptionPreset[] = [
  { id: 'netflix', unit: 'month', iconName: 'tv', manageUrl: 'https://www.netflix.com/youraccount' },
  { id: 'youtubePremium', unit: 'month', iconName: 'play', manageUrl: 'https://www.youtube.com/paid_memberships' },
  { id: 'disneyPlus', unit: 'month', iconName: 'tv' },
  { id: 'spotify', unit: 'month', iconName: 'music', manageUrl: 'https://www.spotify.com/account/subscription/' },
  { id: 'icloud', unit: 'month', iconName: 'cloud' },
  { id: 'googleOne', unit: 'month', iconName: 'cloud', manageUrl: 'https://one.google.com/settings' },
  { id: 'tving', unit: 'month', iconName: 'tv', koOnly: true },
  { id: 'coupangPlay', unit: 'month', iconName: 'play', koOnly: true },
  { id: 'wavve', unit: 'month', iconName: 'tv', koOnly: true },
  { id: 'watcha', unit: 'month', iconName: 'play', koOnly: true },
];

/** 현재 언어에서 보여줄 프리셋 (한국 서비스는 ko에서만) */
export function getSubscriptionPresets(language: AppLanguage): SubscriptionPreset[] {
  return SUBSCRIPTION_PRESETS.filter((preset) => !preset.koOnly || language === 'ko');
}

/** '관리·해지 페이지 열기'가 가리킬 주소: 항목의 manageUrl(https) → 플랫폼 기본 구독 페이지 */
export function getManageUrl(item: Pick<ConsumableItem, 'subscription'>): string {
  const url = item.subscription?.manageUrl?.trim();
  if (url && /^https:\/\/\S+$/i.test(url)) return url;
  return Platform.OS === 'android' ? ANDROID_SUBSCRIPTIONS_URL : IOS_SUBSCRIPTIONS_URL;
}
