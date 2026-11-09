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

/** 쿠팡 파트너스 트래킹 코드. 아래 단축 링크들은 모두 이 계정으로 발급한다 */
export const COUPANG_PARTNER_ID = 'AF6940907';

/**
 * 제휴 링크 원격 제어 JSON (GitHub Gist raw URL).
 * 비워두면 원격 fetch 없이 아래 로컬 폴백만 사용한다.
 * commit 해시 없는 고정 raw URL이라 Gist를 수정하면 항상 최신 버전을 읽는다.
 *
 * - 관리(웹 편집): https://gist.github.com/yksoon/458a82ba6964f1704dfca01ae9b436b2
 * - 원격 JSON 형식: `docs/affiliate-config.sample.json` (그대로 Gist에 올리면 된다)
 * - 원격(또는 마지막 성공 캐시) 값은 항상 로컬 값보다 우선한다 → 심사 중 `isEnabled: false`.
 */
export const AFFILIATE_GIST_RAW_URL =
  'https://gist.githubusercontent.com/yksoon/458a82ba6964f1704dfca01ae9b436b2/raw/affiliate-config.sample.json';

/** 원격 설정 fetch 타임아웃 (실패해도 앱 사용을 막지 않는다) */
export const AFFILIATE_FETCH_TIMEOUT_MS = 4000;

/**
 * 원격 설정이 없을 때 쓰는 로컬 폴백의 제휴 활성화 여부.
 * ⚠️ 현재 실기기 테스트를 위해 true. 스토어 심사 제출 전에는
 *    원격 JSON에서 false를 내려주거나(권장), 이 값을 false로 바꾼다.
 */
export const AFFILIATE_LOCAL_ENABLED = true;

/**
 * 공식 파트너스 단축 링크 접두사. 슬롯 링크·홈 링크(원격·로컬 모두)는 이 접두사일 때만 인정한다.
 * 쿠팡 공식 유니버설 링크라 앱이 설치돼 있으면 쿠팡 앱이 바로 열리고, 트래킹 쿠키가 심어진다.
 *
 * ⛔ 쿠팡 웹 검색 URL(`np/search`, `m.coupang.com/nm/search`, `applink.coupang.com`)과
 *    검색 결과 URL로 만든 단축 링크는 쓰지 않는다 — 아이폰에서 리다이렉트 중 Akamai 'Access Denied'.
 */
export const COUPANG_PARTNER_LINK_PREFIX = 'https://link.coupang.com/';

/**
 * 쿠팡 앱 네이티브 검색 딥링크. `{query}` = URL 인코딩된 품목명.
 * 전용 단일 상품 링크가 없는 품목은 이 주소로 쿠팡 앱 검색 결과 화면에 바로 꽂는다.
 * ⚠️ 이 경로는 파트너스 트래킹이 붙지 않아 수익이 집계되지 않는다 → 주요 품목은 슬롯 링크를 채운다.
 */
export const COUPANG_APP_SEARCH_DEEPLINK = 'coupang://search?q={query}';

/**
 * 쿠팡 앱이 설치되지 않아 딥링크가 실패할 때 여는 '쿠팡 홈' 공식 단축 링크 (AF6940907 발급).
 * 아이폰에서 리다이렉트 오류 없이 열리는 것을 실기기에서 확인했다.
 * 원격 JSON의 `defaultHomeLink`가 있으면 그 값이 우선한다.
 */
export const DEFAULT_COUPANG_HOME_LINK = 'https://link.coupang.com/a/iuhxbjtYzs';

/**
 * 제휴가 꺼져 있을 때(스토어 심사 중 등) 딥링크 실패 시 여는 트래킹 없는 쿠팡 홈.
 * 검색 쿼리가 없는 홈 주소라 리다이렉트 인코딩 문제와 무관하다.
 */
export const COUPANG_PLAIN_HOME_URL = 'https://www.coupang.com/';

/**
 * 단축 링크를 Safari로 열지 않고 앱 내부 fetch로 리다이렉트를 따라가 `coupang://` 딥링크를 추출할 때의 타임아웃.
 * 앱 내부 요청은 iCloud 비공개 릴레이를 타지 않아 파트너스 서버에 정상 도달한다(실기기 확인).
 * 본문까지 읽어야 하므로 여유 있게 잡는다. 넘으면 `coupang://search?q=<품목명>`으로 연다.
 */
export const AFFILIATE_LINK_RESOLVE_TIMEOUT_MS = 2000;

/** 단축 링크 → 추출한 딥링크 결과 재사용 시간 (같은 품목 재탭 시 즉시 열기) */
export const AFFILIATE_LINK_RESOLVE_CACHE_MS = 10 * 60 * 1000;

/**
 * 사용자가 직접 넣은 구매 링크(purchaseUrl)라도 이 패턴이면 무시하고 슬롯/앱 검색으로 넘긴다.
 * 아이폰 사파리에서 리다이렉트 중 인코딩이 깨져 Akamai 'Access Denied'가 나는 예전 에러 주소들.
 */
export const BLOCKED_PURCHASE_URL_PATTERNS: readonly RegExp[] = [
  /^(https?:\/\/)?m\.coupang\.com(\/|$)/i,
  /^(https?:\/\/)?applink\.coupang\.com(\/|$)/i,
  /^(https?:\/\/)?(www\.)?coupang\.com\/np\/search/i,
];

// ── 핵심 소모품 15종 공식 단축 링크 슬롯 ────────────────────────────

/** 이륜차·특정 기기 키워드 — 자동차 엔진오일 슬롯에서 제외 */
const BIKE_KEYWORDS = ['슈퍼커브', '오토바이', '바이크', '스쿠터', '이륜차', '모터사이클', 'pcx'] as const;

export interface ProductLinkSlot {
  /** 슬롯 ID (로그·문서용) */
  id: string;
  label: string;
  /** 공식 파트너스 단축 링크 (https://link.coupang.com/a/...) */
  url: string;
  /**
   * **복합 키워드만** (공백 없이 적는다). '필터'·'오일'·'렌즈'·'샤워기'·'에어컨'·'청소' 같은
   * 1단어 일반 명사는 절대 단독 키워드로 넣지 않는다 → '슈퍼커브 필터'·'커피 필터'가 오매칭된다.
   */
  keywords: readonly string[];
  /** 품목명에 이 단어가 있으면 이 슬롯의 키워드로 매칭하지 않는다 (예: 엔진오일 ↔ 바이크) */
  excludeKeywords?: readonly string[];
  /** 브랜드처럼 더 구체적인 슬롯이 이기도록 하는 우선순위 (높을수록 우선, 기본 0) */
  priority?: number;
}

/**
 * 핵심 소모품 15종 (AF6940907 발급). 매칭 규칙은 `src/utils/affiliate.ts`의 `matchKeywordLink`:
 *  품목명 공백 제거·소문자 → 품목명에 키워드가 '포함'된 후보 중 제외 키워드에 걸린 것을 빼고
 *  → priority 높은 순 → 더 긴 키워드 순으로 하나를 고른다.
 *  예) '브리타 정수기 필터' → 브리타(priority) / '자동차 에어컨 필터' → 에어컨 필터
 *      '슈퍼커브 엔진오일' → 제외 → 앱 검색 / '슈퍼커브 필터'·'커피 필터'·'청소기 필터'·'건조기 필터' → 앱 검색
 */
export const PRODUCT_LINK_SLOTS: readonly ProductLinkSlot[] = [
  {
    id: 'toothbrush',
    label: '칫솔',
    url: 'https://link.coupang.com/a/iuhzp5dTCS',
    keywords: ['칫솔', '전동칫솔', '전동칫솔모', '전동칫솔헤드', '치간칫솔'],
  },
  {
    id: 'shower_filter',
    label: '샤워기 필터',
    url: 'https://link.coupang.com/a/iuhA2toIAS',
    keywords: ['샤워기필터', '샤워필터', '샤워헤드필터'],
  },
  {
    id: 'dish_sponge',
    label: '주방 수세미',
    url: 'https://link.coupang.com/a/iuhCTxkOQ0',
    keywords: ['주방수세미', '수세미', '일회용수세미', '설거지수세미'],
  },
  {
    id: 'water_filter',
    label: '정수기 필터',
    url: 'https://link.coupang.com/a/iuhDLadTYO',
    keywords: ['정수기필터', '언더싱크필터', '직수정수기필터'],
  },
  {
    id: 'aircon_filter',
    label: '에어컨 필터',
    url: 'https://link.coupang.com/a/iuhFbLtfzg',
    keywords: ['에어컨필터', '차량용에어컨필터', '자동차에어컨필터', '캐빈필터'],
  },
  {
    id: 'lens_solution',
    label: '렌즈 세척액',
    url: 'https://link.coupang.com/a/iuhFQqmPKe',
    keywords: ['렌즈세척액', '리뉴', '렌즈보존액', '렌즈통', '렌즈케이스'],
  },
  {
    id: 'car_wiper',
    label: '자동차 와이퍼',
    url: 'https://link.coupang.com/a/iuhGGEjiCa',
    keywords: ['자동차와이퍼', '와이퍼', '차량용와이퍼'],
  },
  {
    id: 'car_engine_oil',
    label: '자동차 엔진오일',
    url: 'https://link.coupang.com/a/iuhHJBrZxA',
    keywords: ['자동차엔진오일', '엔진오일'],
    excludeKeywords: BIKE_KEYWORDS,
  },
  {
    id: 'brita_filter',
    label: '브리타 필터',
    url: 'https://link.coupang.com/a/iuk2I5YU1Y',
    keywords: ['브리타필터', '브리타', '브리타리필', '막스트라'],
    priority: 1,
  },
  {
    id: 'sink_filter',
    label: '세면대 필터',
    url: 'https://link.coupang.com/a/iuk3kWZvB6',
    keywords: ['세면대필터', '수전필터', '싱크대필터', '주방수전필터'],
  },
  {
    id: 'air_purifier_filter',
    label: '공기청정기 필터',
    url: 'https://link.coupang.com/a/iuk3TbvTSC',
    keywords: ['공기청정기필터', '공청기필터'],
  },
  {
    id: 'razor_blade',
    label: '면도날',
    url: 'https://link.coupang.com/a/iuk4pk1DEW',
    keywords: ['면도날', '면도기날', '질레트', '도루코'],
  },
  {
    id: 'cleaning_sheet',
    label: '물걸레 청소포',
    url: 'https://link.coupang.com/a/iuk41PWyrs',
    keywords: ['물걸레청소포', '청소포', '정전기청소포', '부직포청소포'],
  },
  {
    id: 'tape_cleaner',
    label: '돌돌이 리필 (테이프크리너)',
    url: 'https://link.coupang.com/a/iuk5ANqGoS',
    keywords: ['테이프크리너', '테이프크리너리필', '돌돌이', '돌돌이리필', '찍찍이리필'],
  },
  {
    id: 'dehumidifier',
    label: '제습제',
    url: 'https://link.coupang.com/a/iuk56i15YO',
    keywords: ['제습제', '물먹는하마', '옷장제습제'],
  },
];

/**
 * 키워드 → 공식 단축 링크 (위 15개 슬롯에서 파생, 원격 Gist `keywordLinks`의 기본값).
 * 원격 `keywordLinks`가 있으면 이 맵에 덮어써 병합된다 (같은 키워드는 원격 값 우선).
 */
export const DEFAULT_KEYWORD_LINKS: Readonly<Record<string, string>> = Object.fromEntries(
  PRODUCT_LINK_SLOTS.flatMap((slot) => slot.keywords.map((keyword) => [keyword, slot.url])),
);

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
