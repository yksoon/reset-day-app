/**
 * 수익화 상수 — 쿠팡 파트너스 & Google AdMob 설정을 이 파일 한 곳에서 관리한다.
 *
 * - 쿠팡 파트너스 링크 결정 로직: `src/utils/affiliate.ts`
 * - AdMob 런타임 어댑터(Expo Go ↔ 네이티브 자동 전환): `src/utils/admob.ts`
 * - 광고 UI: `src/components/AdComponents.tsx`
 */

// ─────────────────────────────────────────────────────────────
// 쿠팡 파트너스
// ─────────────────────────────────────────────────────────────

/** 쿠팡 파트너스 트래킹 코드. 검색 링크 뒤에 `&lptag=<ID>`로 붙는다 */
export const COUPANG_PARTNER_ID = 'AF6940907';

/**
 * 제휴 링크 원격 제어 JSON (GitHub Gist raw URL).
 * 비워두면 원격 fetch 없이 아래 로컬 폴백만 사용한다.
 * 예: 'https://gist.githubusercontent.com/<user>/<gistId>/raw/reset-day-affiliate.json'
 *
 * - 원격 JSON 형식: `docs/affiliate-config.sample.json` (그대로 Gist에 올리면 된다)
 * - 원격(또는 마지막 성공 캐시) 값은 항상 로컬 값보다 우선한다 → 심사 중 `isEnabled: false`.
 */
export const AFFILIATE_GIST_RAW_URL = '';

/** 원격 설정 fetch 타임아웃 (실패해도 앱 사용을 막지 않는다) */
export const AFFILIATE_FETCH_TIMEOUT_MS = 4000;

/**
 * 원격 설정이 없을 때 쓰는 로컬 폴백의 제휴 활성화 여부.
 * ⚠️ 현재 실기기 테스트를 위해 true. 스토어 심사 제출 전에는
 *    원격 JSON에서 false를 내려주거나(권장), 이 값을 false로 바꾼다.
 */
export const AFFILIATE_LOCAL_ENABLED = true;

/**
 * 2순위 파트너스 단축 링크로 인정하는 주소 접두사.
 * 쿠팡 공식 유니버설 링크라 앱이 설치돼 있으면 쿠팡 앱이 바로 열린다.
 * 이 접두사로 시작하지 않는 키워드 링크(원격·로컬 모두)는 무시한다.
 */
export const COUPANG_PARTNER_LINK_PREFIX = 'https://link.coupang.com/';

/**
 * 3순위(검색 폴백) ① 쿠팡 앱 네이티브 딥링크. `{query}` = URL 인코딩된 품목명.
 * 사파리를 거치지 않고 설치된 쿠팡 앱의 검색 화면으로 바로 연다.
 */
export const COUPANG_APP_SEARCH_DEEPLINK = 'coupang://search?q={query}';

/**
 * 3순위(검색 폴백) ② 쿠팡 앱이 없을 때만 여는 웹 검색 주소.
 * 제휴가 켜져 있으면 뒤에 `&lptag=<파트너 ID>`가 붙는다.
 * ⚠️ `m.coupang.com/nm/search`·`applink.coupang.com`은 아이폰 사파리에서 리다이렉트 중
 *    퍼센트 인코딩이 깨져 Akamai 'Access Denied'가 나므로 절대 쓰지 않는다.
 */
export const COUPANG_WEB_SEARCH_URL = 'https://www.coupang.com/np/search?component=&q={query}&channel=user';

/**
 * 2순위 키워드별 베스트셀러 단축 링크 슬롯 (원터치 추천 프리셋 8종).
 * 쿠팡 파트너스 > 링크 생성에서 만든 'https://link.coupang.com/a/...' 만 넣는다 (검증된 실제 링크만).
 * 빈 문자열이거나 위 접두사가 아니면 무시되고 3순위 검색 폴백(앱 딥링크 → 웹)으로 연결된다.
 * 품목명에 키워드가 '포함'되면 매칭되며, 여러 개가 겹치면 더 긴 키워드가 우선한다.
 */
export const COUPANG_KEYWORD_LINKS: Record<string, string> = {
  칫솔: '',
  '샤워기 필터': '',
  수세미: '',
  '정수기 필터': '',
  '에어컨 필터': '',
  렌즈: '',
  와이퍼: '',
  엔진오일: '',
};

// ─────────────────────────────────────────────────────────────
// Google AdMob
// ─────────────────────────────────────────────────────────────

/**
 * AdMob 설정. 기본값은 모두 **Google 공식 테스트 ID** 이다 (실제 수익 발생 X, 계정 정지 위험 X).
 *
 * 실제 ID로 교체하는 방법 (AdMob 콘솔 > 앱 / 광고 단위):
 *  1. `appId.ios` / `appId.android`  → 'ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY' (물결표 ~)
 *     ⚠️ App ID는 네이티브 빌드 설정이라 이 값만으로는 반영되지 않는다.
 *        `app.json`의 `react-native-google-mobile-ads` 플러그인(iosAppId/androidAppId)에도 같은 값을 넣는다.
 *  2. `bannerUnitId` / `interstitialUnitId` → 'ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ' (슬래시 /)
 *  3. 개발 중(`__DEV__`)에는 `useTestIdsInDev: true`면 위 값과 관계없이 테스트 광고가 나온다.
 *     실제 단위 ID로 개발 중 광고를 반복 노출/클릭하면 AdMob 정책 위반이 될 수 있으니 유지 권장.
 *
 * 전환 절차 전체는 CLAUDE.md §4.1 'AdMob 실광고 전환 가이드' 참고.
 */
export const ADMOB_CONFIG = {
  /** 개발 빌드(__DEV__)에서는 항상 Google 테스트 광고 단위를 사용 */
  useTestIdsInDev: true,
  /** 맞춤형 광고 미사용 (동의(UMP) 흐름을 붙이기 전까지 안전한 기본값) */
  requestNonPersonalizedAdsOnly: true,
  appId: {
    // TODO(출시): 실제 iOS App ID로 교체
    ios: 'ca-app-pub-3940256099942544~1458002511',
    // TODO(출시): 실제 Android App ID로 교체
    android: 'ca-app-pub-3940256099942544~3347511713',
  },
  bannerUnitId: {
    // TODO(출시): 실제 iOS 배너 단위 ID로 교체
    ios: 'ca-app-pub-3940256099942544/2934735716',
    // TODO(출시): 실제 Android 배너 단위 ID로 교체
    android: 'ca-app-pub-3940256099942544/6300978111',
  },
  interstitialUnitId: {
    // TODO(출시): 실제 iOS 전면 광고 단위 ID로 교체
    ios: 'ca-app-pub-3940256099942544/4411468910',
    // TODO(출시): 실제 Android 전면 광고 단위 ID로 교체
    android: 'ca-app-pub-3940256099942544/1033173712',
  },
  /** 전면 광고 로드 대기 최대 시간. 넘으면 광고 없이 조용히 닫는다 */
  interstitialLoadTimeoutMs: 8000,
} as const;
