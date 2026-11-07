import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

import {
  AFFILIATE_FETCH_TIMEOUT_MS,
  AFFILIATE_GIST_RAW_URL,
  AFFILIATE_LOCAL_ENABLED,
  COUPANG_PARTNER_LINK_PREFIX,
  COUPANG_PLAIN_HOME_URL,
  DEFAULT_COUPANG_HOME_LINK,
  DEFAULT_KEYWORD_LINKS,
} from '@/constants/monetization';
import type { ConsumableItem } from '@/types/consumable';

import { normalizeName } from './consumable';

/**
 * 쿠팡 파트너스 링크 결정 — "수익 누수 0%": 제휴가 켜져 있으면 공식 단축 링크(link.coupang.com)만 연다.
 *
 * 1순위  item.purchaseUrl (사용자가 직접 넣은 링크) → 바로 열기
 * 2순위  품목명(공백 제거·부분 일치)에 매칭되는 '단일 상품 상세페이지' 공식 단축 링크 → 바로 열기
 * 3순위  그 외 모든 품목 → 품목명 클립보드 복사 + 안내 Alert → [쿠팡 열기] 시 '쿠팡 홈' 단축 링크
 *        (검색 결과 URL 단축 링크·coupang:// 딥링크·웹 검색 URL은 쓰지 않는다:
 *         아이폰 applink 리다이렉트 Akamai 차단 / 수익 집계 누락)
 * 제휴 OFF(심사 중): 같은 복사·안내 흐름으로 트래킹 없는 쿠팡 홈
 *
 * 수익화 상수(파트너 ID, Gist URL, 단축 링크·유사어 맵)는 `src/constants/monetization.ts`.
 */

export interface AffiliateConfig {
  isEnabled: boolean;
  /** 키워드 → 공식 단축 링크 (로컬 기본 맵 + 원격 맵 병합, 공식 단축 링크만 남는다) */
  keywordLinks: Record<string, string>;
  /** 매칭 실패 시 여는 '쿠팡 홈' 공식 단축 링크 */
  defaultHomeLink: string;
}

export type PurchaseLinkSource = 'user' | 'affiliate' | 'home';

export interface ResolvedPurchaseLink {
  source: PurchaseLinkSource;
  url: string;
  /** 열기 전에 클립보드로 복사할 검색어 (홈으로 보낼 때만) */
  copyText?: string;
}

export const AFFILIATE_DISCLOSURE =
  '제공되는 구매 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

const CACHE_KEY = 'reset-day-affiliate-config';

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

/** 키워드 맵 정리: 빈 키워드·빈 값·공식 단축 링크가 아닌 주소는 버린다 */
function sanitizeKeywordLinks(raw: unknown): Record<string, string> {
  const keywordLinks: Record<string, string> = {};
  if (typeof raw !== 'object' || raw === null) return keywordLinks;
  for (const [keyword, url] of Object.entries(raw as Record<string, unknown>)) {
    if (keyword.trim() && isPartnerShortLink(url)) keywordLinks[keyword.trim()] = url.trim();
  }
  return keywordLinks;
}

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
 * - `isEnabled`: 원격 값이 항상 우선 (심사 중 false)
 * - `keywordLinks`: 로컬 기본 맵에 원격 맵을 덮어써 병합 (원격에 없는 키워드도 로컬 링크로 매칭)
 * - `defaultHomeLink`: 공식 단축 링크일 때만 원격 값 사용
 * - 예전 필드(`searchUrlTemplate`, `partnerTag`)는 무시한다 — 검색 URL은 더 이상 열지 않는다.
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
 * 캐시는 원격 원본 JSON을 저장한다 → 앱 업데이트로 로컬 기본 링크가 바뀌어도 병합이 다시 계산된다.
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

/** 품목명(정규화)에 포함된 키워드 중 가장 긴(구체적인) 키워드의 링크 */
export function findKeywordLink(
  name: string,
  keywordLinks: Record<string, string>,
): string | null {
  const normalized = normalizeName(name);
  if (!normalized) return null;
  const keywords = Object.keys(keywordLinks)
    .map((keyword) => ({ keyword, key: normalizeName(keyword) }))
    .filter(({ key }) => key.length > 0)
    .sort((a, b) => b.key.length - a.key.length);
  for (const { keyword, key } of keywords) {
    if (normalized.includes(key)) return keywordLinks[keyword];
  }
  return null;
}

export function resolvePurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'purchaseUrl'>,
  config: AffiliateConfig = currentConfig,
): ResolvedPurchaseLink {
  const userUrl = item.purchaseUrl?.trim();
  if (userUrl) return { source: 'user', url: ensureScheme(userUrl) };

  const name = item.name.trim();
  if (!config.isEnabled) {
    return { source: 'home', url: COUPANG_PLAIN_HOME_URL, copyText: name };
  }

  // Case A: 키워드 매칭 → 해당 품목 공식 단축 링크
  const affiliateUrl = findKeywordLink(name, config.keywordLinks);
  if (affiliateUrl) return { source: 'affiliate', url: affiliateUrl };

  // Case B: 매칭 없음 → 품목명 복사 + 쿠팡 홈 공식 단축 링크 (트래킹 쿠키 확보)
  return { source: 'home', url: config.defaultHomeLink, copyText: name };
}

/** 링크 열기 (실패 시 사용자에게 안내). 절대 throw하지 않는다 */
async function openLink(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch (error) {
    console.warn('[affiliate] 링크 열기 실패', url, error);
    Alert.alert('링크를 열 수 없어요', '구매 링크 주소를 확인해 주세요.');
  }
}

/**
 * 구매 버튼 처리 (화면은 이 함수만 호출한다).
 * - 사용자 링크 / 키워드에 매칭된 단일 상품 단축 링크: 안내 없이 바로 연다.
 * - 그 외 모든 품목: 품목명을 클립보드에 복사 → '품목명 복사 완료 📋' 안내 → [쿠팡 열기] 시 홈 링크.
 *   (제휴 OFF여도 같은 흐름으로, 추적 코드 없는 쿠팡 홈을 연다)
 */
export async function openPurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'purchaseUrl'>,
): Promise<void> {
  const link = resolvePurchaseLink(item);

  if (!link.copyText) {
    await openLink(link.url);
    return;
  }

  const name = link.copyText;
  let copied = false;
  try {
    await Clipboard.setStringAsync(name);
    copied = true;
  } catch (error) {
    console.warn('[affiliate] 클립보드 복사 실패', error);
  }

  Alert.alert(
    copied ? '품목명 복사 완료 📋' : '쿠팡에서 검색해 보세요',
    copied
      ? `'${name}'이(가) 복사되었어요.\n쿠팡 검색창에 바로 [붙여넣기] 해보세요!`
      : `쿠팡 검색창에 '${name}'을(를) 입력해 보세요.`,
    [
      { text: '취소', style: 'cancel' },
      { text: '쿠팡 열기', onPress: () => void openLink(link.url) },
    ],
  );
}
