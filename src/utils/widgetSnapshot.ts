import type { AppLanguage } from '@/i18n/types';
import type { ConsumableItem } from '@/types/consumable';
import {
  WIDGET_SNAPSHOT_VERSION,
  type WidgetItem,
  type WidgetPendingAction,
  type WidgetSnapshot,
} from '@/types/widget';

import { isSubscription } from './consumable';
import { daysBeforeString, isBeforeDateString, isValidDateString, nowIsoString, todayString } from './date';

/**
 * 위젯 스냅샷 생성·스트릭 계산 (순수 함수). 날짜 계산은 date.ts(date-fns)만 쓴다.
 *
 * '지연 0(clean)'인 날: 그날 끝까지 교체일이 지난 품목이 하나도 없었던 날.
 *  - 앱이 관찰한 날은 dailyLog 값을 쓴다 (늦게 교체한 날도 정확히 남는다).
 *  - 관찰하지 못한 날은 현재 데이터로 추정한다: lastReplacedDate ≤ 날짜인데 nextReplaceDate < 날짜인 품목이 있으면 지연.
 *  - 기록을 시작한 날(dailyLog의 가장 이른 날) 이전은 세지 않는다 → 설치 첫날 스트릭은 1일부터.
 * 같은 추정 규칙을 iOS(Models.swift)·Android(WidgetModels.kt)도 구현한다.
 */

export const WIDGET_MAX_ITEMS = 100;
/** 스냅샷에 싣는 과거 기록 일수 (위젯의 최근 7일 표시 + 여유) */
const HISTORY_DAYS = 14;
/** 스트릭을 거슬러 세는 최대 일수 */
const MAX_STREAK_DAYS = 366;
/** dailyLog 보존 일수 — 가장 이른 기록이 '기록 시작일'이므로 스트릭 상한(366일)보다 길게 둔다 */
export const DAILY_LOG_RETENTION_DAYS = 400;

type DatedItem = Pick<ConsumableItem, 'lastReplacedDate' | 'nextReplaceDate'>;

/** 현재 데이터로 본 day의 지연 여부 추정 */
export function isCleanOn(items: DatedItem[], day: string): boolean {
  return !items.some(
    (item) =>
      !isBeforeDateString(day, item.lastReplacedDate) && isBeforeDateString(item.nextReplaceDate, day),
  );
}

/** 기록 시작일 (dailyLog의 가장 이른 날). 기록이 없으면 null */
function trackingSince(dailyLog: Record<string, boolean>): string | null {
  const days = Object.keys(dailyLog).sort();
  return days[0] ?? null;
}

/** 기록 시작 전 날은 '지연 0'으로 치지 않는다 */
function cleanOn(items: DatedItem[], dailyLog: Record<string, boolean>, day: string): boolean {
  const since = trackingSince(dailyLog);
  if (!since || isBeforeDateString(day, since)) return false;
  return dailyLog[day] ?? isCleanOn(items, day);
}

/** before 전날부터 거슬러 올라가며 연속 '지연 0' 일수 */
export function streakEndingBefore(
  items: DatedItem[],
  dailyLog: Record<string, boolean>,
  before: string,
): number {
  let streak = 0;
  for (let offset = 1; offset <= MAX_STREAK_DAYS; offset++) {
    if (!cleanOn(items, dailyLog, daysBeforeString(before, offset))) break;
    streak++;
  }
  return streak;
}

/** 오늘의 관찰값을 기록하고 보존 기간이 지난 기록을 지운다 */
export function updateDailyLog(
  dailyLog: Record<string, boolean>,
  allItems: ConsumableItem[],
  today = todayString(),
): Record<string, boolean> {
  const items = allItems.filter((item) => !isSubscription(item));
  const oldest = daysBeforeString(today, DAILY_LOG_RETENTION_DAYS);
  const next: Record<string, boolean> = {};
  for (const [day, clean] of Object.entries(dailyLog)) {
    if (isValidDateString(day) && !isBeforeDateString(day, oldest) && isBeforeDateString(day, today)) {
      next[day] = clean;
    }
  }
  next[today] = isCleanOn(items, today);
  return next;
}

export function buildWidgetSnapshot(
  allItems: ConsumableItem[],
  dailyLog: Record<string, boolean>,
  language: AppLanguage,
  baseDate = todayString(),
): WidgetSnapshot {
  // 구독은 위젯에서 제외 (네이티브 위젯이 cycleDays 일 단위로 가산해 결제일이 어긋난다)
  const items = allItems.filter((item) => !isSubscription(item));
  const sorted = [...items].sort((a, b) => a.nextReplaceDate.localeCompare(b.nextReplaceDate));
  const history: Record<string, boolean> = {};
  for (let offset = HISTORY_DAYS; offset >= 1; offset--) {
    const day = daysBeforeString(baseDate, offset);
    history[day] = cleanOn(items, dailyLog, day);
  }
  return {
    version: WIDGET_SNAPSHOT_VERSION,
    baseDate,
    generatedAt: nowIsoString(),
    items: sorted.slice(0, WIDGET_MAX_ITEMS).map(
      ({ id, name, iconName, category, cycleDays, lastReplacedDate, nextReplaceDate }): WidgetItem => ({
        id,
        name,
        iconName,
        category,
        cycleDays,
        lastReplacedDate,
        nextReplaceDate,
      }),
    ),
    history,
    streakBefore: streakEndingBefore(items, dailyLog, baseDate),
    language,
  };
}

/** 위젯 큐 JSON 파싱 — 형식이 틀린 항목은 버린다 (위젯 버전 차이·손상 대비) */
export function parsePendingActions(raw: string | null | undefined): WidgetPendingAction[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (value): value is WidgetPendingAction =>
      typeof value === 'object' &&
      value !== null &&
      (value as WidgetPendingAction).type === 'markReplaced' &&
      typeof (value as WidgetPendingAction).itemId === 'string' &&
      typeof (value as WidgetPendingAction).date === 'string' &&
      isValidDateString((value as WidgetPendingAction).date),
  );
}
