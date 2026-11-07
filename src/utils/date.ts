import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isAfter,
  isValid,
  parseISO,
  setHours,
  setMinutes,
  setSeconds,
  startOfMonth,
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

/** base('YYYY-MM-DD')로부터 days일 전 */
export function daysBeforeString(base: string, days: number): string {
  return toDateString(subDays(parseISO(base), days));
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

/**
 * 날짜 입력 자동 하이픈: 숫자만 추출해 최대 8자리를 'YYYY-MM-DD' 형태로 이어 붙인다.
 * 예) '2026' → '2026', '202611' → '2026-11', '20261107' → '2026-11-07'
 * 끝에 하이픈을 남기지 않으므로 지우기(backspace)가 자연스럽게 동작한다.
 */
export function formatDateInput(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

// ── 미니 달력 ──────────────────────────────────────────────
// 달(month)은 해당 월 1일의 'YYYY-MM-DD' 문자열로 다룬다.

/** 'YYYY-MM-DD'가 속한 달의 1일 */
export function monthOf(value: string): string {
  return toDateString(startOfMonth(parseISO(value)));
}

/** 달 이동 (delta: -1 이전 달, +1 다음 달) */
export function shiftMonth(month: string, delta: number): string {
  return toDateString(startOfMonth(addMonths(parseISO(month), delta)));
}

/** '2026-11-01' → '2026년 11월' */
export function formatMonthLabel(month: string): string {
  return format(parseISO(month), 'yyyy년 M월', { locale: ko });
}

/** 'YYYY-MM-DD' → 일(day) 숫자 문자열 */
export function formatDayNumber(value: string): string {
  return format(parseISO(value), 'd');
}

/** a가 b보다 미래인지 (둘 다 'YYYY-MM-DD') */
export function isAfterDateString(a: string, b: string): boolean {
  return isAfter(parseISO(a), parseISO(b));
}

/**
 * 달력 그리드: 일요일 시작 7열. 해당 월이 아닌 칸은 null.
 * 반환값은 주(week) 단위 배열.
 */
export function getCalendarWeeks(month: string): (string | null)[][] {
  const first = startOfMonth(parseISO(month));
  const days = eachDayOfInterval({ start: first, end: endOfMonth(first) }).map(toDateString);
  const cells: (string | null)[] = [...Array<null>(getDay(first)).fill(null), ...days];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7));
  return weeks;
}

export function nowIsoString(): string {
  return new Date().toISOString();
}
