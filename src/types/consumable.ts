export const CONSUMABLE_CATEGORIES = ['욕실', '주방', '생활/가전', '자동차', '기타', '구독'] as const;

export type ConsumableCategory = (typeof CONSUMABLE_CATEGORIES)[number];

/** 구독 결제 주기 단위 */
export type SubscriptionUnit = 'month' | 'year';

/** 구독 항목 전용 정보 (카테고리 '구독'이면 필수). 모두 기기 로컬에만 저장된다 */
export interface SubscriptionInfo {
  unit: SubscriptionUnit;
  /** 주기 수 (1~12) — 예: unit 'month' + count 3 = 3개월마다 */
  count: number;
  /** 결제일 기준점 'YYYY-MM-DD' (폼의 '다음 결제일'). 다음 결제일은 항상 이 값에서 곱셈으로 계산한다 */
  anchorDate: string;
  /** 1회 결제 금액 (선택) */
  amount?: number;
  /** ISO 4217 통화 코드 — 생성 시 기기 통화로 고정 */
  currency: string;
  /** 무료 체험 종료일 'YYYY-MM-DD' (선택) */
  trialEndDate?: string;
  /** 관리·해지 페이지 (https만, 선택) */
  manageUrl?: string;
}

export interface ConsumableItem {
  /** 고유 ID */
  id: string;
  /** 품목명 (예: '칫솔') */
  name: string;
  category: ConsumableCategory;
  /** `src/constants/icons.ts`의 ICON_MAP 키 */
  iconName: string;
  /** 교체 주기 (일) */
  cycleDays: number;
  /** 마지막 교체일 'YYYY-MM-DD' */
  lastReplacedDate: string;
  /** 다음 교체일 'YYYY-MM-DD' (= lastReplacedDate + cycleDays, 항상 파생 계산) */
  nextReplaceDate: string;
  /**
   * expo-notifications 스케줄 ID 목록 (시점별 최대 4개, 기기 종속 값).
   * 백업 복원·기기 변경 후에는 신뢰하지 않고 전체 재예약 결과로 덮어쓴다.
   */
  notificationIds?: string[];
  /**
   * @deprecated v1 스키마의 단일 알림 ID. 하이드레이션 시 `notificationIds`로 옮겨지고,
   * 실제 예약은 전체 재예약(cancelAll)에서 함께 정리된다. 새 코드에서 쓰지 않는다.
   */
  notificationId?: string | null;
  /** 사용자 지정 구매 링크 (선택) */
  purchaseUrl?: string;
  /**
   * 구독 정보. 구독 항목은 `nextReplaceDate`=다음 결제일, `lastReplacedDate`=직전 결제일,
   * `cycleDays`=둘 사이 일수로 파생 저장해 정렬·D-Day·알림 경로를 그대로 쓴다.
   */
  subscription?: SubscriptionInfo;
}

/** 품목 추가/수정 시 사용자가 입력하는 값. 파생 필드(id, nextReplaceDate, notificationIds)는 제외 */
export interface ConsumableDraft {
  name: string;
  category: ConsumableCategory;
  iconName: string;
  cycleDays: number;
  lastReplacedDate: string;
  purchaseUrl?: string;
  /**
   * 구독 입력 (category '구독'이면 필수). 이때 cycleDays·lastReplacedDate는 무시되고
   * `buildItem`이 결제 주기에서 파생한다. currency를 비우면 기기 통화로 채운다.
   */
  subscription?: Omit<SubscriptionInfo, 'currency'> & { currency?: string };
}

/** 프리셋 식별자 — 표시 이름은 언어별 사전(`i18n/messages/*.presets`)에 있다 */
export const PRESET_IDS = [
  'toothbrush',
  'showerFilter',
  'kitchenSponge',
  'waterFilter',
  'acFilter',
  'lensCare',
  'carWiper',
  'engineOil',
] as const;
export type PresetId = (typeof PRESET_IDS)[number];

export interface ConsumablePreset {
  id: PresetId;
  /** 품목명. 원본 데이터는 한국어이고, 화면에서는 `localizePreset()`으로 현재 언어 이름을 쓴다 */
  name: string;
  category: ConsumableCategory;
  iconName: string;
  cycleDays: number;
}
