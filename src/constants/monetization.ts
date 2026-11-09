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

// ── 공식 단축 링크 슬롯 111종 (핵심 15 + 생활 48 + 세부 47 + 추가 1)──────────────────────

/** 이륜차·특정 기기 키워드 — 자동차 엔진오일 슬롯에서 제외 */
const BIKE_KEYWORDS = ['슈퍼커브', '오토바이', '바이크', '스쿠터', '이륜차', '모터사이클', 'pcx'] as const;

/** 반려동물용 키워드 — 사람용 샴푸 슬롯에서 제외 */
const PET_KEYWORDS = ['강아지', '고양이', '애견', '반려견', '반려묘'] as const;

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
  /**
   * 이 슬롯에 매칭된 품목을 `coupang://search`로 열 때 쓸 검색어 (기본 `label`).
   * 라벨에 `·`·괄호가 있어 검색어로 부적합할 때만 지정한다.
   */
  searchQuery?: string;
}

/**
 * 핵심 소모품 15종 + 생활 소모품 48종 (모두 AF6940907 발급). 매칭 규칙은 `src/utils/affiliate.ts`의 `matchKeywordLink`:
 *  품목명 공백 제거·소문자 → 품목명에 키워드가 '포함'된 후보 중 제외 키워드에 걸린 것을 빼고
 *  → priority 높은 순 → 더 긴 키워드 순으로 하나를 고른다.
 *  예) '브리타 정수기 필터' → 브리타(priority) / '자동차 에어컨 필터' → 에어컨 필터
 *      '슈퍼커브 엔진오일' → 제외 → 앱 검색 / '슈퍼커브 필터'·'강아지 샴푸'·'휴지통'·'마스크팩' → 앱 검색
 */
export const PRODUCT_LINK_SLOTS: readonly ProductLinkSlot[] = [
  {
    id: 'toothbrush',
    label: '칫솔',
    url: 'https://link.coupang.com/a/iuhzp5dTCS',
    keywords: ['칫솔'],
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
    keywords: ['주방수세미', '수세미', '설거지수세미'],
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
    keywords: ['에어컨필터'],
  },
  {
    id: 'lens_solution',
    label: '렌즈 세척액',
    url: 'https://link.coupang.com/a/iuhFQqmPKe',
    keywords: ['렌즈세척액', '렌즈보존액'],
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
    keywords: ['세면대필터', '수전필터'],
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
    keywords: ['면도날', '면도기날'],
  },
  {
    id: 'cleaning_sheet',
    label: '물걸레 청소포',
    url: 'https://link.coupang.com/a/iuk41PWyrs',
    keywords: ['물걸레청소포', '청소포'],
  },
  {
    id: 'tape_cleaner',
    label: '돌돌이 리필 (테이프크리너)',
    searchQuery: '돌돌이 리필',
    url: 'https://link.coupang.com/a/iuk5ANqGoS',
    keywords: ['테이프크리너', '테이프크리너리필', '돌돌이', '돌돌이리필', '찍찍이리필'],
  },
  {
    id: 'dehumidifier',
    label: '제습제',
    url: 'https://link.coupang.com/a/iuk56i15YO',
    keywords: ['제습제', '옷장제습제'],
  },

  // ── 생활 소모품 48종 (쿠팡 검색 결과 기반 간편 링크, AF6940907 발급) ──
  // 앱은 단축 링크를 fetch해 coupang:// 딥링크로 열므로 Safari 리다이렉트 차단을 거치지 않는다.

  // 가전 필터·소모품
  { id: 'vacuum_filter', label: '청소기 필터', url: 'https://link.coupang.com/a/iw80aSgaAK', keywords: ['청소기필터', '무선청소기필터'] },
  {
    id: 'robot_vacuum',
    label: '로봇청소기 소모품',
    url: 'https://link.coupang.com/a/iw80c8N8Ca',
    keywords: ['로봇청소기소모품', '로봇청소기필터', '로봇청소기브러시', '사이드브러시'],
  },
  { id: 'humidifier_filter', label: '가습기 필터', url: 'https://link.coupang.com/a/iw80fFzQ04', keywords: ['가습기필터'] },
  { id: 'dryer_filter', label: '건조기 필터', url: 'https://link.coupang.com/a/iw80h0CSt2', keywords: ['건조기필터', '건조기먼지필터'] },
  { id: 'washer_cleaner', label: '세탁조 클리너', url: 'https://link.coupang.com/a/iw80knaRxY', keywords: ['세탁조클리너', '세탁조세정제', '세탁조청소', '통세척'] },
  { id: 'bidet_filter', label: '비데 필터', url: 'https://link.coupang.com/a/iw80m9AR5g', keywords: ['비데필터'] },
  { id: 'coffee_filter', label: '커피 필터', url: 'https://link.coupang.com/a/iw80pF4Zl6', keywords: ['커피필터', '드립필터', '커피여과지'] },
  {
    id: 'coffee_capsule',
    label: '커피 캡슐',
    url: 'https://link.coupang.com/a/iw80t60C9Q',
    keywords: ['커피캡슐', '캡슐커피'],
  },
  { id: 'soda_cylinder', label: '탄산 실린더', url: 'https://link.coupang.com/a/iw813Yhywe', keywords: ['탄산실린더', '소다스트림'] },

  // 구강·욕실·위생
  { id: 'dental_floss', label: '치실', url: 'https://link.coupang.com/a/iw80wIrqdU', keywords: ['치실', '치실픽'] },
  { id: 'toothpaste', label: '치약', url: 'https://link.coupang.com/a/iw80zdMYjQ', keywords: ['치약'] },
  { id: 'mouthwash', label: '가글', url: 'https://link.coupang.com/a/iw80BQ7ZlI', keywords: ['가글', '구강청결제', '리스테린'] },
  {
    id: 'shampoo',
    label: '샴푸',
    url: 'https://link.coupang.com/a/iw81b18hbw',
    keywords: ['샴푸'],
    excludeKeywords: PET_KEYWORDS,
  },
  { id: 'body_wash', label: '바디워시', url: 'https://link.coupang.com/a/iw81ev3PC8', keywords: ['바디워시', '바디샤워', '샤워젤'] },
  { id: 'hand_soap', label: '핸드워시', url: 'https://link.coupang.com/a/iw81g2iHKK', keywords: ['핸드워시', '핸드솝', '손세정제', '비누'] },
  { id: 'shower_puff', label: '샤워볼', url: 'https://link.coupang.com/a/iw81jxhGLY', keywords: ['샤워볼', '샤워타올', '샤워타월', '때수건'] },
  { id: 'towel', label: '수건', url: 'https://link.coupang.com/a/iw811MXRp6', keywords: ['수건', '호텔수건', '세면타월'] },
  { id: 'cotton_swab', label: '면봉', url: 'https://link.coupang.com/a/iw81l2lOou', keywords: ['면봉'] },
  { id: 'cotton_pad', label: '화장솜', url: 'https://link.coupang.com/a/iw81ojCUzk', keywords: ['화장솜', '순면화장솜'] },
  { id: 'shaving_foam', label: '쉐이빙폼', url: 'https://link.coupang.com/a/iw81qGnwOG', keywords: ['쉐이빙폼', '쉐이빙젤', '면도크림', '면도폼'] },
  {
    id: 'sanitary_pad',
    label: '생리대',
    url: 'https://link.coupang.com/a/iw81sQNTS8',
    keywords: ['생리대', '오버나이트'],
  },
  { id: 'diaper', label: '기저귀', url: 'https://link.coupang.com/a/iw81u3xADA', keywords: ['기저귀', '팬티기저귀', '밴드기저귀'] },
  {
    id: 'contact_lens',
    label: '콘택트렌즈',
    url: 'https://link.coupang.com/a/iw81xrR8qy',
    // '콘택트렌즈'는 '콘택트렌즈 세척액'에서 렌즈세척액(같은 5자)과 겹치므로 넣지 않는다
    keywords: ['원데이렌즈', '일회용렌즈', '데일리렌즈', '소프트렌즈'],
  },
  {
    id: 'mask',
    label: '마스크',
    url: 'https://link.coupang.com/a/iw81z2awYm',
    // '마스크' 단독은 '마스크팩'과 겹치므로 등급·용도 키워드만 쓴다
    keywords: ['kf94', 'kf80', 'kf-ad', '비말마스크', '비말차단마스크', '일회용마스크'],
  },
  {
    id: 'toilet_cleaner',
    label: '변기 세정제',
    url: 'https://link.coupang.com/a/iw809iXlE4',
    keywords: ['변기세정제', '변기클리너', '변기세척제'],
  },

  // 주방·세탁·생활
  {
    id: 'toilet_paper',
    label: '화장지',
    url: 'https://link.coupang.com/a/iw80D7DqJE',
    keywords: ['화장지', '두루마리휴지', '롤휴지', '휴지'],
    excludeKeywords: ['휴지통'],
  },
  { id: 'kitchen_towel', label: '키친타월', url: 'https://link.coupang.com/a/iw80GtYMCa', keywords: ['키친타월', '키친타올', '키친페이퍼'] },
  { id: 'wet_wipes', label: '물티슈', url: 'https://link.coupang.com/a/iw80JgoXN6', keywords: ['물티슈', '아기물티슈', '캡형물티슈'] },
  { id: 'dish_soap', label: '주방세제', url: 'https://link.coupang.com/a/iw80LuVdhA', keywords: ['주방세제', '설거지세제', '퐁퐁'] },
  {
    id: 'dishwasher_detergent',
    label: '식기세척기 세제',
    url: 'https://link.coupang.com/a/iw80NRKNtA',
    keywords: ['식기세척기세제', '식세기세제', '식세기', '식기세척기타블렛'],
  },
  {
    id: 'laundry_detergent',
    label: '세탁세제',
    url: 'https://link.coupang.com/a/iw80QceCGq',
    keywords: ['세탁세제', '액체세제', '가루세제'],
  },
  { id: 'fabric_softener', label: '섬유유연제', url: 'https://link.coupang.com/a/iw80SumGT6', keywords: ['섬유유연제', '유연제', '다우니'] },
  {
    id: 'trash_bag',
    label: '쓰레기봉투',
    url: 'https://link.coupang.com/a/iw80UFDGH6',
    keywords: ['쓰레기봉투', '비닐봉투'],
  },
  { id: 'zipper_bag', label: '지퍼백', url: 'https://link.coupang.com/a/iw80XdiI8G', keywords: ['지퍼백'] },
  {
    id: 'rubber_gloves',
    label: '고무장갑',
    url: 'https://link.coupang.com/a/iw80ZxzU96',
    keywords: ['고무장갑'],
  },
  { id: 'dish_cloth', label: '행주', url: 'https://link.coupang.com/a/iw802cieya', keywords: ['행주', '일회용행주', '빨아쓰는행주'] },
  {
    id: 'sink_strainer',
    label: '배수구 거름망',
    url: 'https://link.coupang.com/a/iw804l6X3l',
    keywords: ['배수구거름망', '싱크대거름망', '음식물거름망', '거름망', '배수구망'],
  },
  {
    id: 'drain_cleaner',
    label: '배수구 클리너',
    url: 'https://link.coupang.com/a/iw806xW97s',
    keywords: ['배수구클리너', '배수구세정제', '하수구클리너', '트래펑'],
  },
  {
    id: 'battery',
    label: '건전지',
    url: 'https://link.coupang.com/a/iw81Cnz7v3',
    keywords: ['건전지', '알카라인건전지', '듀라셀', '에너자이저'],
  },
  { id: 'light_bulb', label: 'LED 전구', url: 'https://link.coupang.com/a/iw81E4kj6G', keywords: ['전구', 'led전구', '삼파장전구'] },
  {
    id: 'air_freshener',
    label: '방향제·탈취제',
    searchQuery: '방향제',
    url: 'https://link.coupang.com/a/iw81HpzN6q',
    keywords: ['방향제', '탈취제'],
  },
  {
    id: 'mosquito',
    label: '모기향·모기약',
    searchQuery: '모기향',
    url: 'https://link.coupang.com/a/iw81KucKVE',
    keywords: ['모기향', '전자모기향', '홈매트', '모기약', '모기퇴치'],
  },
  {
    id: 'printer_ink',
    label: '프린터 잉크·토너',
    searchQuery: '프린터 잉크',
    url: 'https://link.coupang.com/a/iw81XciIAS',
    // '토너' 단독은 화장품 토너와 겹치므로 넣지 않는다
    keywords: ['프린터잉크', '잉크카트리지', '무한잉크'],
  },
  { id: 'bottled_water', label: '생수', url: 'https://link.coupang.com/a/iw81ZzCw6m', keywords: ['생수', '삼다수', '아이시스'] },

  // 자동차
  { id: 'washer_fluid', label: '워셔액', url: 'https://link.coupang.com/a/iw81MSzZ0K', keywords: ['워셔액', '자동차워셔액', '에탄올워셔액'] },
  { id: 'car_battery', label: '자동차 배터리', url: 'https://link.coupang.com/a/iw81Pbwaku', keywords: ['자동차배터리', '차량용배터리', '차배터리'] },

  // 반려동물
  {
    id: 'cat_litter',
    label: '고양이 모래',
    url: 'https://link.coupang.com/a/iw81RYnSxM',
    keywords: ['고양이모래', '캣모래', '고양이화장실모래'],
  },
  { id: 'pet_pad', label: '배변패드', url: 'https://link.coupang.com/a/iw81UxlfnU', keywords: ['배변패드', '강아지배변패드', '애견패드', '펫패드'] },

  // ── 세부 품목 47종 — 상위 슬롯과 검색 결과가 달라야 하는 하위 품목·브랜드 (쿠팡 검색 결과 기반, `iw9…`) ──
  // 상위 슬롯 키워드보다 길어서 '남편 전동칫솔모' → 칫솔이 아니라 전동칫솔모로 매칭된다.
  // 브랜드 슬롯은 '질레트 면도날'처럼 품목명과 함께 쓰면 길이가 같아지므로 '브랜드+품목' 결합 키워드를 함께 둔다.

  // 핵심 15종의 세부 품목
  {
    id: 'electric_toothbrush_head',
    label: '전동칫솔모',
    url: 'https://link.coupang.com/a/iw9w32G5o4',
    keywords: ['전동칫솔', '전동칫솔모', '전동칫솔헤드', '칫솔모', '칫솔헤드'],
  },
  { id: 'interdental_brush', label: '치간칫솔', url: 'https://link.coupang.com/a/iw9w7kpWb6', keywords: ['치간칫솔'] },
  { id: 'disposable_sponge', label: '일회용 수세미', url: 'https://link.coupang.com/a/iw9xaBaFFs', keywords: ['일회용수세미'] },
  {
    id: 'car_aircon_filter',
    label: '차량용 에어컨 필터',
    url: 'https://link.coupang.com/a/iw9xdEE3jM',
    keywords: ['차량용에어컨필터', '자동차에어컨필터', '차량에어컨필터', '캐빈필터'],
  },
  { id: 'lens_case', label: '렌즈 케이스', url: 'https://link.coupang.com/a/iw9xgx5392', keywords: ['렌즈통', '렌즈케이스'] },
  { id: 'renu', label: '리뉴 렌즈세척액', url: 'https://link.coupang.com/a/iw9xiKiZXw', keywords: ['리뉴', '리뉴렌즈세척액', '리뉴세척액', '리뉴보존액', '리뉴후레쉬'] },
  {
    id: 'kitchen_faucet_filter',
    label: '주방 수전 필터',
    url: 'https://link.coupang.com/a/iw9xlwrz1o',
    keywords: ['싱크대필터', '주방수전필터', '싱크대수전필터'],
  },
  { id: 'static_sheet', label: '정전기 청소포', url: 'https://link.coupang.com/a/iw9xnIhL5w', keywords: ['정전기청소포', '부직포청소포'] },
  { id: 'gillette', label: '질레트 면도날', url: 'https://link.coupang.com/a/iw9xpToP0e', keywords: ['질레트', '질레트면도날', '질레트면도기', '질레트날'] },
  { id: 'dorco', label: '도루코 면도날', url: 'https://link.coupang.com/a/iw9xskB4nY', keywords: ['도루코', '도루코면도날', '도루코면도기', '도루코날'] },
  { id: 'mul_hama', label: '물먹는하마', url: 'https://link.coupang.com/a/iw9xuEJkv6', keywords: ['물먹는하마'] },

  // 생활 48종의 세부 품목
  {
    id: 'robot_mop',
    label: '로봇청소기 물걸레',
    url: 'https://link.coupang.com/a/iw9xwUXaLY',
    keywords: ['로봇청소기걸레', '로봇청소기물걸레', '로봇청소기물걸레패드'],
  },
  { id: 'robot_dust_bag', label: '로봇청소기 먼지봉투', url: 'https://link.coupang.com/a/iw9xy5u2qy', keywords: ['로봇청소기먼지봉투'] },
  { id: 'dyson_filter', label: '다이슨 필터', url: 'https://link.coupang.com/a/iw9xBuIUfc', keywords: ['다이슨필터'] },
  { id: 'humidifier_wick', label: '가습기 심지', url: 'https://link.coupang.com/a/iw9xDGEeUC', keywords: ['가습기심지'] },
  { id: 'bidet_nozzle', label: '비데 노즐', url: 'https://link.coupang.com/a/iw9xFTKuJM', keywords: ['비데노즐'] },
  { id: 'nespresso', label: '네스프레소 캡슐', url: 'https://link.coupang.com/a/iw9xH5Dn52', keywords: ['네스프레소', '네스프레소캡슐'] },
  { id: 'dolce_gusto', label: '돌체구스토 캡슐', url: 'https://link.coupang.com/a/iw9xKiJDVc', keywords: ['돌체구스토'] },
  {
    id: 'oral_irrigator_tip',
    label: '구강세정기 팁',
    url: 'https://link.coupang.com/a/iw9xMvXoku',
    keywords: ['워터픽팁', '구강세정기팁', '구강세정기노즐'],
  },
  {
    id: 'conditioner',
    label: '린스',
    url: 'https://link.coupang.com/a/iw9xOI3D9E',
    keywords: ['린스', '컨디셔너'],
    excludeKeywords: PET_KEYWORDS,
  },
  { id: 'panty_liner', label: '팬티라이너', url: 'https://link.coupang.com/a/iw9xQ0RABM', keywords: ['팬티라이너'] },
  { id: 'tampon', label: '탐폰', url: 'https://link.coupang.com/a/iw9xTjIMYS', keywords: ['탐폰'] },
  { id: 'period_panty', label: '입는 생리대', url: 'https://link.coupang.com/a/iw9xVAvPuS', keywords: ['입는생리대'] },
  { id: 'color_lens', label: '컬러렌즈', url: 'https://link.coupang.com/a/iw9xX7j4xg', keywords: ['컬러렌즈'] },
  { id: 'monthly_lens', label: '한달 렌즈', url: 'https://link.coupang.com/a/iw9x0MwCeO', keywords: ['한달렌즈'] },
  { id: 'dental_mask', label: '덴탈 마스크', url: 'https://link.coupang.com/a/iw9x2YYxcy', keywords: ['덴탈마스크'] },
  { id: 'bleach', label: '락스', url: 'https://link.coupang.com/a/iw9x5BqecK', keywords: ['락스'] },
  { id: 'bathroom_cleaner', label: '욕실 세정제', url: 'https://link.coupang.com/a/iw9x7ZNiDc', keywords: ['욕실세정제'] },
  { id: 'facial_tissue', label: '각티슈', url: 'https://link.coupang.com/a/iw9x993y9I', keywords: ['각티슈', '미용티슈'] },
  {
    id: 'dishwasher_rinse',
    label: '식기세척기 린스',
    url: 'https://link.coupang.com/a/iw9ycvDgfl',
    keywords: ['식기세척기린스', '식세기린스'],
  },
  { id: 'laundry_capsule', label: '캡슐 세제', url: 'https://link.coupang.com/a/iw9ye6HueG', keywords: ['캡슐세제', '세탁캡슐'] },
  { id: 'volume_bag', label: '종량제 봉투', url: 'https://link.coupang.com/a/iw9yhH0B3Y', keywords: ['종량제봉투'] },
  { id: 'food_waste_bag', label: '음식물 쓰레기봉투', url: 'https://link.coupang.com/a/iw9yko7nJk', keywords: ['음식물쓰레기봉투'] },
  { id: 'sanitary_bag', label: '위생백', url: 'https://link.coupang.com/a/iw9ymBQTO8', keywords: ['위생백', '위생팩'] },
  { id: 'plastic_wrap', label: '주방 랩', url: 'https://link.coupang.com/a/iw9yoPNW2u', keywords: ['비닐랩', '주방랩'] },
  {
    id: 'disposable_gloves',
    label: '일회용 위생장갑',
    url: 'https://link.coupang.com/a/iw9yrs1iPA',
    keywords: ['위생장갑', '일회용장갑'],
  },
  { id: 'nitrile_gloves', label: '니트릴 장갑', url: 'https://link.coupang.com/a/iw9yt5Fsmy', keywords: ['니트릴장갑'] },
  // 'aaa건전지'가 'aa건전지'보다 길어서 AAA가 우선한다
  { id: 'aa_battery', label: 'AA 건전지', url: 'https://link.coupang.com/a/iw9ywntoOG', keywords: ['aa건전지'] },
  { id: 'aaa_battery', label: 'AAA 건전지', url: 'https://link.coupang.com/a/iw9yyBM06K', keywords: ['aaa건전지'] },
  { id: 'fluorescent', label: '형광등', url: 'https://link.coupang.com/a/iw9yAPnvfo', keywords: ['형광등'] },
  { id: 'car_air_freshener', label: '차량용 방향제', url: 'https://link.coupang.com/a/iw9yCZLgl2', keywords: ['차량용방향제'] },
  { id: 'fabric_deodorizer', label: '섬유 탈취제', url: 'https://link.coupang.com/a/iw9yFla1ym', keywords: ['섬유탈취제', '페브리즈'] },
  { id: 'diffuser_refill', label: '디퓨저 리필', url: 'https://link.coupang.com/a/iw9yHSIoKa', keywords: ['디퓨저', '디퓨저리필'] },
  { id: 'mosquito_repellent', label: '모기 기피제', url: 'https://link.coupang.com/a/iw9yJ6KpUa', keywords: ['모기기피제'] },
  { id: 'toner_cartridge', label: '프린터 토너', url: 'https://link.coupang.com/a/iw9yMKEsxw', keywords: ['프린터토너', '레이저토너'] },
  { id: 'tofu_litter', label: '두부 모래', url: 'https://link.coupang.com/a/iw9yOZT0O4', keywords: ['두부모래'] },
  { id: 'bentonite_litter', label: '벤토나이트 모래', url: 'https://link.coupang.com/a/iw9yRohfUa', keywords: ['벤토나이트모래'] },

  // ── 추가 품목 ──
  {
    id: 'minix_filter',
    label: '미닉스 필터',
    url: 'https://link.coupang.com/a/ixcJD4nCjQ',
    keywords: ['미닉스', '미닉스필터', '미닉스음식물처리기필터'],
  },
];

/**
 * 카테고리별 매칭 보정: 품목 카테고리가 키면, 품목명 앞에 값을 붙여 매칭한다.
 * 예) 카테고리 '자동차' + '에어컨 필터' → '차량용에어컨필터'로 보고 차량용 에어컨 필터 슬롯에 매칭.
 *     '방향제' → 차량용 방향제, '배터리' → 자동차 배터리. 기존 키워드는 그대로 포함되므로 다른 매칭은 바뀌지 않는다.
 */
export const CATEGORY_MATCH_PREFIX: Readonly<Partial<Record<ConsumableCategory, string>>> = {
  자동차: '차량용',
};

/**
 * 키워드 → 공식 단축 링크 (위 111개 슬롯에서 파생, 원격 Gist `keywordLinks`의 기본값).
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
