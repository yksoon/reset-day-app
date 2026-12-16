import { create } from 'zustand';

import { googleMobileAds, type AdsConsentInfo } from './admob';

/**
 * Google UMP 광고 동의 + SDK 초기화.
 * AdsConsent는 정적 import하지 않고 `admob.ts`의 require 어댑터(Expo Go·웹은 null)를 쓴다.
 * ATT는 사용하지 않는다 (iOS도 UMP만).
 */

export const ADS_INIT_TIMEOUT_MS = 5000;

export type ConsentState = 'pending' | 'ready' | 'denied';

export interface ConsentSnapshot {
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
}

interface AdConsentStore {
  consentState: ConsentState;
  privacyOptionsRequired: boolean;
  apply: (snapshot: ConsentSnapshot) => void;
}

/** 비영속. 동의 값 자체(TC 문자열)는 UMP SDK가 기기에 저장한다 */
export const useAdConsentStore = create<AdConsentStore>((set) => ({
  consentState: 'pending',
  privacyOptionsRequired: false,
  apply: ({ canRequestAds, privacyOptionsRequired }) =>
    set({ consentState: canRequestAds ? 'ready' : 'denied', privacyOptionsRequired }),
}));

const NO_CONSENT: ConsentSnapshot = { canRequestAds: false, privacyOptionsRequired: false };

function toSnapshot(info: AdsConsentInfo): ConsentSnapshot {
  const required = googleMobileAds?.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
  return {
    canRequestAds: info.canRequestAds === true,
    privacyOptionsRequired: required !== undefined && info.privacyOptionsRequirementStatus === required,
  };
}

/** __DEV__에서만 EEA를 흉내 낸다. 테스트 기기 ID는 EXPO_PUBLIC_UMP_TEST_DEVICE_IDS(쉼표 구분) */
function debugOptions() {
  if (typeof __DEV__ === 'undefined' || !__DEV__ || !googleMobileAds) return {};
  const ids = (process.env.EXPO_PUBLIC_UMP_TEST_DEVICE_IDS ?? '')
    .split(',')
    .map((id: string) => id.trim())
    .filter(Boolean);
  return {
    debugGeography: googleMobileAds.AdsConsentDebugGeography.EEA,
    testDeviceIdentifiers: ids,
  };
}

/** 동의 정보 갱신 + 필요 시 동의 폼 표시 */
export async function gatherConsent(): Promise<ConsentSnapshot> {
  if (!googleMobileAds) return NO_CONSENT;
  return toSnapshot(await googleMobileAds.AdsConsent.gatherConsent(debugOptions()));
}

/** 설정의 '광고 개인정보 옵션' 폼을 열고 결과 상태를 반영한다. 실패해도 throw하지 않는다 */
export async function showPrivacyOptions(): Promise<void> {
  if (!googleMobileAds) return;
  try {
    const info = await googleMobileAds.AdsConsent.showPrivacyOptionsForm();
    useAdConsentStore.getState().apply(toSnapshot(info));
  } catch (error) {
    console.warn('[admob] 개인정보 옵션 폼 실패', error);
  }
}

async function resolveConsent(): Promise<ConsentSnapshot> {
  try {
    return await gatherConsent();
  } catch {
    try {
      if (!googleMobileAds) return NO_CONSENT;
      return toSnapshot(await googleMobileAds.AdsConsent.getConsentInfo());
    } catch {
      return NO_CONSENT;
    }
  }
}

async function run(): Promise<void> {
  const snapshot = await resolveConsent();
  useAdConsentStore.getState().apply(snapshot);
  if (!snapshot.canRequestAds || !googleMobileAds) return;
  try {
    await googleMobileAds.default().initialize();
  } catch (error) {
    console.warn('[admob] 초기화 실패', error);
  }
}

let initPromise: Promise<void> | null = null;

/** 앱 시작 시 1회: 동의 수집 → canRequestAds일 때만 SDK 초기화. 5초 타임아웃, 절대 throw하지 않는다 */
export function initializeAds(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      // 타임아웃: 동의 확인 전이면 광고 불가로 둔다 (다음 실행에서 재시도)
      if (useAdConsentStore.getState().consentState === 'pending') {
        useAdConsentStore.getState().apply(NO_CONSENT);
      }
      resolve();
    }, ADS_INIT_TIMEOUT_MS);
    run()
      .catch(() => undefined)
      .finally(() => {
        clearTimeout(timer);
        resolve();
      });
  });
  return initPromise;
}
