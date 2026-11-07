import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';

import type { ConsumableItem } from '@/types/consumable';

import { normalizeName } from './consumable';

/**
 * 쿠팡 파트너스 3단계 하이브리드 매칭
 * 1순위 item.purchaseUrl → 2순위 (isEnabled) 키워드 매칭 파트너스 링크 → 3순위 품목명 검색 링크
 */

export interface AffiliateConfig {
  isEnabled: boolean;
  /** { '칫솔': 'https://link.coupang.com/a/xxxx', ... } */
  keywordLinks: Record<string, string>;
  /** `{query}` 자리에 URL 인코딩된 품목명이 들어간다 */
  searchUrlTemplate: string;
}

export type PurchaseLinkSource = 'user' | 'affiliate' | 'search';

export interface ResolvedPurchaseLink {
  url: string;
  source: PurchaseLinkSource;
}

export const AFFILIATE_DISCLOSURE =
  '제공되는 구매 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

/**
 * 원격 설정 JSON 주소 (GitHub Gist raw URL 등).
 * 비워두면 원격 fetch 없이 로컬 폴백만 사용한다.
 * 예: 'https://gist.githubusercontent.com/<user>/<gistId>/raw/reset-day-affiliate.json'
 *
 * 원격 JSON 형식:
 * { "isEnabled": true, "keywordLinks": { "칫솔": "https://link.coupang.com/a/..." },
 *   "searchUrlTemplate": "https://www.coupang.com/np/search?q={query}" }
 */
export const AFFILIATE_REMOTE_CONFIG_URL = '';

const CACHE_KEY = 'reset-day-affiliate-config';
const FETCH_TIMEOUT_MS = 4000;
const QUERY_PLACEHOLDER = '{query}';

/** 로컬 폴백: 심사 안전을 위해 기본값은 제휴 OFF */
export const DEFAULT_AFFILIATE_CONFIG: AffiliateConfig = {
  isEnabled: false,
  keywordLinks: {},
  searchUrlTemplate: `https://www.coupang.com/np/search?q=${QUERY_PLACEHOLDER}`,
};

let currentConfig: AffiliateConfig = DEFAULT_AFFILIATE_CONFIG;
let loadPromise: Promise<AffiliateConfig> | null = null;

function isHttpUrl(value: unknown): value is string {
  return typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim());
}

/** 신뢰할 수 없는 JSON을 안전한 AffiliateConfig로 변환 (실패 시 null) */
export function parseAffiliateConfig(raw: unknown): AffiliateConfig | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.isEnabled !== 'boolean') return null;

  const keywordLinks: Record<string, string> = {};
  if (typeof record.keywordLinks === 'object' && record.keywordLinks !== null) {
    for (const [keyword, url] of Object.entries(record.keywordLinks as Record<string, unknown>)) {
      if (keyword.trim() && isHttpUrl(url)) keywordLinks[keyword.trim()] = url.trim();
    }
  }

  const template = record.searchUrlTemplate;
  const searchUrlTemplate =
    isHttpUrl(template) && template.includes(QUERY_PLACEHOLDER)
      ? template.trim()
      : DEFAULT_AFFILIATE_CONFIG.searchUrlTemplate;

  return { isEnabled: record.isEnabled, keywordLinks, searchUrlTemplate };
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
  if (!AFFILIATE_REMOTE_CONFIG_URL) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(AFFILIATE_REMOTE_CONFIG_URL, {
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

export function buildSearchUrl(name: string, config: AffiliateConfig = currentConfig): string {
  return config.searchUrlTemplate.replace(QUERY_PLACEHOLDER, encodeURIComponent(name.trim()));
}

export function resolvePurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'purchaseUrl'>,
  config: AffiliateConfig = currentConfig,
): ResolvedPurchaseLink {
  const userUrl = item.purchaseUrl?.trim();
  if (userUrl) return { url: ensureScheme(userUrl), source: 'user' };

  if (config.isEnabled) {
    const affiliateUrl = findKeywordLink(item.name, config.keywordLinks);
    if (affiliateUrl) return { url: affiliateUrl, source: 'affiliate' };
  }

  return { url: buildSearchUrl(item.name, config), source: 'search' };
}

/** 구매 링크 열기 (쿠팡 앱 설치 시 앱, 아니면 브라우저). 성공 여부 반환 */
export async function openPurchaseLink(
  item: Pick<ConsumableItem, 'name' | 'purchaseUrl'>,
): Promise<boolean> {
  const { url } = resolvePurchaseLink(item);
  try {
    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.warn('[affiliate] 링크 열기 실패', url, error);
    return false;
  }
}
