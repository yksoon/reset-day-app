import { DEFAULT_ICON_NAME, ICON_MAP } from '@/constants/icons';
import {
  CONSUMABLE_CATEGORIES,
  type ConsumableCategory,
  type ConsumableDraft,
  type ConsumableItem,
  type SubscriptionInfo,
} from '@/types/consumable';

import { getDeviceCurrency, isCurrencyCode } from './currency';
import {
  calcNextReplaceDate,
  daysBetween,
  daysUntilMonthEnd,
  getBillingWindow,
  getDDay,
  isAnchorTooFar,
  isFutureDateString,
  isValidDateString,
  todayString,
} from './date';

export const MAX_CYCLE_DAYS = 3650;
export const MAX_NAME_LENGTH = 30;
export const MAX_SUBSCRIPTION_COUNT = 12;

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
  | 'dateFuture'
  | 'invalidAmount'
  | 'anchorTooFar'
  | 'trialInvalid';

/** 구독 입력 검증 (cycleInvalid = 단위·주기 수 오류, dateFormat = 다음 결제일 형식) */
function validateSubscriptionDraft(sub: ConsumableDraft['subscription']): DraftErrorCode | null {
  if (!sub) return 'categoryRequired';
  if (sub.unit !== 'month' && sub.unit !== 'year') return 'cycleInvalid';
  if (!Number.isInteger(sub.count) || sub.count < 1 || sub.count > MAX_SUBSCRIPTION_COUNT) {
    return 'cycleInvalid';
  }
  if (typeof sub.anchorDate !== 'string' || !isValidDateString(sub.anchorDate)) return 'dateFormat';
  if (isAnchorTooFar(sub, todayString())) return 'anchorTooFar';
  if (sub.amount !== undefined && (typeof sub.amount !== 'number' || !Number.isFinite(sub.amount) || sub.amount < 0)) {
    return 'invalidAmount';
  }
  if (sub.trialEndDate !== undefined && !isValidDateString(sub.trialEndDate)) return 'trialInvalid';
  return null;
}

/** 입력값 검증. 문제가 없으면 null, 있으면 오류 코드 */
export function validateDraft(draft: ConsumableDraft): DraftErrorCode | null {
  const name = draft.name.trim();
  if (!name) return 'nameRequired';
  if (name.length > MAX_NAME_LENGTH) return 'nameTooLong';
  if (!isConsumableCategory(draft.category)) return 'categoryRequired';
  if (draft.category === '구독') return validateSubscriptionDraft(draft.subscription);
  if (!Number.isInteger(draft.cycleDays) || draft.cycleDays <= 0) return 'cycleInvalid';
  if (draft.cycleDays > MAX_CYCLE_DAYS) return 'cycleTooLong';
  if (!isValidDateString(draft.lastReplacedDate)) return 'dateFormat';
  if (isFutureDateString(draft.lastReplacedDate)) return 'dateFuture';
  return null;
}

/** https 주소만 허용 (아니면 버린다) */
export function normalizeManageUrl(url: string | undefined): string | undefined {
  const trimmed = url?.trim();
  return trimmed && /^https:\/\/\S+$/i.test(trimmed) ? trimmed : undefined;
}

function buildSubscription(sub: NonNullable<ConsumableDraft['subscription']>): SubscriptionInfo {
  return {
    unit: sub.unit,
    count: sub.count,
    anchorDate: sub.anchorDate,
    amount: sub.amount,
    currency: isCurrencyCode(sub.currency) ? sub.currency : getDeviceCurrency(),
    trialEndDate: sub.trialEndDate || undefined,
    manageUrl: normalizeManageUrl(sub.manageUrl),
  };
}

/** draft → 저장용 품목. nextReplaceDate는 항상 파생 계산한다. */
export function buildItem(
  draft: ConsumableDraft,
  id: string = generateId(),
  notificationIds: string[] = [],
  baseDate: string = todayString(),
): ConsumableItem {
  if (draft.category === '구독' && draft.subscription) {
    const subscription = buildSubscription(draft.subscription);
    const { prev, next } = getBillingWindow(subscription, baseDate);
    return {
      id,
      name: draft.name.trim(),
      category: draft.category,
      iconName: ICON_MAP[draft.iconName] ? draft.iconName : DEFAULT_ICON_NAME,
      cycleDays: Math.max(1, daysBetween(prev, next)),
      lastReplacedDate: prev,
      nextReplaceDate: next,
      notificationIds,
      subscription,
    };
  }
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
    subscription: item.subscription,
  };
}

export function isSubscription(item: Pick<ConsumableItem, 'category' | 'subscription'>): boolean {
  return item.category === '구독' && !!item.subscription;
}

/** 구독 갱신: next가 baseDate보다 지난 구독만 다시 계산한 새 목록. 바뀐 게 없으면 같은 배열을 돌려준다 */
export function rollSubscriptionItems(
  items: readonly ConsumableItem[],
  baseDate: string = todayString(),
): ConsumableItem[] {
  let changed = false;
  const next = items.map((item) => {
    if (!isSubscription(item) || getDDay(item.nextReplaceDate, baseDate) >= 0) return item;
    changed = true;
    return buildItem(itemToDraft(item), item.id, item.notificationIds, baseDate);
  });
  return changed ? next : (items as ConsumableItem[]);
}

export interface MonthlySubscriptionTotal {
  /** 기기 통화(`deviceCurrency`) 월 환산 합계 */
  total: number;
  currency: string;
  /** 기기 통화가 아니라 합계에서 빠진 항목 수 */
  otherCurrencyCount: number;
}

/**
 * 월 구독료 합계. 연 결제는 /12 월 환산(count 반영), 무료 체험 중(trialEndDate ≥ today)·금액 없는 항목은 제외.
 * 기기 통화가 아닌 항목은 합산하지 않고 건수만 센다.
 */
export function getMonthlySubscriptionTotal(
  items: readonly ConsumableItem[],
  today: string = todayString(),
  deviceCurrency: string = getDeviceCurrency(),
): MonthlySubscriptionTotal {
  let total = 0;
  let otherCurrencyCount = 0;
  for (const item of items) {
    const sub = item.subscription;
    if (!sub || item.category !== '구독' || sub.amount === undefined) continue;
    if (sub.trialEndDate && daysBetween(today, sub.trialEndDate) >= 0) continue;
    if (sub.currency !== deviceCurrency) {
      otherCurrencyCount += 1;
      continue;
    }
    total += sub.amount / (sub.unit === 'year' ? 12 * sub.count : sub.count);
  }
  return { total, currency: deviceCurrency, otherCurrencyCount };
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

/** 소모품 탭 요약: 구독은 제외하고 지남·임박(D-3 이하)·전체 개수 */
export interface ConsumableSummary {
  overdue: number;
  urgent: number;
  total: number;
}

export function getConsumableSummary(
  items: readonly ConsumableItem[],
  today: string = todayString(),
): ConsumableSummary {
  const consumables = items.filter((item) => !isSubscription(item));
  return { ...countByUrgency(consumables, today), total: consumables.length };
}

export const TRIAL_ENDING_DAYS = 7;

export interface SubscriptionSummary {
  /** 월 환산 합계(기존 규칙) */
  monthly: MonthlySubscriptionTotal;
  /** 이번 달(오늘~말일) 결제 예정 건수 */
  dueCount: number;
  /** 이번 달 결제 예정 중 기기 통화 금액 합계 (금액 없는 항목은 합계에서만 제외) */
  dueTotal: number;
  /** 이번 달 결제 예정 중 기기 통화가 아닌 금액 항목 수 */
  dueOtherCurrencyCount: number;
  /** 오늘~7일 안에 끝나는 무료 체험 건수와 가장 빠른 항목명 */
  trialEndingCount: number;
  trialEndingName?: string;
  total: number;
}

export function getSubscriptionSummary(
  items: readonly ConsumableItem[],
  today: string = todayString(),
  deviceCurrency: string = getDeviceCurrency(),
): SubscriptionSummary {
  const subs = items.filter(isSubscription);
  const monthEnd = daysUntilMonthEnd(today);
  let dueCount = 0;
  let dueTotal = 0;
  let dueOtherCurrencyCount = 0;
  let trialEndingCount = 0;
  let trialEndingName: string | undefined;
  let trialEndingIn = Number.POSITIVE_INFINITY;
  for (const item of subs) {
    const sub = item.subscription;
    if (!sub) continue;
    const dueIn = daysBetween(today, item.nextReplaceDate);
    if (dueIn >= 0 && dueIn <= monthEnd) {
      dueCount += 1;
      if (sub.amount !== undefined) {
        if (sub.currency === deviceCurrency) dueTotal += sub.amount;
        else dueOtherCurrencyCount += 1;
      }
    }
    if (sub.trialEndDate) {
      const trialIn = daysBetween(today, sub.trialEndDate);
      if (trialIn >= 0 && trialIn <= TRIAL_ENDING_DAYS) {
        trialEndingCount += 1;
        if (trialIn < trialEndingIn) {
          trialEndingIn = trialIn;
          trialEndingName = item.name;
        }
      }
    }
  }
  return {
    monthly: getMonthlySubscriptionTotal(items, today, deviceCurrency),
    dueCount,
    dueTotal,
    dueOtherCurrencyCount,
    trialEndingCount,
    trialEndingName,
    total: subs.length,
  };
}
