import { compareAsc } from 'date-fns';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { getMessages, type AppLanguage } from '@/i18n';
import type { ConsumableItem } from '@/types/consumable';

import { formatAmount } from './currency';
import { formatDisplayDate, getReminderDate, isFutureDateTime } from './date';

/**
 * 로컬 알림 전용 모듈 (원격 푸시 사용 안 함).
 *
 * 품목 하나에 시점별(D-7 / D-3 / D-1 / D-Day) 알림이 여러 개 예약되고, iOS는 앱당 예약 알림이
 * 64개로 제한되므로 "어떤 알림을 예약할지"는 전체 품목을 함께 보고 결정해야 한다.
 * 그래서 모든 변경(추가·수정·삭제·교체 완료·복원·알림 설정 변경)은 단건 예약 대신
 * `rescheduleAllNotifications`로 처리한다:
 *   1) 기존 예약 전체 취소 → 2) 미래 시점만 후보로 모아 → 3) 가장 빨리 오는 순서로 최대 60개 예약.
 * 직렬 큐 + 요청 병합(coalescing)으로 연속 호출되어도 마지막 상태 기준으로 한 번만 실행되며 멱등하다.
 */

export const ANDROID_CHANNEL_ID = 'replace-reminder';

/** iOS 로컬 알림 예약 한도(64)보다 여유 있게 */
export const MAX_SCHEDULED_NOTIFICATIONS = 60;

/** 선택 가능한 알림 시점 (교체일 기준 며칠 전). 표시 순서 = 배열 순서 */
export const NOTIFY_DAY_OPTIONS = [7, 3, 1, 0] as const;
export type NotifyDaysBefore = (typeof NOTIFY_DAY_OPTIONS)[number];

export function isNotifyDaysBefore(value: unknown): value is NotifyDaysBefore {
  return (NOTIFY_DAY_OPTIONS as readonly unknown[]).includes(value);
}

/** 알림 설정 (useSettingsStore에 저장, 예약 시 스냅샷으로 전달) */
export interface NotificationPreferences {
  enabled: boolean;
  daysBefore: readonly NotifyDaysBefore[];
  hour: number;
  minute: number;
  /** 알림 문구 언어 (설정 > 언어를 해석한 값). 바뀌면 전체 재예약으로 문구도 새 언어가 된다 */
  language: AppLanguage;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: Omit<NotificationPreferences, 'language'> = {
  enabled: true,
  daysBefore: [3, 0],
  hour: 9,
  minute: 0,
};

const isSupported = Platform.OS === 'ios' || Platform.OS === 'android';

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

/** 앱이 포그라운드일 때도 알림 배너를 보여준다. 모듈 로드 시 1회 호출 */
export function configureNotificationHandler(): void {
  if (!isSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Android 알림 채널 생성·갱신 (같은 ID로 다시 부르면 이름·설명이 새 언어로 바뀐다) */
export async function ensureAndroidChannel(language: AppLanguage): Promise<void> {
  if (Platform.OS !== 'android') return;
  const t = getMessages(language).notifications;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: t.channelName,
      description: t.channelDescription,
      importance: AndroidImportance.HIGH,
    });
  } catch (error) {
    console.warn('[notifications] 채널 생성 실패', error);
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isSupported) return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch (error) {
    console.warn('[notifications] 권한 요청 실패', error);
    return false;
  }
}

/** 시점별 맞춤 알림 문구 (현재 언어) */
export function buildReminderContent(
  item: Pick<ConsumableItem, 'name' | 'nextReplaceDate'> & Partial<Pick<ConsumableItem, 'subscription'>>,
  daysBefore: NotifyDaysBefore,
  language: AppLanguage,
): { title: string; body: string } {
  const t = getMessages(language).notifications;
  if (item.subscription) {
    const amount =
      item.subscription.amount === undefined
        ? null
        : formatAmount(item.subscription.amount, item.subscription.currency, language);
    const due = t.subscriptionDueBody(formatDisplayDate(item.nextReplaceDate, language), amount);
    switch (daysBefore) {
      case 7:
        return { title: t.subscriptionTitleD7(item.name), body: due };
      case 3:
        return { title: t.subscriptionTitleD3(item.name), body: due };
      case 1:
        return { title: t.subscriptionTitleD1(item.name), body: due };
      case 0:
        return { title: t.subscriptionTitleD0(item.name), body: t.subscriptionDDayBody(amount) };
    }
  }
  const due = t.dueBody(formatDisplayDate(item.nextReplaceDate, language));
  switch (daysBefore) {
    case 7:
      return { title: t.titleD7(item.name), body: due };
    case 3:
      return { title: t.titleD3(item.name), body: due };
    case 1:
      return { title: t.titleD1(item.name), body: due };
    case 0:
      return { title: t.titleD0(item.name), body: t.dDayBody };
  }
}

/** 무료 체험 종료 알림 문구 */
export function buildTrialEndContent(
  name: string,
  trialEndDate: string,
  language: AppLanguage,
): { title: string; body: string } {
  const t = getMessages(language).notifications;
  return { title: t.trialEndTitle(name), body: t.trialEndBody(formatDisplayDate(trialEndDate, language)) };
}

interface ReminderCandidate {
  item: ConsumableItem;
  /** 'trial' = 무료 체험 종료 1일 전 알림 (daysBefore는 1로 고정) */
  kind: 'renew' | 'trial';
  daysBefore: NotifyDaysBefore;
  date: Date;
}

/** 예약 후보: 설정된 모든 시점 중 아직 오지 않은 것만, 빠른 순, 최대 60개 */
export function planReminders(
  items: readonly ConsumableItem[],
  preferences: NotificationPreferences,
): ReminderCandidate[] {
  if (!preferences.enabled) return [];
  const candidates: ReminderCandidate[] = [];
  for (const item of items) {
    for (const daysBefore of new Set(preferences.daysBefore)) {
      const date = getReminderDate(
        item.nextReplaceDate,
        daysBefore,
        preferences.hour,
        preferences.minute,
      );
      if (isFutureDateTime(date)) candidates.push({ item, kind: 'renew', daysBefore, date });
    }
    // 무료 체험 종료 1일 전 (구독 전용, 같은 후보 풀·60개 상한 공유)
    const trialEnd = item.subscription?.trialEndDate;
    if (trialEnd) {
      const date = getReminderDate(trialEnd, 1, preferences.hour, preferences.minute);
      if (isFutureDateTime(date)) candidates.push({ item, kind: 'trial', daysBefore: 1, date });
    }
  }
  candidates.sort((a, b) => compareAsc(a.date, b.date));
  return candidates.slice(0, MAX_SCHEDULED_NOTIFICATIONS);
}

async function scheduleCandidate(
  candidate: ReminderCandidate,
  language: AppLanguage,
): Promise<string | null> {
  const { item, kind, daysBefore, date } = candidate;
  try {
    const content =
      kind === 'trial' && item.subscription?.trialEndDate
        ? buildTrialEndContent(item.name, item.subscription.trialEndDate, language)
        : buildReminderContent(item, daysBefore, language);
    return await Notifications.scheduleNotificationAsync({
      content: {
        ...content,
        data: { itemId: item.id, daysBefore, kind },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: ANDROID_CHANNEL_ID,
      },
    });
  } catch (error) {
    console.warn('[notifications] 예약 실패', item.name, daysBefore, error);
    return null;
  }
}

export interface RescheduleSnapshot {
  items: readonly ConsumableItem[];
  preferences: NotificationPreferences;
}

export interface RescheduleResult {
  /** 이번 예약에 사용한 품목 스냅샷 (store 반영 시 변경 여부 비교용) */
  items: readonly ConsumableItem[];
  /** itemId → 새로 받은 알림 ID 목록 (예약 없음 = 빈 배열) */
  ids: Record<string, string[]>;
}

let pendingRun: Promise<RescheduleResult> | null = null;

/**
 * 전체 알림 재예약 (멱등).
 * 이미 대기 중인(아직 시작 전) 요청이 있으면 그 요청에 합쳐지고, 실행 시점에 getSnapshot()으로
 * 최신 품목·설정을 읽으므로 연속 호출(스테퍼 연타 등)도 마지막 상태로 한 번만 처리된다.
 */
export function rescheduleAllNotifications(
  getSnapshot: () => RescheduleSnapshot,
): Promise<RescheduleResult> {
  if (pendingRun) return pendingRun;
  const run = enqueue(async (): Promise<RescheduleResult> => {
    pendingRun = null; // 시작했으므로 이후 요청은 다음 실행으로 예약된다
    const { items, preferences } = getSnapshot();
    const ids: Record<string, string[]> = {};
    for (const item of items) ids[item.id] = [];
    if (!isSupported) return { items, ids };

    try {
      // 기존 예약 전부 정리 (하위 호환: 예전 단일 notificationId 예약도 함께 취소된다)
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.warn('[notifications] 전체 취소 실패', error);
    }

    for (const candidate of planReminders(items, preferences)) {
      const id = await scheduleCandidate(candidate, preferences.language);
      if (id) ids[candidate.item.id].push(id);
    }
    return { items, ids };
  });
  pendingRun = run;
  return run;
}
