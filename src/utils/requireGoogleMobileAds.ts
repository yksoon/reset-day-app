/**
 * 웹 전용 스텁: AdMob은 iOS/Android에서만 동작하므로 항상 null (→ Mock 광고 UI).
 * 네이티브 구현은 `requireGoogleMobileAds.native.ts`.
 */
export function requireGoogleMobileAds(): unknown {
  return null;
}
