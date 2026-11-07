import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';

import {
  AFFILIATE_FETCH_TIMEOUT_MS,
  AFFILIATE_GIST_RAW_URL,
  AFFILIATE_LOCAL_ENABLED,
  COUPANG_APP_SEARCH_DEEPLINK,
  COUPANG_KEYWORD_LINKS,
  COUPANG_PARTNER_ID,
  COUPANG_PARTNER_LINK_PREFIX,
  COUPANG_WEB_SEARCH_URL,
} from '@/constants/monetization';
import type { ConsumableItem } from '@/types/consumable';

import { normalizeName } from './consumable';

/**
 * 쿠팡 파트너스 3단계 하이브리드 매칭
 * 1순위 item.purchaseUrl
 * 2순위 (isEnabled) 품목명 키워드에 매칭되는 공식 파트너스 단축 링크(https://link.coupang.com/...)
 * 3순위 품목명 검색 폴백: 쿠팡 앱 딥링크(coupang://search) → 실패 시에만 www 웹 검색(+lptag)
 *
 * 수익화 상수(파트너 ID, Gist URL, 키워드 링크 슬롯, 검색 주소)는 `src/constants/monetization.ts`.
 */

export interface AffiliateConfig {
  isEnabled: boolean;
  /** 쿠팡 파트너스 트래킹 코드 (예: 'AF6940907'). 웹 검색 폴백에 `lptag`로 붙는다 */
  partnerTag: string;
  /** { '칫솔': 'https://link.coupang.com/a/xxxx', ... } — 공식 단축 링크만 남는다 */
  keywordLinks: Record<string, string>;
}

export type PurchaseLinkSource = 'user' | 'affiliate' | 'search';

/** 열어야 할 대상: 단일 URL 또는 (앱 딥링크 → 웹) 순차 시도 */
export type ResolvedPurchaseLink =
  | { source: 'user' | 'affiliate'; url: string }
  | { source: 'search'; deepLink: string; webUrl: string };

export const AFFILIATE_DISCLOSURE =
  '제공되는 구매 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

const CACHE_KEY = 'reset-day-affiliate-config';
const QUERY_PLACEHOLDER = '{query}';
/** 쿠팡 파트너스 트래킹 파라미터 */
const PARTNER_TAG_PARAM = 'lptag';

/** 공식 파트너스 단축 링크인지 (https://link.coupang.com/...) */
function isPartnerShortLink(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().startsWith(COUPANG_PARTNER_LINK_PREFIX) &&
    !/\s/.test(value.trim())
  );
}

/** 키워드 맵 정리: 빈 키워드·빈 값·공식 단축 링크가 아닌 주소는 버린다 */
function sanitizeKeywordLinks(raw: unknown): Record<string, string> {
  const keywordLinks: Record<string, string> = {};
  if (typeof raw !== 'object' || raw === null) return keywordLinks;
  for (const [keyword, url] of Object.entries(raw as Record<string, unknown>)) {
    if (keyword.trim() && isPartnerShortLink(url)) keywordLinks[keyword.trim()] = url.trim();
  }
  return keywordLinks;
}

/**
 * 로컬 폴백 설정 (`constants/monetization.ts` 값으로 구성).
 * 원격 JSON(또는 마지막 성공 캐시)이 있으면 항상 그 값이 우선한다.
 */
export const DEFAULT_AFFILIATE_CONFIG: AffiliateConfig = {
  isEnabled: AFFILIATE_LOCAL_ENABLED,
  partnerTag: COUPANG_PARTNER_ID,
  keywordLinks: sanitizeKeywordLinks(COUPANG_KEYWORD_LINKS),
};

let currentConfig: AffiliateConfig = DEFAULT_AFFILIATE_CONFIG;
let loadPromise: Promise<AffiliateConfig> | null = null;

/**
 * 신뢰할 수 없는 JSON을 안전한 AffiliateConfig로 변환 (실패 시 null).
 * 원격 `searchUrlTemplate`(구버전 필드)은 무시한다 — 검색 폴백 주소는 앱 코드에 고정
 * (m.coupang.com / applink 리다이렉트 차단 이슈 재발 방지, 예전 캐시에 남아 있어도 영향 없음).
 */
export function parseAffiliateConfig(raw: unknown): AffiliateConfig | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.isEnabled !== 'boolean') return null;

  // partnerTag는 선택 필드: 없거나 형식이 이상하면 로컬 기본값 사용
  const partnerTag =
    typeof record.partnerTag === 'string' && /^[A-Za-z0-9_-]+$/.test(record.partnerTag.trim())
      ? record.partnerTag.trim()
      : DEFAULT_AFFILIATE_CONFIG.partnerTag;

  return {
    isEnabled: record.isEnabled,
    partnerTag,
    keywordLinks: sanitizeKeywordLinks(record.keywordLinks),
  };
}

async function readCachedConfig(): Promise<AffiliateConfig | null> {
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    return cached ? parseAffiliateConfig(JSON.parse(cached)) : null;
  } catch {
    return null;
  }
}

async function fetchRemoteConfig(): Promise<AffiliateConfig | null> {
  if (!AFFILIATE_GIST_RAW_URL) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AFFILIATE_FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(AFFILIATE_GIST_RAW_URL, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!response.ok) return null;
    return parseAffiliateConfig(await response.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 앱 시작 시 1회 호출. 캐시 → 원격 순으로 적용하며, 어떤 실패도 throw하지 않는다.
 */
export function loadAffiliateConfig(): Promise<AffiliateConfig> {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    const cached = await readCachedConfig();
    if (cached) currentConfig = cached;

    const remote = await fetchRemoteConfig();
    if (remote) {
      currentConfig = remote;
      try {
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(remote));
      } catch {
        // 캐시 저장 실패는 무시
      }
    }
    return currentConfig;
  })();
  return loadPromise;
}

export function getAffiliateConfig(): AffiliateConfig {
  return currentConfig;
}

function ensureScheme(url: string): string {
  return /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
}

/** 품목명에 포함된 키워드 중 가장 긴(구체적인) 키워드의 링크 */
function findKeywordLink(name: string, keywordLinks: Record<string, string>): string | null {
  const normalized = normalizeName(name);
  const keywords = Object.keys(keywordLinks).sort((a, b) => b.length - a.length);
  for (const keyword of keywords) {
    if (normalized.includes(normalizeName(keyword))) return keywordLinks[keyword];
  }
  return null;
}

/** 3순위 ①: 쿠팡 앱 검색 딥링크 (coupang://search?q=...) */
export function buildAppSearchDeepLink(name: string): string {
  return COUPANG_APP_SEARCH_DEEPLINK.replace(QUERY_PLACEHOLDER, encodeURIComponent(name.trim()));
}

/**
 * 3순위 ②: 쿠팡 앱이 없을 때의 웹 검색 주소 (www.coupang.com/np/search).
 * 제휴가 켜져 있고 partnerTag가 있으면 `&lptag=<partnerTag>`를 붙인다.
 */
export function buildWebSearchUrl(name: string, config: AffiliateConfig = currentConfig): string {
  const url = COUPANG_WEB_SEARCH_URL.replace(QUERY_PLACEHOLDER, encodeURIComponent(name.trim()));
  return config.isEnabled && config.partnerTag
    ? `${url}&${PARTNER_TAG_PARAM}=${encodeURIComponent(config.partnerTag)}`
    : url;
}

export function resolvePurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'purchaseUrl'>,
  config: AffiliateConfig = currentConfig,
): ResolvedPurchaseLink {
  const userUrl = item.purchaseUrl?.trim();
  if (userUrl) return { source: 'user', url: ensureScheme(userUrl) };

  if (config.isEnabled) {
    const affiliateUrl = findKeywordLink(item.name, config.keywordLinks);
    if (affiliateUrl) return { source: 'affiliate', url: affiliateUrl };
  }

  return {
    source: 'search',
    deepLink: buildAppSearchDeepLink(item.name),
    webUrl: buildWebSearchUrl(item.name, config),
  };
}

async function tryOpen(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * 구매 링크 열기. 성공 여부 반환.
 * - 1·2순위: 해당 URL을 그대로 연다 (link.coupang.com은 유니버설 링크 → 쿠팡 앱).
 * - 3순위: 쿠팡 앱 딥링크를 먼저 시도하고, 앱이 없어 openURL이 실패할 때만 웹 검색을 연다.
 *   (canOpenURL은 iOS에서 Info.plist 스킴 등록이 필요하고 Expo Go에서는 불가하므로 쓰지 않는다)
 */
export async function openPurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'purchaseUrl'>,
): Promise<boolean> {
  const link = resolvePurchaseLink(item);

  if (link.source !== 'search') {
    const opened = await tryOpen(link.url);
    if (!opened) console.warn('[affiliate] 링크 열기 실패', link.url);
    return opened;
  }

  if (await tryOpen(link.deepLink)) return true;
  const opened = await tryOpen(link.webUrl);
  if (!opened) console.warn('[affiliate] 검색 링크 열기 실패', link.webUrl);
  return opened;
}
