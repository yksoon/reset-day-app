/** 위젯 브리지 네이티브 API (iOS: App Group UserDefaults / Android: 공유 DataStore + Glance) */
export interface ResetDayWidgetNativeModule {
  /** 위젯 스냅샷 JSON 저장 (앱 → 위젯) */
  setSnapshot(json: string): Promise<void>;
  /** 모든 위젯 다시 그리기 */
  reloadAll(): Promise<void>;
  /** 위젯에서 쌓인 액션 큐를 읽고 비운다 (JSON 배열 문자열) */
  takePendingActions(): Promise<string>;
}
