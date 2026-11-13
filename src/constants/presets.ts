import type { ConsumablePreset } from '@/types/consumable';

/** 원터치 추천 프리셋 8종 (name은 한국어 원본 — 화면·생성 품목명은 localizePreset으로 현재 언어) */
export const CONSUMABLE_PRESETS: readonly ConsumablePreset[] = [
  { id: 'toothbrush', name: '칫솔', category: '욕실', iconName: 'brush', cycleDays: 30 },
  { id: 'showerFilter', name: '샤워기 필터', category: '욕실', iconName: 'shower', cycleDays: 60 },
  { id: 'kitchenSponge', name: '주방 수세미', category: '주방', iconName: 'sparkles', cycleDays: 14 },
  { id: 'waterFilter', name: '정수기 필터', category: '주방', iconName: 'water', cycleDays: 90 },
  { id: 'acFilter', name: '에어컨 필터', category: '생활/가전', iconName: 'airvent', cycleDays: 180 },
  { id: 'lensCare', name: '렌즈 세척액/통', category: '욕실', iconName: 'eye', cycleDays: 30 },
  { id: 'carWiper', name: '자동차 와이퍼', category: '자동차', iconName: 'car', cycleDays: 180 },
  { id: 'engineOil', name: '자동차 엔진오일', category: '자동차', iconName: 'fuel', cycleDays: 365 },
];

/** 폼에서 빠르게 선택할 수 있는 주기 */
export const QUICK_CYCLE_DAYS = [7, 14, 30, 60, 90, 180, 365] as const;
