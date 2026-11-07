import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

import {
  AFFILIATE_FETCH_TIMEOUT_MS,
  AFFILIATE_GIST_RAW_URL,
  AFFILIATE_LOCAL_ENABLED,
  BLOCKED_PURCHASE_URL_PATTERNS,
  COUPANG_APP_SEARCH_DEEPLINK,
  COUPANG_PARTNER_LINK_PREFIX,
  COUPANG_PLAIN_HOME_URL,
  DEFAULT_COUPANG_HOME_LINK,
  DEFAULT_KEYWORD_LINKS,
  PRODUCT_LINK_SLOTS,
} from '@/constants/monetization';
import type { ConsumableItem } from '@/types/consumable';

import { normalizeName } from './consumable';

/**
 * 쿠팡 파트너스 하이브리드 연결 (안내 팝업 없음)
 *
 * 1순위  item.purchaseUrl — 단, 예전 에러 주소(m.coupang.com·applink·np/search)는 무시
 * 2순위  (제휴 ON) 핵심 15종 복합 키워드에 매칭되는 공식 단축 링크 → 바로 열기
 * 3순위  그 외 모든 품목 → 품목명을 조용히 클립보드에 복사 → 쿠팡 앱 검색 딥링크 `coupang://search?q=`
 *        → 앱이 없어 실패하면 쿠팡 홈 단축 링크 (제휴 OFF면 트래킹 없는 쿠팡 홈)
 *
 * 슬롯·키워드·링크 상수는 `src/constants/monetization.ts`.
 */

export interface AffiliateConfig {
  isEnabled: boolean;
  /** 키워드 → 공식 단축 링크 (로컬 DEFAULT_KEYWORD_LINKS + 원격 keywordLinks 병합, 공식 단축 링크만) */
  keywordLinks: Record<string, string>;
  /** 쿠팡 앱이 없을 때 여는 쿠팡 홈 공식 단축 링크 */
  defaultHomeLink: string;
}

export type ResolvedPurchaseLink =
  | { source: 'user' | 'product'; url: string }
  | { source: 'search'; query: string; deepLink: string; fallbackUrl: string };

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

/** 사용자 링크가 예전 에러 주소(아이폰 Akamai 차단)인지 */
export function isBlockedPurchaseUrl(url: string): boolean {
  return BLOCKED_PURCHASE_URL_PATTERNS.some((pattern) => pattern.test(url.trim()));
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
 * 키워드별 매칭 규칙(제외 키워드·우선순위)은 앱 코드의 슬롯 정의에서만 온다.
 * 원격으로 추가된 키워드는 규칙 없이(우선순위 0) 매칭된다.
 */
const KEYWORD_RULES: ReadonlyMap<string, { exclude: readonly string[]; priority: number }> =
  new Map(
    PRODUCT_LINK_SLOTS.flatMap((slot) =>
      slot.keywords.map((keyword) => [
        normalizeName(keyword),
        {
          exclude: (slot.excludeKeywords ?? []).map(normalizeName),
          priority: slot.priority ?? 0,
        },
      ]),
    ),
  );

/** 로컬 폴백 설정 (`constants/monetization.ts` 값으로 구성) */
export const DEFAULT_AFFILIATE_CONFIG: AffiliateConfig = {
  isEnabled: AFFILIATE_LOCAL_ENABLED,
  keywordLinks: sanitizeKeywordLinks(DEFAULT_KEYWORD_LINKS),
  defaultHomeLink: DEFAULT_COUPANG_HOME_LINK,
};

let currentConfig: AffiliateConfig = DEFAULT_AFFILIATE_CONFIG;
let loadPromise: Promise<AffiliateConfig> | null = null;

/**
 * 신뢰할 수 없는 원격 JSON → 안전한 AffiliateConfig (실패 시 null).
 * - `isEnabled`·`defaultHomeLink`: 원격 값 우선
 * - `keywordLinks`: 로컬 기본 맵에 원격 맵을 덮어써 병합
 * - 예전 필드(`productLinks`, `searchUrlTemplate`, `partnerTag`)는 무시한다.
 */
export function parseAffiliateConfig(raw: unknown): AffiliateConfig | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.isEnabled !== 'boolean') return null;

  return {
    isEnabled: record.isEnabled,
    keywordLinks: {
      ...DEFAULT_AFFILIATE_CONFIG.keywordLinks,
      ...sanitizeKeywordLinks(record.keywordLinks),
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
 * 캐시는 원격 원본 JSON을 저장한다 → 앱 업데이트로 로컬 링크가 바뀌어도 병합이 다시 계산된다.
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
 * 품목명 → 공식 단축 링크 (없으면 null).
 * 공백 제거·소문자 품목명에 복합 키워드가 '포함'된 후보 중, 제외 키워드에 걸린 것을 빼고
 * priority 높은 순 → 더 긴 키워드 순으로 하나를 고른다.
 */
export function matchKeywordLink(
  name: string,
  keywordLinks: Record<string, string> = currentConfig.keywordLinks,
): string | null {
  const normalized = normalizeName(name);
  if (!normalized) return null;

  let best: { url: string; priority: number; length: number } | null = null;
  for (const [keyword, url] of Object.entries(keywordLinks)) {
    const key = normalizeName(keyword);
    if (!key || !normalized.includes(key)) continue;
    const rule = KEYWORD_RULES.get(key);
    if (rule?.exclude.some((word) => normalized.includes(word))) continue;
    const candidate = { url, priority: rule?.priority ?? 0, length: key.length };
    if (
      !best ||
      candidate.priority > best.priority ||
      (candidate.priority === best.priority && candidate.length > best.length)
    ) {
      best = candidate;
    }
  }
  return best?.url ?? null;
}

/** 쿠팡 앱 검색 딥링크 (coupang://search?q=<품목명>) */
export function buildAppSearchDeepLink(name: string): string {
  return COUPANG_APP_SEARCH_DEEPLINK.replace(QUERY_PLACEHOLDER, encodeURIComponent(name.trim()));
}

export function resolvePurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'purchaseUrl'>,
  config: AffiliateConfig = currentConfig,
): ResolvedPurchaseLink {
  const userUrl = item.purchaseUrl?.trim();
  if (userUrl && !isBlockedPurchaseUrl(userUrl)) return { source: 'user', url: ensureScheme(userUrl) };

  if (config.isEnabled) {
    const productUrl = matchKeywordLink(item.name, config.keywordLinks);
    if (productUrl) return { source: 'product', url: productUrl };
  }

  const query = item.name.trim();
  return {
    source: 'search',
    query,
    deepLink: buildAppSearchDeepLink(query),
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
 * - 사용자 링크 / 매칭된 공식 단축 링크: 그대로 연다.
 * - 그 외: 품목명을 조용히 클립보드에 복사(실패해도 무시) → 쿠팡 앱 검색 딥링크
 *   → 실패(앱 미설치) 시에만 쿠팡 홈. (canOpenURL은 Info.plist 스킴 등록이 필요해 쓰지 않는다)
 * 모든 경로가 실패했을 때만 안내 Alert를 띄운다.
 */
export async function openPurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'purchaseUrl'>,
): Promise<void> {
  const link = resolvePurchaseLink(item);

  if (link.source === 'search') {
    try {
      await Clipboard.setStringAsync(link.query);
    } catch {
      // 클립보드 복사는 검색 편의용 — 실패해도 이동은 계속한다
    }
    if (await tryOpen(link.deepLink)) return;
    if (await tryOpen(link.fallbackUrl)) return;
    console.warn('[affiliate] 쿠팡 열기 실패', link.deepLink, link.fallbackUrl);
  } else {
    if (await tryOpen(link.url)) return;
    console.warn('[affiliate] 링크 열기 실패', link.url);
  }
  Alert.alert('링크를 열 수 없어요', '구매 링크 주소를 확인해 주세요.');
}
