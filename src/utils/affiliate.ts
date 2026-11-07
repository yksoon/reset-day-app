import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

import {
  AFFILIATE_FETCH_TIMEOUT_MS,
  AFFILIATE_GIST_RAW_URL,
  AFFILIATE_HEALTHCHECK_CACHE_MS,
  AFFILIATE_HEALTHCHECK_TIMEOUT_MS,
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
import { isWithinMs } from './date';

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

/** 설정 모달 앱 정보에 노출하는 안내 (비공개 릴레이는 앱에서 감지할 수 없어 사용자 안내로 보완) */
export const PRIVATE_RELAY_TIP =
  "💡 쿠팡 연결 시 '권한 없음' 화면이 뜨면 iPhone 설정 > iCloud > 비공개 릴레이를 잠시 꺼주세요.";

// ── 단축 링크 사전 헬스체크 ──────────────────────────────────────

/**
 * - `ok`: 정상 응답 → 단축 링크를 연다
 * - `blocked`: 403 / 'Access Denied' / 네트워크 오류 → 단축 링크 대신 쿠팡 앱 딥링크로 우회
 * - `unknown`: 1.2초 안에 응답이 없음(느린 네트워크) → 판단 불가, 수익을 지키기 위해 단축 링크를 연다
 */
export type LinkHealth = 'ok' | 'blocked' | 'unknown';

/** 같은 네트워크에서 탭마다 기다리지 않도록 결과를 잠시 재사용한다 (unknown은 저장하지 않음) */
let healthCache: { health: Exclude<LinkHealth, 'unknown'>; checkedAt: Date } | null = null;

function isAccessDeniedText(text: string): boolean {
  return /access denied|사용권한이 없습니다/i.test(text);
}

/**
 * 파트너스 단축 링크(link.coupang.com)가 현재 네트워크에서 쿠팡 방화벽에 막히는지 미리 확인한다.
 * ⚠️ iCloud 비공개 릴레이는 Safari 트래픽만 프록시를 태우므로 이 앱 내부 fetch로는 감지되지 않는다
 *    (VPN처럼 앱 트래픽까지 막히는 경우만 감지) → PRIVATE_RELAY_TIP 안내로 보완.
 */
export async function checkPartnerLinkHealth(url: string): Promise<LinkHealth> {
  if (healthCache && isWithinMs(healthCache.checkedAt, AFFILIATE_HEALTHCHECK_CACHE_MS)) {
    return healthCache.health;
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, AFFILIATE_HEALTHCHECK_TIMEOUT_MS);

  let health: LinkHealth;
  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (response.status === 403) {
      health = 'blocked';
    } else if (response.ok) {
      health = 'ok';
    } else {
      // 403이 아닌 오류 응답: 본문에 방화벽 차단 문구가 있을 때만 차단으로 본다
      let text = '';
      try {
        text = await response.text();
      } catch {
        // 본문을 못 읽으면 판단 불가
      }
      health = isAccessDeniedText(text) ? 'blocked' : 'unknown';
    }
  } catch {
    health = timedOut ? 'unknown' : 'blocked';
  } finally {
    clearTimeout(timer);
  }

  if (health !== 'unknown') healthCache = { health, checkedAt: new Date() };
  return health;
}

/** 쿠팡이 차단된 네트워크에서 쿠팡 앱도 없을 때의 마지막 안내 */
function alertBlocked(url: string) {
  Alert.alert(
    '쿠팡 연결이 차단됐어요',
    'VPN 또는 iCloud 비공개 릴레이가 켜져 있으면 쿠팡 페이지가 열리지 않을 수 있어요.\n잠시 끄고 다시 시도해 주세요.',
    [
      { text: '닫기', style: 'cancel' },
      { text: '그래도 열기', onPress: () => void tryOpen(url) },
    ],
  );
}

/**
 * 파트너스 단축 링크 열기 (사전 헬스체크 포함).
 * 차단이 감지되면 Safari 에러 페이지 대신 쿠팡 앱 검색 딥링크로 우회한다.
 * @returns 실제로 무언가를 열었거나 안내를 띄웠으면 true
 */
async function openPartnerLinkSafely(url: string, query: string): Promise<boolean> {
  const health = await checkPartnerLinkHealth(url);
  if (health !== 'blocked') return tryOpen(url);

  console.warn('[affiliate] 쿠팡 방화벽 차단 감지 → 앱 딥링크로 우회', url);
  if (query && (await tryOpen(buildAppSearchDeepLink(query)))) return true;
  alertBlocked(url);
  return true;
}

async function copySilently(text: string) {
  try {
    await Clipboard.setStringAsync(text);
  } catch {
    // 클립보드 복사는 검색 편의용 — 실패해도 이동은 계속한다
  }
}

/**
 * 구매 버튼 처리 (화면은 이 함수만 호출한다). 정상 경로에서는 안내 팝업 없이 바로 이동한다.
 * - 사용자 링크 / 매칭된 공식 단축 링크: 사전 헬스체크 → 정상이면 연다, 차단이면 쿠팡 앱 검색으로 우회.
 * - 그 외: 품목명을 조용히 클립보드에 복사 → 쿠팡 앱 검색 딥링크
 *   → 실패(앱 미설치) 시에만 쿠팡 홈 (홈 단축 링크도 헬스체크).
 *   (canOpenURL은 Info.plist 스킴 등록이 필요해 쓰지 않는다)
 * 모든 경로가 실패했을 때만 안내 Alert를 띄운다.
 */
export async function openPurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'purchaseUrl'>,
): Promise<void> {
  const link = resolvePurchaseLink(item);
  const query = item.name.trim();

  if (link.source === 'search') {
    await copySilently(link.query);
    if (await tryOpen(link.deepLink)) return;
    // 쿠팡 앱이 없음 → 홈으로. 앱이 없으니 차단돼도 딥링크 우회는 불가 → 차단이면 안내만 띄운다
    if (isPartnerShortLink(link.fallbackUrl)) {
      if ((await checkPartnerLinkHealth(link.fallbackUrl)) === 'blocked') {
        alertBlocked(link.fallbackUrl);
        return;
      }
    }
    if (await tryOpen(link.fallbackUrl)) return;
    console.warn('[affiliate] 쿠팡 열기 실패', link.deepLink, link.fallbackUrl);
  } else {
    const opened = isPartnerShortLink(link.url)
      ? await openPartnerLinkSafely(link.url, query)
      : await tryOpen(link.url);
    if (opened) return;
    console.warn('[affiliate] 링크 열기 실패', link.url);
  }
  Alert.alert('링크를 열 수 없어요', '구매 링크 주소를 확인해 주세요.');
}
