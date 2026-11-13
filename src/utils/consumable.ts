import { DEFAULT_ICON_NAME, ICON_MAP } from '@/constants/icons';
import {
  CONSUMABLE_CATEGORIES,
  type ConsumableCategory,
  type ConsumableDraft,
  type ConsumableItem,
} from '@/types/consumable';

import { calcNextReplaceDate, getDDay, isFutureDateString, isValidDateString } from './date';

export const MAX_CYCLE_DAYS = 3650;
export const MAX_NAME_LENGTH = 30;

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isConsumableCategory(value: unknown): value is ConsumableCategory {
  return typeof value === 'string' && (CONSUMABLE_CATEGORIES as readonly string[]).includes(value);
}

function normalizePurchaseUrl(url: string | undefined): string | undefined {
  const trimmed = url?.trim();
  return trimmed ? trimmed : undefined;
}

/** 입력 검증 오류 코드 — 문구는 언어별 사전 `draftErrors`에 있다 */
export type DraftErrorCode =
  | 'nameRequired'
  | 'nameTooLong'
  | 'categoryRequired'
  | 'cycleInvalid'
  | 'cycleTooLong'
  | 'dateFormat'
  | 'dateFuture';

/** 입력값 검증. 문제가 없으면 null, 있으면 오류 코드 */
export function validateDraft(draft: ConsumableDraft): DraftErrorCode | null {
  const name = draft.name.trim();
  if (!name) return 'nameRequired';
  if (name.length > MAX_NAME_LENGTH) return 'nameTooLong';
  if (!isConsumableCategory(draft.category)) return 'categoryRequired';
  if (!Number.isInteger(draft.cycleDays) || draft.cycleDays <= 0) return 'cycleInvalid';
  if (draft.cycleDays > MAX_CYCLE_DAYS) return 'cycleTooLong';
  if (!isValidDateString(draft.lastReplacedDate)) return 'dateFormat';
  if (isFutureDateString(draft.lastReplacedDate)) return 'dateFuture';
  return null;
}

/** draft → 저장용 품목. nextReplaceDate는 항상 파생 계산한다. */
export function buildItem(
  draft: ConsumableDraft,
  id: string = generateId(),
  notificationIds: string[] = [],
): ConsumableItem {
  return {
    id,
    name: draft.name.trim(),
    category: draft.category,
    iconName: ICON_MAP[draft.iconName] ? draft.iconName : DEFAULT_ICON_NAME,
    cycleDays: draft.cycleDays,
    lastReplacedDate: draft.lastReplacedDate,
    nextReplaceDate: calcNextReplaceDate(draft.lastReplacedDate, draft.cycleDays),
    notificationIds,
    purchaseUrl: normalizePurchaseUrl(draft.purchaseUrl),
  };
}

export function itemToDraft(item: ConsumableItem): ConsumableDraft {
  return {
    name: item.name,
    category: item.category,
    iconName: item.iconName,
    cycleDays: item.cycleDays,
    lastReplacedDate: item.lastReplacedDate,
    purchaseUrl: item.purchaseUrl,
  };
}

/** D-Day 오름차순 (교체일 지난 품목이 가장 위) */
export function sortByUrgency(items: readonly ConsumableItem[], baseDate?: string): ConsumableItem[] {
  return [...items].sort(
    (a, b) => getDDay(a.nextReplaceDate, baseDate) - getDDay(b.nextReplaceDate, baseDate),
  );
}

export type UrgencyLevel = 'overdue' | 'urgent' | 'normal';

export const URGENT_DDAY_THRESHOLD = 3;

export function getUrgencyLevel(dday: number): UrgencyLevel {
  if (dday < 0) return 'overdue';
  if (dday <= URGENT_DDAY_THRESHOLD) return 'urgent';
  return 'normal';
}

export function countByUrgency(items: readonly ConsumableItem[], baseDate?: string) {
  let overdue = 0;
  let urgent = 0;
  for (const item of items) {
    const level = getUrgencyLevel(getDDay(item.nextReplaceDate, baseDate));
    if (level === 'overdue') overdue += 1;
    else if (level === 'urgent') urgent += 1;
  }
  return { overdue, urgent };
}

/** 카테고리별 품목 수 (등록되지 않은 카테고리는 0) */
export function countByCategory(
  items: readonly ConsumableItem[],
): Record<ConsumableCategory, number> {
  const counts = Object.fromEntries(CONSUMABLE_CATEGORIES.map((category) => [category, 0])) as Record<
    ConsumableCategory,
    number
  >;
  for (const item of items) {
    if (item.category in counts) counts[item.category] += 1;
  }
  return counts;
}

export interface CategoryGroup {
  category: ConsumableCategory;
  /** 섹션 내부는 D-Day 임박순 */
  items: ConsumableItem[];
  overdue: number;
  urgent: number;
}

/**
 * 카테고리별 묶어보기: 카테고리 고정 순서(CONSUMABLE_CATEGORIES)로,
 * 품목이 1개 이상 있는 카테고리만 반환한다.
 */
export function groupByCategory(
  items: readonly ConsumableItem[],
  baseDate?: string,
): CategoryGroup[] {
  const sorted = sortByUrgency(items, baseDate);
  return CONSUMABLE_CATEGORIES.map((category) => {
    const groupItems = sorted.filter((item) => item.category === category);
    return { category, items: groupItems, ...countByUrgency(groupItems, baseDate) };
  }).filter((group) => group.items.length > 0);
}

export function normalizeName(name: string): string {
  return name.replace(/\s+/g, '').toLowerCase();
}
