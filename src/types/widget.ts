import type { AppLanguage } from '@/i18n/types';

import type { ConsumableCategory } from './consumable';

/**
 * 홈 화면 위젯과 주고받는 데이터 계약 (설계: docs/widgets/ARCHITECTURE.md).
 * 앱 → 위젯: WidgetSnapshot JSON / 위젯 → 앱: WidgetPendingAction 큐.
 * ⚠️ 필드를 바꾸면 iOS(targets/widget/Models.swift)·Android(WidgetModels.kt) 디코더도 함께 바꾼다.
 */

export const WIDGET_SNAPSHOT_VERSION = 1;

export interface WidgetItem {
  id: string;
  name: string;
  iconName: string;
  category: ConsumableCategory;
  cycleDays: number;
  lastReplacedDate: string;
  nextReplaceDate: string;
}

export interface WidgetSnapshot {
  version: typeof WIDGET_SNAPSHOT_VERSION;
  /** 스냅샷 기준일(로컬) 'yyyy-MM-dd'. 위젯은 이날부터 오늘까지를 품목 데이터로 직접 계산한다 */
  baseDate: string;
  generatedAt: string;
  /** nextReplaceDate 오름차순 전체 품목 (최대 WIDGET_MAX_ITEMS) */
  items: WidgetItem[];
  /** baseDate 이전 14일의 '지연 0' 여부 ('yyyy-MM-dd' → boolean) */
  history: Record<string, boolean>;
  /** baseDate 전날까지 이어진 연속 '지연 0' 일수 */
  streakBefore: number;
  /**
   * 위젯 고정 문구 언어 (앱 설정을 해석한 값 — 'system'은 기기 언어로 풀어서 보낸다).
   * 추가 필드라 버전은 그대로 1: 예전 위젯·스냅샷은 없을 수 있고, 그때 위젯은 기기 언어를 쓴다.
   */
  language: AppLanguage;
}

export interface WidgetPendingAction {
  actionId: string;
  type: 'markReplaced';
  itemId: string;
  /** 위젯에서 누른 날짜 'yyyy-MM-dd' — 앱 반영이 늦어도 그날로 기록한다 */
  date: string;
  createdAt: string;
}
