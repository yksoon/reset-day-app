export const CONSUMABLE_CATEGORIES = ['욕실', '주방', '생활/가전', '자동차', '기타'] as const;

export type ConsumableCategory = (typeof CONSUMABLE_CATEGORIES)[number];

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
  /** expo-notifications 스케줄 ID (기기 종속 값) */
  notificationId: string | null;
  /** 사용자 지정 구매 링크 (선택) */
  purchaseUrl?: string;
}

/** 품목 추가/수정 시 사용자가 입력하는 값. 파생 필드(id, nextReplaceDate, notificationId)는 제외 */
export interface ConsumableDraft {
  name: string;
  category: ConsumableCategory;
  iconName: string;
  cycleDays: number;
  lastReplacedDate: string;
  purchaseUrl?: string;
}

export interface ConsumablePreset {
  name: string;
  category: ConsumableCategory;
  iconName: string;
  cycleDays: number;
}
