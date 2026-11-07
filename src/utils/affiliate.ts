import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

import {
  AFFILIATE_FETCH_TIMEOUT_MS,
  AFFILIATE_GIST_RAW_URL,
  AFFILIATE_LOCAL_ENABLED,
  COUPANG_APP_SEARCH_DEEPLINK,
  COUPANG_PARTNER_LINK_PREFIX,
  COUPANG_PLAIN_HOME_URL,
  DEFAULT_COUPANG_HOME_LINK,
  PRODUCT_SLOT_IDS,
  PRODUCT_SLOTS,
  type ProductSlotId,
} from '@/constants/monetization';
import type { ConsumableCategory, ConsumableItem } from '@/types/consumable';

import { normalizeName } from './consumable';

/**
 * 쿠팡 파트너스 하이브리드 연결 — 주요 소모품은 전용 단일 상품 링크 직행, 그 외는 쿠팡 앱 검색 직행.
 *
 * 1순위  item.purchaseUrl (사용자가 직접 넣은 링크) → 바로 열기
 * 2순위  (제휴 ON) 품목명·카테고리로 매칭된 슬롯에 단일 상품 단축 링크가 있으면 → 바로 열기
 * 3순위  그 외(매칭 없음 · 매칭됐지만 슬롯 링크가 비어 있음 · 제휴 OFF)
 *        → 쿠팡 앱 검색 딥링크 `coupang://search?q=<품목명>` (안내 팝업 없음)
 *        → 앱이 없어 실패하면 쿠팡 홈 단축 링크 (제휴 OFF면 트래킹 없는 쿠팡 홈)
 *
 * 슬롯 정의·링크·딥링크 상수는 `src/constants/monetization.ts`.
 */

export interface AffiliateConfig {
  isEnabled: boolean;
  /** 슬롯 → 단일 상품 단축 링크 (로컬 PRODUCT_SLOTS + 원격 productLinks 병합, 공식 단축 링크만) */
  productLinks: Partial<Record<ProductSlotId, string>>;
  /** 쿠팡 앱이 없을 때 여는 쿠팡 홈 공식 단축 링크 */
  defaultHomeLink: string;
}

export type ResolvedPurchaseLink =
  | { source: 'user' | 'product'; url: string; slot?: ProductSlotId }
  | { source: 'search'; deepLink: string; fallbackUrl: string; slot?: ProductSlotId };

export const AFFILIATE_DISCLOSURE =
  '제공되는 구매 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

const CACHE_KEY = 'reset-day-affiliate-config';
const QUERY_PLACEHOLDER = '{query}';

/** 공식 파트너스 단축 링크인지 (https://link.coupang.com/...) */
export function isPartnerShortLink(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    trimmed.length > COUPANG_PARTNER_LINK_PREFIX.length &&
    trimmed.startsWith(COUPANG_PARTNER_LINK_PREFIX) &&
    !/\s/.test(trimmed)
  );
}

function isProductSlotId(value: string): value is ProductSlotId {
  return (PRODUCT_SLOT_IDS as readonly string[]).includes(value);
}

/** 슬롯 링크 맵 정리: 알 수 없는 슬롯·빈 값·공식 단축 링크가 아닌 주소는 버린다 */
function sanitizeProductLinks(raw: unknown): Partial<Record<ProductSlotId, string>> {
  const links: Partial<Record<ProductSlotId, string>> = {};
  if (typeof raw !== 'object' || raw === null) return links;
  for (const [slot, url] of Object.entries(raw as Record<string, unknown>)) {
    if (isProductSlotId(slot) && isPartnerShortLink(url)) links[slot] = url.trim();
  }
  return links;
}

/** 로컬 폴백 설정 (`constants/monetization.ts` 값으로 구성) */
export const DEFAULT_AFFILIATE_CONFIG: AffiliateConfig = {
  isEnabled: AFFILIATE_LOCAL_ENABLED,
  productLinks: sanitizeProductLinks(
    Object.fromEntries(PRODUCT_SLOT_IDS.map((slot) => [slot, PRODUCT_SLOTS[slot].url])),
  ),
  defaultHomeLink: DEFAULT_COUPANG_HOME_LINK,
};

let currentConfig: AffiliateConfig = DEFAULT_AFFILIATE_CONFIG;
let loadPromise: Promise<AffiliateConfig> | null = null;

/**
 * 신뢰할 수 없는 원격 JSON → 안전한 AffiliateConfig (실패 시 null).
 * - `isEnabled`·`defaultHomeLink`: 원격 값 우선
 * - `productLinks`: 로컬 슬롯 링크에 원격 슬롯 링크를 덮어써 병합
 * - 예전 필드(`keywordLinks`, `searchUrlTemplate`, `partnerTag`)는 무시한다.
 */
export function parseAffiliateConfig(raw: unknown): AffiliateConfig | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.isEnabled !== 'boolean') return null;

  return {
    isEnabled: record.isEnabled,
    productLinks: {
      ...DEFAULT_AFFILIATE_CONFIG.productLinks,
      ...sanitizeProductLinks(record.productLinks),
    },
    defaultHomeLink: isPartnerShortLink(record.defaultHomeLink)
      ? record.defaultHomeLink.trim()
      : DEFAULT_AFFILIATE_CONFIG.defaultHomeLink,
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

async function fetchRemoteConfig(): Promise<{ raw: unknown; config: AffiliateConfig } | null> {
  if (!AFFILIATE_GIST_RAW_URL) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AFFILIATE_FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(AFFILIATE_GIST_RAW_URL, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!response.ok) return null;
    const raw: unknown = await response.json();
    const config = parseAffiliateConfig(raw);
    return config ? { raw, config } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 앱 시작 시 1회 호출. 캐시 → 원격 순으로 적용하며, 어떤 실패도 throw하지 않는다.
 * 캐시는 원격 원본 JSON을 저장한다 → 앱 업데이트로 로컬 슬롯 링크가 바뀌어도 병합이 다시 계산된다.
 */
export function loadAffiliateConfig(): Promise<AffiliateConfig> {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    const cached = await readCachedConfig();
    if (cached) currentConfig = cached;

    const remote = await fetchRemoteConfig();
    if (remote) {
      currentConfig = remote.config;
      try {
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(remote.raw));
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

/**
 * 품목명·카테고리 → 상품 슬롯 (없으면 null).
 * 복합 키워드만 쓰고, 제외 카테고리·제외 키워드를 먼저 거른 뒤
 * priority 높은 슬롯 → 더 긴 키워드 순으로 하나를 고른다.
 */
export function matchProductSlot(
  name: string,
  category: ConsumableCategory,
): ProductSlotId | null {
  const normalized = normalizeName(name);
  if (!normalized) return null;

  let best: { slot: ProductSlotId; priority: number; length: number } | null = null;
  for (const slot of PRODUCT_SLOT_IDS) {
    const def = PRODUCT_SLOTS[slot];
    if (def.excludeCategories?.includes(category)) continue;
    if (def.excludeKeywords?.some((word) => normalized.includes(normalizeName(word)))) continue;

    const keywords = [
      ...def.keywords,
      ...(def.categoryKeywords?.categories.includes(category) ? def.categoryKeywords.keywords : []),
    ];
    for (const keyword of keywords) {
      const key = normalizeName(keyword);
      if (!key || !normalized.includes(key)) continue;
      const candidate = { slot, priority: def.priority ?? 0, length: key.length };
      if (
        !best ||
        candidate.priority > best.priority ||
        (candidate.priority === best.priority && candidate.length > best.length)
      ) {
        best = candidate;
      }
    }
  }
  return best?.slot ?? null;
}

/** 쿠팡 앱 검색 딥링크 (coupang://search?q=<품목명>) */
export function buildAppSearchDeepLink(name: string): string {
  return COUPANG_APP_SEARCH_DEEPLINK.replace(QUERY_PLACEHOLDER, encodeURIComponent(name.trim()));
}

export function resolvePurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'category' | 'purchaseUrl'>,
  config: AffiliateConfig = currentConfig,
): ResolvedPurchaseLink {
  const userUrl = item.purchaseUrl?.trim();
  if (userUrl) return { source: 'user', url: ensureScheme(userUrl) };

  const slot = matchProductSlot(item.name, item.category) ?? undefined;
  const productUrl = slot && config.isEnabled ? config.productLinks[slot] : undefined;
  if (productUrl) return { source: 'product', url: productUrl, slot };

  return {
    source: 'search',
    slot,
    deepLink: buildAppSearchDeepLink(item.name),
    fallbackUrl: config.isEnabled ? config.defaultHomeLink : COUPANG_PLAIN_HOME_URL,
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
 * 구매 버튼 처리 (화면은 이 함수만 호출한다). 안내 팝업 없이 바로 이동한다.
 * - 사용자 링크 / 슬롯 단일 상품 링크: 그대로 연다.
 * - 그 외: 쿠팡 앱 검색 딥링크 → 실패(앱 미설치) 시에만 쿠팡 홈 링크.
 *   (canOpenURL은 iOS에서 Info.plist 스킴 등록이 필요하고 Expo Go에서 불가하므로 쓰지 않는다)
 * 모든 경로가 실패했을 때만 안내 Alert를 띄운다.
 */
export async function openPurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'category' | 'purchaseUrl'>,
): Promise<void> {
  const link = resolvePurchaseLink(item);

  if (link.source === 'search') {
    if (await tryOpen(link.deepLink)) return;
    if (await tryOpen(link.fallbackUrl)) return;
    console.warn('[affiliate] 쿠팡 열기 실패', link.deepLink, link.fallbackUrl);
  } else {
    if (await tryOpen(link.url)) return;
    console.warn('[affiliate] 링크 열기 실패', link.url);
  }
  Alert.alert('링크를 열 수 없어요', '구매 링크 주소를 확인해 주세요.');
}
