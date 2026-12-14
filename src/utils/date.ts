import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  differenceInMilliseconds,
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
import { enUS, ja, ko, zhCN, type Locale } from 'date-fns/locale';

import type { AppLanguage } from '@/i18n/types';

/** 모든 날짜 계산은 이 파일(date-fns)을 통해서만 수행한다. */

export const DATE_FORMAT = 'yyyy-MM-dd';

/** 화면 표시용 날짜 형식은 언어별로 다르다 (저장 형식은 항상 DATE_FORMAT) */
const DATE_LOCALES: Record<AppLanguage, Locale> = { ko, en: enUS, ja, zh: zhCN };

const DISPLAY_FORMATS: Record<
  AppLanguage,
  { display: string; full: string; month: string; time: string }
> = {
  // 11월 23일 (월) / 2026년 11월 23일 / 2026년 11월 / 오전 09:00
  ko: { display: 'M월 d일 (EEE)', full: 'yyyy년 M월 d일', month: 'yyyy년 M월', time: 'a hh:mm' },
  // Nov 23 (Mon) / Nov 23, 2026 / November 2026 / 9:00 AM
  en: { display: 'MMM d (EEE)', full: 'MMM d, yyyy', month: 'MMMM yyyy', time: 'h:mm a' },
  // 11月23日(月) / 2026年11月23日 / 2026年11月 / 午前9:00
  ja: { display: 'M月d日(EEE)', full: 'yyyy年M月d日', month: 'yyyy年M月', time: 'ah:mm' },
  // 11月23日 周一 / 2026年11月23日 / 2026年11月 / 上午9:00
  zh: { display: 'M月d日 EEE', full: 'yyyy年M月d日', month: 'yyyy年M月', time: 'ah:mm' },
};

function formatIn(date: Date, pattern: keyof (typeof DISPLAY_FORMATS)['ko'], language: AppLanguage) {
  return format(date, DISPLAY_FORMATS[language][pattern], { locale: DATE_LOCALES[language] });
}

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

/** a('YYYY-MM-DD')가 b보다 앞선 날짜인지 (같은 날은 false) */
export function isBeforeDateString(a: string, b: string): boolean {
  return differenceInCalendarDays(parseISO(a), parseISO(b)) < 0;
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

/** 'YYYY-MM-DD' → '12월 7일 (월)' · 'Dec 7 (Mon)' · '12月7日(月)' · '12月7日 周一' */
export function formatDisplayDate(value: string, language: AppLanguage): string {
  return formatIn(parseISO(value), 'display', language);
}

/** 'YYYY-MM-DD' → '2026년 12월 7일' · 'Dec 7, 2026' · '2026年12月7日' */
export function formatFullDate(value: string, language: AppLanguage): string {
  return formatIn(parseISO(value), 'full', language);
}

/** 마지막 교체일로부터 지난 일수 (0 = 오늘 교체, 미래 날짜는 0) */
export function getDaysSinceReplaced(lastReplacedDate: string, baseDate?: string): number {
  return Math.max(0, differenceInCalendarDays(resolveBase(baseDate), parseISO(lastReplacedDate)));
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

/** 로컬 시각 지정 (초는 0) */
function atTime(date: Date, hour: number, minute: number): Date {
  return setSeconds(setMinutes(setHours(date, hour), minute), 0);
}

/** 알림 발송 시각: 교체일 daysBefore일 전 hour:minute (로컬) */
export function getReminderDate(
  nextReplaceDate: string,
  daysBefore: number,
  hour: number,
  minute: number,
): Date {
  return atTime(subDays(parseISO(nextReplaceDate), daysBefore), hour, minute);
}

/** 지금보다 미래 시각인지 */
export function isFutureDateTime(date: Date): boolean {
  return isAfter(date, new Date());
}

/** (9, 0) → '오전 09:00' · '9:00 AM' · '午前9:00' · '上午9:00' */
export function formatTimeOfDay(hour: number, minute: number, language: AppLanguage): string {
  return formatIn(atTime(startOfToday(), hour, minute), 'time', language);
}

export type DayPeriod = 'am' | 'pm';

/** 24시간제 → 오전/오후 + 12시간제 (0시 → 오전 12시, 12시 → 오후 12시) */
export function to12Hour(hour: number): { period: DayPeriod; hour12: number } {
  return { period: hour < 12 ? 'am' : 'pm', hour12: hour % 12 === 0 ? 12 : hour % 12 };
}

/** 오전/오후 + 12시간제 → 24시간제 */
export function to24Hour(period: DayPeriod, hour12: number): number {
  const base = hour12 % 12;
  return period === 'pm' ? base + 12 : base;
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

/** '2026-11-01' → '2026년 11월' · 'November 2026' · '2026年11月' */
export function formatMonthLabel(month: string, language: AppLanguage): string {
  return formatIn(parseISO(month), 'month', language);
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

/** since 이후 아직 ms가 지나지 않았는지 (캐시 유효기간 판정용) */
export function isWithinMs(since: Date, ms: number): boolean {
  return differenceInMilliseconds(new Date(), since) < ms;
}

export function nowIsoString(): string {
  return new Date().toISOString();
}

// ── 구독 결제일 ────────────────────────────────────────────
/** 구독 결제일 계산에 필요한 최소 정보 */
export interface BillingRule {
  unit: 'month' | 'year';
  count: number;
  anchorDate: string;
}

/** anchor에서 n주기 뒤 날짜. 항상 anchor 기준 곱셈(연쇄 가산 금지) → 말일은 클램프 후 다시 복귀한다 */
export function addPeriods(anchorDate: string, rule: Pick<BillingRule, 'unit' | 'count'>, n: number): string {
  const anchor = parseISO(anchorDate);
  const amount = n * rule.count;
  return toDateString(rule.unit === 'year' ? addYears(anchor, amount) : addMonths(anchor, amount));
}

/**
 * base(기본 오늘) 이상인 첫 결제일(next)과 그 직전 결제일(prev).
 * anchor가 base보다 미래이면 k=0이 바로 next이고 prev는 anchor 한 주기 전이다.
 */
export function getBillingWindow(rule: BillingRule, baseDate?: string): { prev: string; next: string } {
  const base = resolveBase(baseDate);
  let k = 0;
  while (differenceInCalendarDays(parseISO(addPeriods(rule.anchorDate, rule, k)), base) < 0) {
    k += 1;
    if (k > 20000) break; // 방어: 손상된 데이터로 무한 루프 방지
  }
  return { prev: addPeriods(rule.anchorDate, rule, k - 1), next: addPeriods(rule.anchorDate, rule, k) };
}

/** anchor가 base로부터 1주기보다 먼 미래인지 (허용 범위 ≤ base + 1주기) */
export function isAnchorTooFar(rule: BillingRule, baseDate?: string): boolean {
  const base = resolveBase(baseDate);
  const limit = rule.unit === 'year' ? addYears(base, rule.count) : addMonths(base, rule.count);
  return isAfter(parseISO(rule.anchorDate), limit);
}

/** 두 날짜 사이 일수 (b - a) */
export function daysBetween(a: string, b: string): number {
  return differenceInCalendarDays(parseISO(b), parseISO(a));
}

/** today부터 그 달 말일까지 남은 일수 (말일 당일이면 0) */
export function daysUntilMonthEnd(today: string): number {
  const base = parseISO(today);
  return differenceInCalendarDays(endOfMonth(base), base);
}
