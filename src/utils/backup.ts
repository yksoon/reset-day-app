import type { ConsumableDraft, ConsumableItem } from '@/types/consumable';

import {
  buildItem,
  generateId,
  isConsumableCategory,
  validateDraft,
  type DraftErrorCode,
} from './consumable';
import { nowIsoString } from './date';

export const BACKUP_APP_ID = 'reset-day';
/** 내보내기 형식: 구독 항목이 있을 때만 2, 없으면 1(구버전 앱 호환). 파서는 1·2를 모두 받는다 */
export const BACKUP_VERSION = 2;

export interface BackupPayload {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  items: ConsumableItem[];
}

/** 백업 검증 오류 — 문구는 언어별 사전(`formatBackupError`)이 만든다. index는 0부터 */
export type BackupError =
  | { code: 'empty' | 'invalidJson' | 'notResetDay' | 'newerVersion' | 'noItems' }
  | { code: 'missingFields'; index: number }
  | { code: 'invalidItem'; index: number; name: string; reason: DraftErrorCode };

export type ParseBackupResult =
  | { ok: true; items: ConsumableItem[] }
  | { ok: false; error: BackupError };

export function serializeBackup(items: readonly ConsumableItem[]): string {
  const payload: BackupPayload = {
    app: BACKUP_APP_ID,
    version: items.some((item) => item.category === '구독') ? BACKUP_VERSION : 1,
    exportedAt: nowIsoString(),
    // 알림 ID는 기기 종속 값이므로 내보내지 않는다 (예전 단일 notificationId 포함)
    items: items.map(({ notificationId: _legacy, ...item }) => ({ ...item, notificationIds: [] })),
  };
  return JSON.stringify(payload);
}

function toDraft(raw: unknown): ConsumableDraft | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const cycleDays = typeof r.cycleDays === 'string' ? Number(r.cycleDays) : r.cycleDays;
  if (
    typeof r.name !== 'string' ||
    !isConsumableCategory(r.category) ||
    typeof cycleDays !== 'number' ||
    typeof r.lastReplacedDate !== 'string'
  ) {
    return null;
  }
  const subscription = r.category === '구독' ? parseSubscription(r.subscription) : undefined;
  if (r.category === '구독' && !subscription) return null;
  return {
    name: r.name,
    category: r.category,
    iconName: typeof r.iconName === 'string' ? r.iconName : '',
    cycleDays,
    lastReplacedDate: r.lastReplacedDate,
    purchaseUrl: typeof r.purchaseUrl === 'string' ? r.purchaseUrl : undefined,
    subscription,
  };
}

/** 구독 정보 복원: 형식이 틀리면 null(→ missingFields). 값 범위 검증은 validateDraft가 한다 */
function parseSubscription(raw: unknown): ConsumableDraft['subscription'] {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const r = raw as Record<string, unknown>;
  if ((r.unit !== 'month' && r.unit !== 'year') || typeof r.anchorDate !== 'string') return undefined;
  const count = typeof r.count === 'string' ? Number(r.count) : r.count;
  if (typeof count !== 'number') return undefined;
  const amount = typeof r.amount === 'string' && r.amount.trim() ? Number(r.amount) : r.amount;
  return {
    unit: r.unit,
    count,
    anchorDate: r.anchorDate,
    amount: typeof amount === 'number' ? amount : undefined,
    currency: typeof r.currency === 'string' ? r.currency : undefined,
    trialEndDate: typeof r.trialEndDate === 'string' && r.trialEndDate ? r.trialEndDate : undefined,
    manageUrl: typeof r.manageUrl === 'string' ? r.manageUrl : undefined,
  };
}

/**
 * 붙여넣은 JSON 텍스트를 검증해 품목 배열로 변환한다. 절대 throw하지 않는다.
 * - `{ app, version, items }` 형식과 품목 배열 단독 형식을 모두 허용
 * - nextReplaceDate는 신뢰하지 않고 재계산, 알림 ID는 비운다(복원 후 전체 재예약)
 */
export function parseBackup(text: string): ParseBackupResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: { code: 'empty' } };

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: { code: 'invalidJson' } };
  }

  let rawItems: unknown;
  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (typeof parsed === 'object' && parsed !== null) {
    const record = parsed as Record<string, unknown>;
    if (record.app !== undefined && record.app !== BACKUP_APP_ID) {
      return { ok: false, error: { code: 'notResetDay' } };
    }
    if (typeof record.version === 'number' && record.version > BACKUP_VERSION) {
      return { ok: false, error: { code: 'newerVersion' } };
    }
    rawItems = record.items;
  }

  if (!Array.isArray(rawItems)) {
    return { ok: false, error: { code: 'noItems' } };
  }

  const items: ConsumableItem[] = [];
  const usedIds = new Set<string>();
  for (let index = 0; index < rawItems.length; index += 1) {
    const raw = rawItems[index];
    const draft = toDraft(raw);
    if (!draft) {
      return { ok: false, error: { code: 'missingFields', index } };
    }
    const error = validateDraft(draft);
    if (error) {
      return { ok: false, error: { code: 'invalidItem', index, name: draft.name, reason: error } };
    }
    const rawId = (raw as Record<string, unknown>).id;
    let id = typeof rawId === 'string' && rawId.trim() ? rawId : generateId();
    if (usedIds.has(id)) id = generateId();
    usedIds.add(id);
    items.push(buildItem(draft, id, []));
  }

  return { ok: true, items };
}
