/**
 * 수익화 상수 — 쿠팡 파트너스 & Google AdMob 설정을 이 파일 한 곳에서 관리한다.
 *
 * - 쿠팡 파트너스 링크 결정 로직: `src/utils/affiliate.ts`
 * - AdMob 런타임 어댑터(Expo Go ↔ 네이티브 자동 전환): `src/utils/admob.ts`
 * - 광고 UI: `src/components/AdComponents.tsx`
 */

import type { ConsumableCategory } from '@/types/consumable';

// ─────────────────────────────────────────────────────────────
// 쿠팡 파트너스
// ─────────────────────────────────────────────────────────────

/** 쿠팡 파트너스 트래킹 코드. 아래 단축 링크들은 모두 이 계정으로 발급한다 */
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

// ── 인기 소모품 전용 단일 상품 슬롯 ──────────────────────────────

export const PRODUCT_SLOT_IDS = [
  'toothbrush',
  'shower_filter',
  'sink_filter',
  'razor_blade',
  'dish_sponge',
  'brita_filter',
  'water_filter',
  'rubber_gloves',
  'home_aircon_filter',
  'cleaning_sheet',
  'dehumidifier',
  'lens_solution',
  'car_wiper',
  'car_aircon_filter',
  'car_engine_oil',
] as const;

export type ProductSlotId = (typeof PRODUCT_SLOT_IDS)[number];

export interface ProductSlot {
  /** 사람이 읽는 이름 (문서·로그용) */
  label: string;
  /**
   * 쿠팡 파트너스 [상품 링크]에서 만든 **단일 상품 상세페이지** 단축 링크 (https://link.coupang.com/...).
   * 비어 있으면('') 매칭돼도 쿠팡 앱 검색 딥링크로 동작한다.
   * ⛔ 검색 결과 URL(np/search?q=...)로 만든 단축 링크는 넣지 않는다.
   */
  url: string;
  /**
   * 항상 매칭하는 **복합 키워드** (용도가 드러나는 단어). '필터'·'오일'·'클리너' 같은 1단어 일반 명사 금지.
   * 매칭은 품목명·키워드 모두 공백 제거 + 소문자로 정규화한 뒤 '포함' 여부로 판단한다.
   */
  keywords: readonly string[];
  /** 품목 카테고리가 여기 포함될 때만 추가로 매칭하는 키워드 (예: 자동차 카테고리의 '에어컨 필터') */
  categoryKeywords?: { categories: readonly ConsumableCategory[]; keywords: readonly string[] };
  /** 이 카테고리의 품목에는 매칭하지 않는다 (예: 가정용 에어컨 필터 ↔ 자동차) */
  excludeCategories?: readonly ConsumableCategory[];
  /** 품목명에 이 단어가 있으면 매칭하지 않는다 (예: 엔진오일 ↔ 바이크) */
  excludeKeywords?: readonly string[];
  /** 브랜드 슬롯처럼 더 구체적인 슬롯이 이기도록 하는 우선순위 (높을수록 우선, 기본 0) */
  priority?: number;
}

/** 이륜차 키워드 — 자동차 엔진오일 슬롯에서 제외 */
const BIKE_KEYWORDS = ['슈퍼커브', '오토바이', '바이크', '스쿠터', '이륜차', '모터사이클', 'pcx'] as const;

/**
 * 인기 소모품 15개 슬롯. `url`에 단일 상품 단축 링크만 채우면 바로 작동한다.
 * 원격 JSON의 `productLinks: { [slotId]: url }`가 있으면 슬롯별로 그 값이 우선한다.
 *
 * 매칭 규칙(`src/utils/affiliate.ts` → `matchProductSlot`):
 *  1. 제외 카테고리·제외 키워드에 걸리면 그 슬롯은 건너뛴다.
 *  2. 남은 슬롯 중 품목명에 포함된 키워드가 있는 슬롯을 후보로 모은다.
 *  3. priority가 높은 슬롯 → 더 긴(구체적인) 키워드 순으로 하나를 고른다.
 *  예) '브리타 정수기 필터' → brita_filter (priority) / '자동차 에어컨 필터'(생활/가전) → car_aircon_filter (더 긴 키워드)
 *      '에어컨 필터' + 자동차 → car_aircon_filter, 그 외 카테고리 → home_aircon_filter
 *      '슈퍼커브 필터' → 매칭 없음(일반 명사 '필터'는 키워드가 아님) → 쿠팡 앱 검색
 *      '슈퍼커브 엔진오일' → 매칭 없음(바이크 제외) → 쿠팡 앱 검색
 */
export const PRODUCT_SLOTS: Record<ProductSlotId, ProductSlot> = {
  toothbrush: {
    label: '칫솔',
    url: '',
    keywords: ['칫솔', '전동칫솔모', '치간칫솔'],
  },
  shower_filter: {
    label: '샤워기 필터',
    url: '',
    keywords: ['샤워기 필터', '샤워필터'],
  },
  sink_filter: {
    label: '세면대 필터',
    url: '',
    keywords: ['세면대 필터', '수전필터'],
  },
  razor_blade: {
    label: '면도날',
    url: '',
    keywords: ['면도날', '면도기날'],
  },
  dish_sponge: {
    label: '주방 수세미',
    url: '',
    keywords: ['주방 수세미', '수세미', '일회용수세미'],
  },
  brita_filter: {
    label: '브리타 필터',
    url: '',
    keywords: ['브리타 필터', '브리타'],
    priority: 1,
  },
  water_filter: {
    label: '정수기 필터',
    url: '',
    keywords: ['정수기 필터', '언더싱크필터'],
  },
  rubber_gloves: {
    label: '고무장갑',
    url: '',
    keywords: ['고무장갑', '주방장갑'],
  },
  home_aircon_filter: {
    label: '가정용 에어컨 필터',
    url: '',
    keywords: ['가정용 에어컨 필터', '에어컨 필터', '공기청정기 필터'],
    excludeCategories: ['자동차'],
  },
  cleaning_sheet: {
    label: '청소포·테이프클리너',
    url: '',
    keywords: ['물걸레 청소포', '부직포 청소포', '청소포', '테이프크리너', '테이프클리너', '돌돌이 리필'],
  },
  dehumidifier: {
    label: '제습제',
    url: '',
    keywords: ['제습제', '물먹는하마'],
  },
  lens_solution: {
    label: '렌즈 세척액',
    url: '',
    keywords: ['렌즈 세척액', '리뉴', '렌즈보존액'],
  },
  car_wiper: {
    label: '자동차 와이퍼',
    url: '',
    keywords: ['자동차 와이퍼', '와이퍼'],
  },
  car_aircon_filter: {
    label: '자동차 에어컨 필터',
    url: '',
    keywords: ['자동차 에어컨 필터', '차량용 에어컨 필터', '캐빈필터'],
    categoryKeywords: { categories: ['자동차'], keywords: ['에어컨 필터'] },
  },
  car_engine_oil: {
    label: '자동차 엔진오일',
    url: '',
    keywords: ['자동차 엔진오일', '엔진오일'],
    excludeKeywords: BIKE_KEYWORDS,
  },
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
