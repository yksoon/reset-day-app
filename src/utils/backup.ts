import type { ConsumableDraft, ConsumableItem } from '@/types/consumable';

import { buildItem, generateId, isConsumableCategory, validateDraft } from './consumable';
import { nowIsoString } from './date';

export const BACKUP_APP_ID = 'reset-day';
export const BACKUP_VERSION = 1;

export interface BackupPayload {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  items: ConsumableItem[];
}

export type ParseBackupResult =
  | { ok: true; items: ConsumableItem[] }
  | { ok: false; error: string };

export function serializeBackup(items: readonly ConsumableItem[]): string {
  const payload: BackupPayload = {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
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
  return {
    name: r.name,
    category: r.category,
    iconName: typeof r.iconName === 'string' ? r.iconName : '',
    cycleDays,
    lastReplacedDate: r.lastReplacedDate,
    purchaseUrl: typeof r.purchaseUrl === 'string' ? r.purchaseUrl : undefined,
  };
}

/**
 * 붙여넣은 JSON 텍스트를 검증해 품목 배열로 변환한다. 절대 throw하지 않는다.
 * - `{ app, version, items }` 형식과 품목 배열 단독 형식을 모두 허용
 * - nextReplaceDate는 신뢰하지 않고 재계산, 알림 ID는 비운다(복원 후 전체 재예약)
 */
export function parseBackup(text: string): ParseBackupResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: '붙여넣은 내용이 비어 있어요.' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: '올바른 백업 코드가 아니에요.\n복사한 내용을 그대로 붙여넣었는지 확인해 주세요.' };
  }

  let rawItems: unknown;
  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (typeof parsed === 'object' && parsed !== null) {
    const record = parsed as Record<string, unknown>;
    if (record.app !== undefined && record.app !== BACKUP_APP_ID) {
      return { ok: false, error: '리셋데이 백업 데이터가 아니에요.' };
    }
    if (typeof record.version === 'number' && record.version > BACKUP_VERSION) {
      return { ok: false, error: '더 최신 버전의 앱에서 만든 백업이에요.\n앱을 업데이트한 뒤 다시 시도해 주세요.' };
    }
    rawItems = record.items;
  }

  if (!Array.isArray(rawItems)) {
    return { ok: false, error: '백업 데이터에서 품목 목록을 찾을 수 없어요.' };
  }

  const items: ConsumableItem[] = [];
  const usedIds = new Set<string>();
  for (let index = 0; index < rawItems.length; index += 1) {
    const raw = rawItems[index];
    const draft = toDraft(raw);
    if (!draft) {
      return { ok: false, error: `${index + 1}번째 품목의 필수 정보가 누락되었어요.` };
    }
    const error = validateDraft(draft);
    if (error) {
      return { ok: false, error: `${index + 1}번째 품목(${draft.name || '이름 없음'}): ${error}` };
    }
    const rawId = (raw as Record<string, unknown>).id;
    let id = typeof rawId === 'string' && rawId.trim() ? rawId : generateId();
    if (usedIds.has(id)) id = generateId();
    usedIds.add(id);
    items.push(buildItem(draft, id, []));
  }

  return { ok: true, items };
}
