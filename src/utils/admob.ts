import { isRunningInExpoGo } from 'expo';
import type { ComponentType } from 'react';
import { Platform, TurboModuleRegistry } from 'react-native';

import { ADMOB_CONFIG, ADMOB_TEST_UNIT_IDS } from '@/constants/monetization';

/**
 * Google AdMob 런타임 어댑터.
 *
 * `react-native-google-mobile-ads`는 Expo Go에 포함되지 않은 네이티브 모듈이라
 * 정적 import를 하면 Expo Go에서 즉시 크래시한다. 그래서
 *  1) Expo Go / 웹이면 아예 로드하지 않고 (→ Mock 광고 UI),
 *  2) 네이티브 모듈이 실제 바이너리에 링크되어 있을 때만,
 *  3) try/catch 안의 `require`로 지연 로드한다.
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

export interface InterstitialAdInstance {
  load: () => void;
  show: () => Promise<void>;
  addAdEventListener: (type: string, listener: (payload?: unknown) => void) => () => void;
}

interface GoogleMobileAdsModule {
  default: () => { initialize: () => Promise<unknown> };
  BannerAd: ComponentType<BannerAdProps>;
  BannerAdSize: { BANNER: string };
  InterstitialAd: {
    createForAdRequest: (unitId: string, options?: AdRequestOptions) => InterstitialAdInstance;
  };
  AdEventType: { LOADED: string; CLOSED: string; ERROR: string };
  TestIds: { BANNER: string; INTERSTITIAL: string };
}

/** react-native-google-mobile-ads의 네이티브 모듈 이름 */
const NATIVE_MODULE_NAME = 'RNGoogleMobileAdsModule';

function loadGoogleMobileAds(): GoogleMobileAdsModule | null {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return null;
  try {
    if (isRunningInExpoGo()) return null;
    // 패키지는 있어도 네이티브 바이너리에 링크되지 않은 경우(재빌드 전 dev client 등)를 걸러낸다
    if (TurboModuleRegistry.get(NATIVE_MODULE_NAME) == null) return null;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-google-mobile-ads') as GoogleMobileAdsModule;
  } catch {
    return null;
  }
}

/** 실제 AdMob 모듈. Expo Go·웹·미설치 환경에서는 null → Mock UI */
export const googleMobileAds: GoogleMobileAdsModule | null = loadGoogleMobileAds();

export const isNativeAdsAvailable = googleMobileAds !== null;

export type AdFormat = 'banner' | 'interstitial';

/**
 * 광고 단위 ID.
 * - 개발 중(`__DEV__`): **무조건** Google 테스트 ID (`TestIds`, 모듈이 없으면 같은 값의 상수) — 무효 트래픽 방지.
 * - 프로덕션: 플랫폼별 실제 단위 ID. 아직 발급받지 않은 형식이면 null → 광고를 요청하지 않는다.
 */
export function getAdUnitId(format: AdFormat): string | null {
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  if (__DEV__) {
    if (googleMobileAds) {
      return format === 'banner' ? googleMobileAds.TestIds.BANNER : googleMobileAds.TestIds.INTERSTITIAL;
    }
    return ADMOB_TEST_UNIT_IDS[format][platform];
  }
  const ids = format === 'banner' ? ADMOB_CONFIG.bannerUnitId : ADMOB_CONFIG.interstitialUnitId;
  return ids[platform];
}

export const AD_REQUEST_OPTIONS: AdRequestOptions = {
  requestNonPersonalizedAdsOnly: ADMOB_CONFIG.requestNonPersonalizedAdsOnly,
};

let initPromise: Promise<void> | null = null;

/** 앱 시작 시 1회 SDK 초기화. Mock 환경에서는 아무것도 하지 않으며 절대 throw하지 않는다 */
export function initializeAds(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    if (!googleMobileAds) return;
    try {
      await googleMobileAds.default().initialize();
    } catch (error) {
      console.warn('[admob] 초기화 실패', error);
    }
  })();
  return initPromise;
}
