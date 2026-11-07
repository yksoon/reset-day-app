import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { ConsumableItem } from '@/types/consumable';

import { getNotificationDate, isNotificationTimeInFuture } from './date';

/**
 * 로컬 알림 전용 모듈 (원격 푸시 사용 안 함).
 * 모든 스케줄 작업은 직렬 큐로 실행해, 동기화와 단건 예약이 서로 겹쳐 중복 알림이 생기지 않게 한다.
 */

export const ANDROID_CHANNEL_ID = 'replace-reminder';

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

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: '교체일 알림',
      description: '소모품 교체일 당일 오전에 알려드려요.',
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

async function scheduleInternal(item: ConsumableItem): Promise<string | null> {
  if (!isSupported) return null;
  if (!isNotificationTimeInFuture(item.nextReplaceDate)) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `🔔 오늘은 ${item.name} 교체일이에요`,
        body: `${item.cycleDays}일 주기가 끝났어요. 새것으로 바꾸고 '오늘 교체 완료'를 눌러주세요!`,
        data: { itemId: item.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: getNotificationDate(item.nextReplaceDate),
        channelId: ANDROID_CHANNEL_ID,
      },
    });
  } catch (error) {
    console.warn('[notifications] 예약 실패', item.name, error);
    return null;
  }
}

async function cancelInternal(notificationId: string | null | undefined): Promise<void> {
  if (!isSupported || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.warn('[notifications] 취소 실패', error);
  }
}

/** 단건 예약. 교체일 알림 시각이 이미 지났으면 null */
export function scheduleItemNotification(item: ConsumableItem): Promise<string | null> {
  return enqueue(() => scheduleInternal(item));
}

export function cancelItemNotification(notificationId: string | null | undefined): Promise<void> {
  return enqueue(() => cancelInternal(notificationId));
}

/** 기존 알림 취소 후 재예약 */
export function rescheduleItemNotification(
  previousNotificationId: string | null | undefined,
  item: ConsumableItem,
): Promise<string | null> {
  return enqueue(async () => {
    await cancelInternal(previousNotificationId);
    return scheduleInternal(item);
  });
}

export const TEST_NOTIFICATION_DELAY_SECONDS = 5;

export type TestNotificationResult = 'scheduled' | 'denied' | 'unsupported' | 'error';

/**
 * 실기기 알림 동작 확인용: 권한 확인 후 N초 뒤 테스트 알림 1건 예약.
 * 포그라운드 배너 표시는 configureNotificationHandler()의 shouldShowBanner 설정에 따른다.
 */
export async function scheduleTestNotification(
  delaySeconds: number = TEST_NOTIFICATION_DELAY_SECONDS,
): Promise<TestNotificationResult> {
  if (!isSupported) return 'unsupported';
  await ensureAndroidChannel();
  const granted = await requestNotificationPermission();
  if (!granted) return 'denied';
  try {
    await enqueue(() =>
      Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ [리셋데이] 알림 테스트 성공!',
          body: '소모품 교체일을 잊지 않게 챙겨드릴게요.',
          data: { test: true },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: delaySeconds,
          channelId: ANDROID_CHANNEL_ID,
        },
      }),
    );
    return 'scheduled';
  } catch (error) {
    console.warn('[notifications] 테스트 알림 예약 실패', error);
    return 'error';
  }
}

/**
 * 기기 변경(OS 백업 복원) / JSON 복원 대비 전체 재동기화.
 * 1) 기존 스케줄 전체 취소 → 2) 미래 교체일만 재예약 → 3) itemId별 새 notificationId 반환.
 * 몇 번 호출해도 품목당 알림은 최대 1개만 남는다 (멱등).
 */
export function syncAllNotifications(
  items: readonly ConsumableItem[],
): Promise<Record<string, string | null>> {
  return enqueue(async () => {
    const result: Record<string, string | null> = {};
    if (!isSupported) {
      for (const item of items) result[item.id] = null;
      return result;
    }
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.warn('[notifications] 전체 취소 실패', error);
    }
    for (const item of items) {
      result[item.id] = await scheduleInternal(item);
    }
    return result;
  });
}
