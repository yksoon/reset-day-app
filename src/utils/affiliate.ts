import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

import {
  AFFILIATE_FETCH_TIMEOUT_MS,
  AFFILIATE_CONFIG_URL,
  AFFILIATE_LINK_RESOLVE_CACHE_MS,
  AFFILIATE_LINK_RESOLVE_TIMEOUT_MS,
  AFFILIATE_LOCAL_ENABLED,
  BLOCKED_PURCHASE_URL_PATTERNS,
  CATEGORY_MATCH_PREFIX,
  COUPANG_APP_SEARCH_DEEPLINK,
  COUPANG_PARTNER_LINK_PREFIX,
  COUPANG_PLAIN_HOME_URL,
  DEFAULT_COUPANG_HOME_LINK,
  DEFAULT_KEYWORD_LINKS,
  GOOGLE_SHOPPING_HL,
  GOOGLE_SHOPPING_SEARCH_URL,
  PRODUCT_LINK_SLOTS,
} from '@/constants/monetization';
import { getManageUrl } from '@/constants/subscriptions';
import { getMessages, type AppLanguage } from '@/i18n';
import type { ConsumableCategory, ConsumableItem } from '@/types/consumable';

import { normalizeName } from './consumable';
import { isWithinMs } from './date';

/**
 * 구매 링크 (안내 팝업 없음)
 *
 * 언어 분기: 한국어(ko)는 아래 쿠팡 파트너스 하이브리드 연결, 그 외(en·ja·zh)는
 * 1순위 item.purchaseUrl → 없으면 구글 쇼핑 검색(`buildGoogleShoppingUrl`). 대가성 문구도 ko에서만 노출.
 *
 * [ko] 쿠팡 파트너스 하이브리드 연결
 *
 * 1순위  item.purchaseUrl — 단, 예전 에러 주소(m.coupang.com·applink·np/search)는 무시
 * 2순위  (제휴 ON) 111종(핵심 15 + 생활 48 + 세부 47 + 추가 1) 복합 키워드에 매칭되는 공식 단축 링크 → 바로 열기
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
  | { source: 'user' | 'product' | 'google'; url: string }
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
const KEYWORD_RULES: ReadonlyMap<
  string,
  { exclude: readonly string[]; priority: number; searchQuery: string }
> = new Map(
  PRODUCT_LINK_SLOTS.flatMap((slot) =>
    slot.keywords.map((keyword) => [
      normalizeName(keyword),
      {
        exclude: (slot.excludeKeywords ?? []).map(normalizeName),
        priority: slot.priority ?? 0,
        searchQuery: slot.searchQuery ?? slot.label,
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
  if (!AFFILIATE_CONFIG_URL) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AFFILIATE_FETCH_TIMEOUT_MS);
  try {
    // 캐시 우회: 기기 HTTP 캐시(no-store + 헤더) + GitHub Pages CDN(요청마다 다른 쿼리)
    const url = `${AFFILIATE_CONFIG_URL}?t=${Date.now()}`;
    const response = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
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
 * `category`가 `CATEGORY_MATCH_PREFIX`에 있으면 품목명 앞에 접두어를 붙여 매칭한다
 * (예: 카테고리 '자동차' + '에어컨 필터' → 차량용 에어컨 필터 슬롯).
 */
export function matchKeywordLink(
  name: string,
  keywordLinks: Record<string, string> = currentConfig.keywordLinks,
  category?: ConsumableCategory,
): string | null {
  return matchProductKeyword(name, keywordLinks, category)?.url ?? null;
}

/**
 * `matchKeywordLink`와 같은 규칙으로 매칭하고, 쿠팡 앱 검색에 쓸 대표 검색어도 함께 돌려준다.
 * 검색어는 슬롯의 `searchQuery ?? label`(예: '광순 칫솔' → '칫솔'), 원격 전용 키워드는 키워드 자체.
 */
export function matchProductKeyword(
  name: string,
  keywordLinks: Record<string, string> = currentConfig.keywordLinks,
  category?: ConsumableCategory,
): { url: string; searchQuery: string } | null {
  if (!normalizeName(name)) return null;
  const normalized = normalizeName((category ? (CATEGORY_MATCH_PREFIX[category] ?? '') : '') + name);

  let best: { url: string; searchQuery: string; priority: number; length: number } | null = null;
  for (const [keyword, url] of Object.entries(keywordLinks)) {
    const key = normalizeName(keyword);
    if (!key || !normalized.includes(key)) continue;
    const rule = KEYWORD_RULES.get(key);
    if (rule?.exclude.some((word) => normalized.includes(word))) continue;
    const candidate = {
      url,
      searchQuery: rule?.searchQuery ?? keyword.trim(),
      priority: rule?.priority ?? 0,
      length: key.length,
    };
    if (
      !best ||
      candidate.priority > best.priority ||
      (candidate.priority === best.priority && candidate.length > best.length)
    ) {
      best = candidate;
    }
  }
  return best ? { url: best.url, searchQuery: best.searchQuery } : null;
}

/** 쿠팡 앱 검색어: 슬롯에 매칭되면 대표 검색어, 아니면 품목명 그대로 */
export function getSearchQuery(
  name: string,
  keywordLinks: Record<string, string> = currentConfig.keywordLinks,
  category?: ConsumableCategory,
): string {
  return matchProductKeyword(name, keywordLinks, category)?.searchQuery ?? name.trim();
}

/** 쿠팡 앱 검색 딥링크 (coupang://search?q=<품목명>) */
export function buildAppSearchDeepLink(name: string): string {
  return COUPANG_APP_SEARCH_DEEPLINK.replace(QUERY_PLACEHOLDER, encodeURIComponent(name.trim()));
}

type PurchaseTarget = Pick<ConsumableItem, 'name' | 'purchaseUrl'> &
  Partial<Pick<ConsumableItem, 'category'>>;

/** 구독 항목은 구매 링크 대상이 아니다 (관리·해지 페이지는 `openManageLink`) */
function isSubscriptionTarget(item: Partial<Pick<ConsumableItem, 'category'>>): boolean {
  return item.category === '구독';
}

/** 구글 쇼핑 검색 URL (한국어 외 언어) */
export function buildGoogleShoppingUrl(name: string, language: Exclude<AppLanguage, 'ko'>): string {
  return GOOGLE_SHOPPING_SEARCH_URL.replace(QUERY_PLACEHOLDER, encodeURIComponent(name.trim())).replace(
    '{hl}',
    GOOGLE_SHOPPING_HL[language],
  );
}

/**
 * 구매 링크 결정.
 * - 공통 1순위: 사용자가 넣은 유효한 purchaseUrl
 * - ko: 쿠팡 (매칭 슬롯 단축 링크 → 쿠팡 앱 검색) / en·ja·zh: 구글 쇼핑 검색
 */
export function resolvePurchaseLink(
  item: PurchaseTarget,
  config: AffiliateConfig = currentConfig,
  language: AppLanguage = 'ko',
): ResolvedPurchaseLink | null {
  if (isSubscriptionTarget(item)) return null;
  const userUrl = item.purchaseUrl?.trim();
  if (userUrl && !isBlockedPurchaseUrl(userUrl)) return { source: 'user', url: ensureScheme(userUrl) };

  if (language !== 'ko') return { source: 'google', url: buildGoogleShoppingUrl(item.name, language) };

  if (config.isEnabled) {
    const productUrl = matchKeywordLink(item.name, config.keywordLinks, item.category);
    if (productUrl) return { source: 'product', url: productUrl };
  }

  const query = getSearchQuery(item.name, config.keywordLinks, item.category);
  return {
    source: 'search',
    query,
    deepLink: buildAppSearchDeepLink(query),
    fallbackUrl: getWebHomeUrl(config),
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

/** 설정 모달 앱 정보에 노출하는 안내 (비공개 릴레이는 앱에서 감지할 수 없어 사용자 안내로 보완) */
export const PRIVATE_RELAY_TIP =
  "💡 쿠팡 연결 시 '권한 없음' 화면이 뜨면 iPhone 설정 > iCloud > 비공개 릴레이를 잠시 꺼주세요.";

// ── 단축 링크 → coupang:// 딥링크 (Safari를 띄우지 않는 경로) ─────────────

/**
 * 왜 Safari를 띄우지 않나 (실기기 확인):
 *  - 쿠팡 앱이 완전히 종료된 상태에서 `Linking.openURL('https://link.coupang.com/...')`를 호출하면
 *    iOS가 유니버설 링크 대신 Safari를 먼저 연다 → iCloud 비공개 릴레이 프록시 IP(140.248.x.x) → Akamai 403.
 *  - 앱 내부 fetch는 비공개 릴레이를 타지 않아 파트너스 서버에 정상 도달한다(200/302).
 * → 앱 안에서 리다이렉트를 따라가 응답(최종 URL·본문)에서 `coupang://` 딥링크를 뽑아 직접 연다.
 */
export interface PartnerLinkResolution {
  /** 응답에서 추출한 쿠팡 앱 딥링크 (없으면 null) */
  deepLink: string | null;
  /** 앱 내부 요청까지 쿠팡 방화벽에 막혔는지 (VPN 등) — 403 또는 'Access Denied' 본문일 때만 true */
  blocked: boolean;
}

const resolveCache = new Map<string, { result: PartnerLinkResolution; resolvedAt: Date }>();

/**
 * HTML 엔티티·JS 이스케이프를 풀어 coupang:// 후보를 찾기 쉽게 만든다.
 * 쿠팡 랜딩 페이지는 딥링크를 `'coupang\x3A\x2F\x2Fmlp\x3F…'`처럼 `\xHH`로 이스케이프해 둔다 (2026-11 확인).
 * URL 인코딩은 여기서 풀지 않는다 — 바깥 딥링크 안의 인코딩된 파라미터(`rUrl=coupang%3A…`)가 깨진다.
 */
function unescapeForScan(text: string): string {
  return text
    .replace(/\\x([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\u([0-9a-f]{4})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&')
    .replace(/&#x2F;/gi, '/')
    .replace(/&#47;/g, '/');
}

/** 본문에 URL 인코딩된 채로만 있는 딥링크(`coupang%3A%2F%2F…`)를 풀어 낸다 */
function decodeEncodedDeepLinks(text: string): string {
  return text.replace(/coupang%3A%2F%2F[^"'\s<>&]*/gi, (encoded) => {
    try {
      return decodeURIComponent(encoded);
    } catch {
      return encoded;
    }
  });
}

/**
 * 응답(최종 URL + 본문)에서 쿠팡 앱 딥링크를 추출한다. 순수 함수 — 테스트 가능.
 * 여러 개면 파트너 트래킹(`lptag`, 인코딩된 `lptag%3D` 포함)이 붙은 것을 우선하고, 같으면 먼저 나온 것.
 * 공백·따옴표·꺾쇠 이후는 잘라낸다.
 */
export function extractCoupangDeepLink(finalUrl: string, body: string): string | null {
  const candidates: string[] = [];
  const pattern = /coupang:\/\/[^\s"'<>\\]+/gi;
  const unescaped = unescapeForScan(body);
  for (const source of [finalUrl, unescaped, decodeEncodedDeepLinks(unescaped)]) {
    for (const match of source.matchAll(pattern)) {
      const url = match[0].replace(/[),;]+$/, '');
      if (url.length > 'coupang://'.length && url.length <= 2048) candidates.push(url);
    }
  }
  if (candidates.length === 0) return null;
  return candidates.find((url) => /lptag(=|%3D)/i.test(url)) ?? candidates[0];
}

function isAccessDeniedText(text: string): boolean {
  return /access denied|사용권한이 없습니다/i.test(text);
}

/**
 * 앱 내부 fetch로 단축 링크의 리다이렉트를 따라가 `coupang://` 딥링크를 추출한다. 절대 throw하지 않는다.
 * - 타임아웃·네트워크 오류 → 추출 실패(deepLink null, blocked false)
 *   (리다이렉트가 coupang:// 같은 비 HTTP 스킴으로 가면 iOS fetch는 네트워크 오류가 나므로 '차단'으로 보지 않는다)
 * - 403 또는 'Access Denied' 본문 → blocked true (VPN처럼 앱 트래픽까지 막힌 경우)
 */
export async function resolvePartnerDeepLink(shortUrl: string): Promise<PartnerLinkResolution> {
  const cached = resolveCache.get(shortUrl);
  if (cached && isWithinMs(cached.resolvedAt, AFFILIATE_LINK_RESOLVE_CACHE_MS)) return cached.result;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AFFILIATE_LINK_RESOLVE_TIMEOUT_MS);
  let result: PartnerLinkResolution = { deepLink: null, blocked: false };
  let cacheable = false;
  try {
    const response = await fetch(shortUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });
    let body = '';
    try {
      body = await response.text();
    } catch {
      // 본문을 못 읽어도 최종 URL로 추출을 시도한다
    }
    const blocked = response.status === 403 || (!response.ok && isAccessDeniedText(body));
    result = { deepLink: blocked ? null : extractCoupangDeepLink(response.url ?? '', body), blocked };
    cacheable = true;
  } catch {
    // 타임아웃·네트워크 오류: 추출 실패로 처리 (캐시하지 않고 다음 탭에서 다시 시도)
  } finally {
    clearTimeout(timer);
  }

  if (cacheable) resolveCache.set(shortUrl, { result, resolvedAt: new Date() });
  return result;
}

/** 안내 Alert 문구 언어 (openPurchaseLink 호출 시 갱신) */
let alertLanguage: AppLanguage = 'ko';

/** 쿠팡이 차단된 네트워크에서 쿠팡 앱도 없을 때의 마지막 안내 */
function alertBlocked(url: string) {
  const t = getMessages(alertLanguage);
  Alert.alert(t.affiliate.blockedTitle, t.affiliate.blockedBody, [
    { text: t.common.close, style: 'cancel' },
    { text: t.affiliate.openAnyway, onPress: () => void tryOpen(url) },
  ]);
}

async function copySilently(text: string) {
  try {
    await Clipboard.setStringAsync(text);
  } catch {
    // 클립보드 복사는 검색 편의용 — 실패해도 이동은 계속한다
  }
}

/** 쿠팡 앱이 없을 때 웹으로 여는 쿠팡 홈 (제휴 ON: 홈 공식 단축 링크 / OFF: 트래킹 없는 홈) */
function getWebHomeUrl(config: AffiliateConfig = currentConfig): string {
  return config.isEnabled ? config.defaultHomeLink : COUPANG_PLAIN_HOME_URL;
}

/**
 * 쿠팡 앱 미설치 기기의 웹 폴백: 쿠팡 홈을 연다.
 * 앱 트래픽까지 막힌 네트워크(VPN 등)면 열어도 403이므로 안내 Alert만 띄운다.
 * @param knownBlocked 같은 네트워크에서 이미 차단을 확인했으면 true (홈 링크 확인 요청 생략)
 * @returns 무언가를 열었거나 안내를 띄웠으면 true
 */
async function openWebHome(homeUrl: string, knownBlocked = false): Promise<boolean> {
  const blocked =
    knownBlocked || (isPartnerShortLink(homeUrl) && (await resolvePartnerDeepLink(homeUrl)).blocked);
  if (blocked) {
    alertBlocked(homeUrl);
    return true;
  }
  return tryOpen(homeUrl);
}

/**
 * 파트너스 단축 링크 열기 — Safari를 띄우지 않는다.
 *  1) 앱 내부 fetch로 추출한 `coupang://` 딥링크
 *  2) 추출 실패 시 `coupang://search?q=<검색어>` (쿠팡 앱 콜드 스타트)
 *  3) 둘 다 실패(쿠팡 앱 미설치)할 때만 웹 브라우저 — 앱 트래픽까지 막혔으면 안내 Alert
 *     - `webFallback: 'home'`(매칭 슬롯): 슬롯 링크는 `np/search` 검색 결과 기반이라 모바일 브라우저에서
 *       `applink` 리다이렉트 중 '사용권한이 없습니다' 에러가 난다 → 검색어를 조용히 복사하고 쿠팡 홈을 연다.
 *     - `webFallback: 'shortUrl'`(사용자가 넣은 link.coupang.com 링크): 그 링크를 그대로 연다.
 * @returns 무언가를 열었거나 안내를 띄웠으면 true
 */
async function openPartnerLinkWithoutSafari(
  shortUrl: string,
  query: string,
  webFallback: 'home' | 'shortUrl',
): Promise<boolean> {
  const { deepLink, blocked } = await resolvePartnerDeepLink(shortUrl);
  if (deepLink && (await tryOpen(deepLink))) return true;
  if (query && (await tryOpen(buildAppSearchDeepLink(query)))) return true;

  // 여기부터는 쿠팡 앱이 없는 기기 — 웹으로만 열 수 있다
  if (webFallback === 'home') {
    if (query) await copySilently(query);
    return openWebHome(getWebHomeUrl(), blocked);
  }
  if (blocked) {
    alertBlocked(shortUrl);
    return true;
  }
  return tryOpen(shortUrl);
}

/**
 * 구매 버튼 처리 (화면은 이 함수만 호출한다). 정상 경로에서는 안내 팝업 없이 바로 이동한다.
 * - en·ja·zh: 사용자 링크가 없으면 구글 쇼핑 검색을 바로 연다 (쿠팡 경로를 타지 않는다).
 * - 공식 단축 링크(매칭 슬롯 · link.coupang.com 사용자 링크): Safari 없이 `coupang://`로 연다
 *   (`openPartnerLinkWithoutSafari`). 쿠팡 앱이 없으면 매칭 슬롯은 검색어 복사 + 쿠팡 홈, 사용자 링크는 그 링크.
 * - 그 밖의 사용자 링크: 그대로 연다.
 * - 미매칭 품목: 품목명을 조용히 클립보드에 복사 → `coupang://search` → 앱이 없으면 쿠팡 홈.
 * (canOpenURL은 Info.plist 스킴 등록이 필요하고 Expo Go에서 불가하므로 쓰지 않는다)
 * 모든 경로가 실패했을 때만 안내 Alert를 띄운다.
 */
export async function openPurchaseLink(
  item: PurchaseTarget,
  language: AppLanguage = 'ko',
): Promise<void> {
  alertLanguage = language;
  const link = resolvePurchaseLink(item, currentConfig, language);
  if (!link) return;
  const query = getSearchQuery(item.name, undefined, item.category);

  if (link.source === 'google') {
    if (await tryOpen(link.url)) return;
    console.warn('[affiliate] 구글 쇼핑 열기 실패', link.url);
  } else if (link.source === 'search') {
    await copySilently(link.query);
    if (await tryOpen(link.deepLink)) return;
    // 쿠팡 앱이 없음 → 웹으로 홈 (앱 트래픽까지 막힌 네트워크면 안내만)
    if (await openWebHome(link.fallbackUrl)) return;
    console.warn('[affiliate] 쿠팡 열기 실패', link.deepLink, link.fallbackUrl);
  } else {
    const opened = isPartnerShortLink(link.url)
      ? await openPartnerLinkWithoutSafari(link.url, query, link.source === 'product' ? 'home' : 'shortUrl')
      : await tryOpen(link.url);
    if (opened) return;
    console.warn('[affiliate] 링크 열기 실패', link.url);
  }
  const t = getMessages(language);
  Alert.alert(t.affiliate.openFailTitle, t.affiliate.openFailBody);
}

/** 구독 '관리·해지 페이지 열기' — 항목 manageUrl(https) → 플랫폼 기본 구독 페이지. 실패하면 안내 Alert */
export async function openManageLink(
  item: Pick<ConsumableItem, 'subscription'>,
  language: AppLanguage = 'ko',
): Promise<void> {
  const url = getManageUrl(item);
  if (await tryOpen(url)) return;
  console.warn('[subscription] 관리 페이지 열기 실패', url);
  const t = getMessages(language);
  Alert.alert(t.affiliate.openFailTitle, t.affiliate.openFailBody);
}
