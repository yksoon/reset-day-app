/**
 * iOS/Android 전용: `react-native-google-mobile-ads`를 지연 로드한다.
 * 웹 번들에는 같은 이름의 `requireGoogleMobileAds.ts`(항상 null)가 들어가므로
 * 웹을 지원하지 않는 이 패키지가 웹 export(`eas update`)에 포함되지 않는다.
 * 호출부(`admob.ts`)가 Expo Go·네이티브 모듈 미링크 여부를 먼저 거르고 try/catch로 감싼다.
 */
export function requireGoogleMobileAds(): unknown {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('react-native-google-mobile-ads');
}
