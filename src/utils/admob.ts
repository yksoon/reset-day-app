import { isRunningInExpoGo } from 'expo';
import type { ComponentType } from 'react';
import { Platform, TurboModuleRegistry } from 'react-native';

import { ADMOB_CONFIG, ADMOB_TEST_UNIT_IDS } from '@/constants/monetization';

import { requireGoogleMobileAds } from './requireGoogleMobileAds';

/**
 * Google AdMob 런타임 어댑터.
 *
 * `react-native-google-mobile-ads`는 Expo Go에 포함되지 않은 네이티브 모듈이라
 * 정적 import를 하면 Expo Go에서 즉시 크래시한다. 그래서
 *  1) Expo Go / 웹이면 아예 로드하지 않고 (→ Mock 광고 UI),
 *  2) 네이티브 모듈이 실제 바이너리에 링크되어 있을 때만,
 *  3) try/catch 안의 `require`로 지연 로드한다 (`requireGoogleMobileAds.native.ts`, 웹은 null 스텁).
 *     Metro는 try/catch 안의 require를 '옵셔널 의존성'으로 처리하므로
 *     패키지가 설치되지 않은 지금도 번들 에러가 나지 않는다.
 *
 * → EAS Build에서 패키지를 설치하고 빌드하면 코드 수정 없이 실제 광고로 전환된다.
 *   (전환 절차: CLAUDE.md §4.1)
 */

// ── 사용하는 API의 최소 타입 (패키지 미설치 상태에서도 타입 체크가 통과하도록 직접 선언) ──

export interface AdRequestOptions {
  requestNonPersonalizedAdsOnly?: boolean;
}

export interface BannerAdProps {
  unitId: string;
  size: string;
  requestOptions?: AdRequestOptions;
  onAdFailedToLoad?: (error: unknown) => void;
}

/** UMP 동의 정보 (AdsConsent가 돌려주는 값 중 사용하는 부분) */
export interface AdsConsentInfo {
  canRequestAds: boolean;
  status: string;
  privacyOptionsRequirementStatus: string;
}

export interface AdsConsentDebugOptions {
  debugGeography?: number;
  testDeviceIdentifiers?: string[];
}

interface GoogleMobileAdsModule {
  default: () => { initialize: () => Promise<unknown> };
  AdsConsent: {
    gatherConsent: (options?: AdsConsentDebugOptions) => Promise<AdsConsentInfo>;
    getConsentInfo: () => Promise<AdsConsentInfo>;
    showPrivacyOptionsForm: () => Promise<AdsConsentInfo>;
  };
  AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: string };
  AdsConsentDebugGeography: { EEA: number };
  BannerAd: ComponentType<BannerAdProps>;
  BannerAdSize: { BANNER: string };
  TestIds: { BANNER: string };
}

/** react-native-google-mobile-ads의 네이티브 모듈 이름 */
const NATIVE_MODULE_NAME = 'RNGoogleMobileAdsModule';

function loadGoogleMobileAds(): GoogleMobileAdsModule | null {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return null;
  try {
    if (isRunningInExpoGo()) return null;
    // 패키지는 있어도 네이티브 바이너리에 링크되지 않은 경우(재빌드 전 dev client 등)를 걸러낸다
    if (TurboModuleRegistry.get(NATIVE_MODULE_NAME) == null) return null;
    // 플랫폼별 파일: 네이티브만 실제 require, 웹은 null (웹 번들에 패키지가 들어가지 않게)
    return (requireGoogleMobileAds() as GoogleMobileAdsModule | null) ?? null;
  } catch {
    return null;
  }
}

/** 실제 AdMob 모듈. Expo Go·웹·미설치 환경에서는 null → Mock UI */
export const googleMobileAds: GoogleMobileAdsModule | null = loadGoogleMobileAds();

export const isNativeAdsAvailable = googleMobileAds !== null;

export type AdFormat = 'banner';

/**
 * 광고 단위 ID (현재 하단 배너만 사용).
 * - 개발 중(`__DEV__`): **무조건** Google 테스트 ID (`TestIds`, 모듈이 없으면 같은 값의 상수) — 무효 트래픽 방지.
 * - 프로덕션: 플랫폼별 실제 단위 ID. 비어 있으면 null → 광고를 요청하지 않는다.
 */
export function getAdUnitId(format: AdFormat): string | null {
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  if (__DEV__) {
    return googleMobileAds ? googleMobileAds.TestIds.BANNER : ADMOB_TEST_UNIT_IDS[format][platform];
  }
  return ADMOB_CONFIG.bannerUnitId[platform] || null;
}

export const AD_REQUEST_OPTIONS: AdRequestOptions = {
  requestNonPersonalizedAdsOnly: ADMOB_CONFIG.requestNonPersonalizedAdsOnly,
};
