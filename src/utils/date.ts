import {
  addDays,
  differenceInCalendarDays,
  format,
  isAfter,
  isValid,
  parseISO,
  setHours,
  setMinutes,
  setSeconds,
  startOfToday,
  subDays,
} from 'date-fns';
import { ko } from 'date-fns/locale';

/** 모든 날짜 계산은 이 파일(date-fns)을 통해서만 수행한다. */

export const DATE_FORMAT = 'yyyy-MM-dd';
export const NOTIFICATION_HOUR = 9;

export function toDateString(date: Date): string {
  return format(date, DATE_FORMAT);
}

export function todayString(): string {
  return toDateString(startOfToday());
}

export function daysAgoString(days: number): string {
  return toDateString(subDays(startOfToday(), days));
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseISO(value);
  return isValid(parsed) && toDateString(parsed) === value;
}

/** 'YYYY-MM-DD'가 오늘보다 미래인지 */
export function isFutureDateString(value: string): boolean {
  return isAfter(parseISO(value), startOfToday());
}

/** 다음 교체일 = 마지막 교체일 + 주기 */
export function calcNextReplaceDate(lastReplacedDate: string, cycleDays: number): string {
  return toDateString(addDays(parseISO(lastReplacedDate), cycleDays));
}

function resolveBase(baseDate?: string): Date {
  return baseDate ? parseISO(baseDate) : startOfToday();
}

/**
 * 오늘(또는 baseDate) 기준 남은 일수 (0 = D-Day, 음수 = 교체일 지남).
 * 렌더링에서는 `useToday()` 값을 baseDate로 넘겨 자정이 지나면 다시 계산되게 한다.
 */
export function getDDay(nextReplaceDate: string, baseDate?: string): number {
  return differenceInCalendarDays(parseISO(nextReplaceDate), resolveBase(baseDate));
}

export function formatDDay(dday: number): string {
  if (dday === 0) return 'D-Day';
  return dday > 0 ? `D-${dday}` : `D+${Math.abs(dday)}`;
}

/** 'YYYY-MM-DD' → '12월 7일 (월)' */
export function formatDisplayDate(value: string): string {
  return format(parseISO(value), 'M월 d일 (EEE)', { locale: ko });
}

/** 'YYYY-MM-DD' → '2026년 12월 7일' */
export function formatFullDate(value: string): string {
  return format(parseISO(value), 'yyyy년 M월 d일', { locale: ko });
}

/** 주기 경과율 (0~1) */
export function getCycleProgress(
  lastReplacedDate: string,
  cycleDays: number,
  baseDate?: string,
): number {
  if (cycleDays <= 0) return 1;
  const elapsed = differenceInCalendarDays(resolveBase(baseDate), parseISO(lastReplacedDate));
  return Math.min(1, Math.max(0, elapsed / cycleDays));
}

/** 알림 발송 시각: 교체일 당일 오전 9시 (로컬) */
export function getNotificationDate(nextReplaceDate: string): Date {
  return setSeconds(setMinutes(setHours(parseISO(nextReplaceDate), NOTIFICATION_HOUR), 0), 0);
}

/** 알림 시각이 아직 오지 않았는지 */
export function isNotificationTimeInFuture(nextReplaceDate: string): boolean {
  return isAfter(getNotificationDate(nextReplaceDate), new Date());
}

export function nowIsoString(): string {
  return new Date().toISOString();
}
