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

/** 쿠팡 파트너스 트래킹 코드. 아래 단축 링크들은 모두 이 계정으로 발급된 링크다 */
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
 * 수익이 집계되는 공식 파트너스 단축 링크의 접두사.
 * 쿠팡 공식 유니버설 링크라 앱이 설치돼 있으면 쿠팡 앱이 바로 열리고, 트래킹 쿠키가 심어진다.
 * 이 접두사로 시작하지 않는 키워드 링크·홈 링크(원격·로컬 모두)는 무시한다.
 *
 * ⛔ 제휴가 켜져 있을 때 이 접두사 외의 쿠팡 주소는 열지 않는다:
 *    - `coupang://` 앱 딥링크 → 파트너스 수익 집계 안 됨
 *    - 웹 검색 URL(m.coupang.com/nm/search·applink 등) → 아이폰 사파리 리다이렉트 중 Akamai 'Access Denied'
 */
export const COUPANG_PARTNER_LINK_PREFIX = 'https://link.coupang.com/';

/**
 * 키워드에 매칭되지 않는 사용자 정의 품목용 '쿠팡 홈' 파트너스 단축 링크 (AF6940907 발급).
 * 품목명을 클립보드에 복사한 뒤 이 링크를 연다 → 쿠팡 검색창에 붙여넣기만 하면 된다.
 * 원격 JSON의 `defaultHomeLink`가 있으면 그 값이 우선한다.
 */
export const DEFAULT_COUPANG_HOME_LINK = 'https://link.coupang.com/a/iuhxbjtYzs';

/**
 * 제휴가 꺼져 있을 때(스토어 심사 중 등) 여는 트래킹 없는 쿠팡 홈.
 * 검색 쿼리가 없는 홈 주소라 리다이렉트 인코딩 문제와 무관하다.
 */
export const COUPANG_PLAIN_HOME_URL = 'https://www.coupang.com/';

/** 핵심 8대 품목 공식 파트너스 단축 링크 (AF6940907 발급) */
const LINK_TOOTHBRUSH = 'https://link.coupang.com/a/iuhzp5dTCS';
const LINK_SHOWER_FILTER = 'https://link.coupang.com/a/iuhA2toIAS';
const LINK_KITCHEN_SPONGE = 'https://link.coupang.com/a/iuhCTxkOQ0';
const LINK_WATER_FILTER = 'https://link.coupang.com/a/iuhDLadTYO';
const LINK_AIRCON_FILTER = 'https://link.coupang.com/a/iuhFbLtfzg';
const LINK_LENS_SOLUTION = 'https://link.coupang.com/a/iuhFQqmPKe';
const LINK_WIPER = 'https://link.coupang.com/a/iuhGGEjiCa';
const LINK_ENGINE_OIL = 'https://link.coupang.com/a/iuhHJBrZxA';

/**
 * 키워드 → 공식 단축 링크 (유사어 포함).
 * 매칭 규칙(`affiliate.ts`): 품목명·키워드 모두 공백 제거 + 소문자로 정규화한 뒤
 * 품목명에 키워드가 '포함'되면 매칭, 여러 개가 겹치면 **더 긴 키워드가 우선**한다.
 *   예) '세면대 필터 교체' → '세면대필터', '공기청정기 필터' → '공기청정기필터'(에어컨 필터 링크)
 * 띄어쓰기 변형은 정규화로 같아지지만, 원격 Gist에 그대로 옮겨 쓰기 쉽도록 함께 적어 둔다.
 * 원격 `keywordLinks`와 합쳐지며, 같은 키워드는 원격 값이 우선한다.
 */
export const DEFAULT_KEYWORD_LINKS: Record<string, string> = {
  // 칫솔
  칫솔: LINK_TOOTHBRUSH,
  전동칫솔: LINK_TOOTHBRUSH,
  치간칫솔: LINK_TOOTHBRUSH,
  // 샤워기 필터
  '샤워기 필터': LINK_SHOWER_FILTER,
  샤워기필터: LINK_SHOWER_FILTER,
  샤워기: LINK_SHOWER_FILTER,
  '세면대 필터': LINK_SHOWER_FILTER,
  세면대필터: LINK_SHOWER_FILTER,
  // 주방 수세미
  '주방 수세미': LINK_KITCHEN_SPONGE,
  주방수세미: LINK_KITCHEN_SPONGE,
  수세미: LINK_KITCHEN_SPONGE,
  행주: LINK_KITCHEN_SPONGE,
  // 정수기 필터
  '정수기 필터': LINK_WATER_FILTER,
  정수기필터: LINK_WATER_FILTER,
  정수기: LINK_WATER_FILTER,
  '브리타 필터': LINK_WATER_FILTER,
  브리타필터: LINK_WATER_FILTER,
  브리타: LINK_WATER_FILTER,
  // 에어컨 필터
  '에어컨 필터': LINK_AIRCON_FILTER,
  에어컨필터: LINK_AIRCON_FILTER,
  에어컨: LINK_AIRCON_FILTER,
  '공기청정기 필터': LINK_AIRCON_FILTER,
  공기청정기필터: LINK_AIRCON_FILTER,
  // 렌즈 세척액
  '렌즈 세척액': LINK_LENS_SOLUTION,
  렌즈세척액: LINK_LENS_SOLUTION,
  렌즈: LINK_LENS_SOLUTION,
  리뉴: LINK_LENS_SOLUTION,
  // 자동차 와이퍼
  '자동차 와이퍼': LINK_WIPER,
  자동차와이퍼: LINK_WIPER,
  와이퍼: LINK_WIPER,
  // 자동차 엔진오일
  '자동차 엔진오일': LINK_ENGINE_OIL,
  자동차엔진오일: LINK_ENGINE_OIL,
  엔진오일: LINK_ENGINE_OIL,
  '엔진 오일': LINK_ENGINE_OIL,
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
