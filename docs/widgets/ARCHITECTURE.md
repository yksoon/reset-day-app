# 리셋데이 홈 화면 위젯 아키텍처 (iOS WidgetKit · Android Jetpack Glance)

> 대상: iOS 17+ (SwiftUI · WidgetKit · App Intents) / Android 12+ (Kotlin · Jetpack Glance)
> 기준 앱: Expo SDK 58 Managed (CNG — `ios/`·`android/`는 생성물이며 직접 수정하지 않는다)
> 작성일: 2026-11-12 · 상태: **구현됨 (2026-11-12)** · 목업: [`widget-mockup.png`](./widget-mockup.png)

## 구현 현황 — 파일 위치

| 영역 | 파일 |
| --- | --- |
| 계약 타입 | `src/types/widget.ts` |
| 스냅샷·스트릭 계산 (순수) | `src/utils/widgetSnapshot.ts` |
| 앱 ↔ 위젯 동기화 | `src/utils/widgetSync.ts` (`_layout.tsx`에서 하이드레이션 후 시작) |
| store | `useConsumableStore` v4: `dailyLog`, `applyWidgetActions`, `recordDailyLog` |
| `+` 딥링크 | `resetdayapp://?action=add` → `src/app/index.tsx`가 추가 모달을 연다 |
| 네이티브 브리지 (iOS·Android) | `modules/reset-day-widget/` (로컬 Expo 모듈, Expo Go에서는 null) |
| iOS 위젯 확장 | `targets/widget/` (`@bacons/apple-targets`, App Group `group.com.yksoon.resetday`) |
| Android Glance 위젯 | `modules/reset-day-widget/android/src/main/java/com/yksoon/resetday/widget/` + `res/` |

**설계안과 달라진 점 (구현하며 확정)**
- 스냅샷에 통계(`stats`·`streak`)를 넣지 않는다. 위젯이 렌더 시점에 **품목 데이터로 직접 계산**한다 → 앱을 열지 않은 채 자정이 지나도 D-Day·양호율·스트릭이 맞다. 앱은 계산에 필요한 `history`(기준일 이전 14일)와 `streakBefore`만 넘긴다.
- 스트릭은 **기록 시작일(`dailyLog`의 가장 이른 날) 이전을 세지 않는다**. 업데이트 직후·설치 첫날은 1일부터 시작한다. `dailyLog`는 400일 보존.
- Android는 minSdk 24라 `java.time`(API 26+)을 쓰지 않고 epoch-day 유틸(`LocalDay.kt`)로 계산한다. JSON은 `org.json`(kotlinx.serialization 플러그인 불필요).
- expo-notifications는 `content.data`를 iOS `userInfo["body"]`에 담는다 → `ToggleRoutineIntent`가 이 키로 해당 품목 알림만 지운다.
- 위젯이 하나도 없으면 Android 자정 Worker를 예약하지 않는다 (`hasAnyWidget`).
- **다국어 (2026-11-13):** 스냅샷에 `language`(`ko`·`en`·`ja`·`zh`)를 추가했다(버전 1 유지, 없으면 기기 언어 → 영어). 문구는 iOS `Strings.swift`, Android `WidgetStrings.kt`. 위젯 선택 화면 이름은 iOS `WidgetLanguage.current`, Android `res/values`(영어 기본)·`values-ko`·`values-ja`·`values-zh`. 앱 언어가 바뀌면 `syncWidgetSnapshot()`이 다시 보낸다.


---

## 0. 요약

| 항목 | 결정 |
| --- | --- |
| 진실의 원천(Source of Truth) | 앱의 zustand store(`reset-day-storage`, AsyncStorage) **하나**. 위젯은 읽기 전용 스냅샷 + 액션 큐만 가진다 |
| 앱 → 위젯 | 상태 변경 때마다 `WidgetSnapshot` JSON(v1)을 공유 저장소에 쓰고 위젯 리로드 |
| 위젯 → 앱 | 위젯 액션은 **스냅샷을 낙관적으로 갱신 + `pendingActions` 큐에 적재**. 앱이 실행·복귀할 때 큐를 비우며 store 액션으로 반영 |
| iOS 공유 저장소 | App Group `group.com.yksoon.resetday`의 `UserDefaults(suiteName:)` |
| Android 공유 저장소 | 앱 프로세스 공용 Preferences DataStore `reset_day_widget` (+ 인스턴스별 Glance 상태) |
| 자정 처리 | iOS: Timeline 엔트리를 다음 자정에 하나 더 둔다 / Android: 자정 WorkManager 1회성 작업 (자정 카운트다운 표시는 2026-12-04 제거) |
| 네이티브 코드 위치 (CNG) | iOS: `targets/widget/` (`@bacons/apple-targets`) / Android: 로컬 Expo 모듈 `modules/reset-day-widget/` |

### 0.1 요청서 개념 → 리셋데이 데이터 대응

요청서는 "일일 루틴" 앱을 전제로 했지만, 리셋데이의 실제 도메인은 **소모품 교체 주기**다. 위젯 개념을 아래처럼 대응시킨다.

| 요청서 표현 | 리셋데이에서의 의미 | 데이터 근거 |
| --- | --- | --- |
| 오늘의 리셋(루틴 체크리스트) | **오늘 교체할 품목** (D-Day ≤ 0, 지난 것 포함) + 이번 주 임박 품목 | `nextReplaceDate` |
| 체크박스 완료 | `오늘 교체 완료` (`markReplacedToday`) → 다음 주기 재계산 | store 액션 |
| 원형 프로그레스 | **관리 양호율** = 지연되지 않은 품목 수 / 전체 품목 수 | 스냅샷 `stats` |
| 7일 연속 스트릭 | **연속 '지연 0' 일수** + 최근 7일 달성 여부 | 신규 `dailyLog` (§1.4) |
| `+` 버튼 | 앱을 열어 **품목 추가 모달** (딥링크 `resetdayapp://add`) | 위젯에서 폼 입력 불가 |
| `✓` 버튼 | 가장 임박한 품목 **교체 완료** (앱 열지 않음) | 액션 큐 |
| `↻` 버튼 | 스냅샷 기준일 재계산·새로고침 (자정 지난 뒤 등) | 위젯 자체 처리 |

---

## 1. 공통 설계

### 1.1 전체 흐름

```mermaid
graph LR
  subgraph App[메인 앱 RN]
    S[(zustand store<br/>AsyncStorage)] --> B[buildWidgetSnapshot<br/>date-fns]
    B --> W[WidgetBridge.setSnapshot]
    D[drainPendingActions<br/>앱 실행·복귀 시] --> S
  end
  subgraph Shared[공유 저장소]
    SN[snapshot v1 JSON]
    Q[pendingActions 큐]
  end
  W --> SN
  W -->|reload| WK
  subgraph Widget[위젯 프로세스]
    WK[iOS TimelineProvider /<br/>Android GlanceAppWidget] --> SN
    I[ToggleRoutineIntent /<br/>ActionCallback] --> SN
    I --> Q
  end
  Q --> D
```

**원칙**
1. 위젯은 store를 직접 고치지 않는다. AsyncStorage(RN SQLite/파일)는 위젯 프로세스에서 안전하게 읽고 쓸 수 없고, 스키마·`migrate`·알림 재예약 로직이 JS에만 있기 때문이다.
2. 위젯 액션은 **멱등 큐**로만 전달한다 (`actionId` UUID). 앱이 같은 액션을 두 번 받아도 한 번만 반영한다.
3. 날짜 계산 의미는 앱과 같다: **기기 로컬 시간대의 달력 날짜(calendar day) 차이**. JS는 `date-fns`(CLAUDE.md 규칙), Swift는 `Calendar.current.dateComponents([.day], …)`, Kotlin은 `java.time.LocalDate` + `ChronoUnit.DAYS`.

### 1.2 스냅샷 계약 — `WidgetSnapshot` v1

> ⚠️ 아래 §1.2~§1.3 코드는 설계 단계 초안이다. 확정된 계약은 `src/types/widget.ts`를 따른다:
> `{ version: 1, baseDate, generatedAt, items: [{ id, name, iconName, category, cycleDays, lastReplacedDate, nextReplaceDate }], history, streakBefore }`

```ts
// (초안) src/types/widget.ts
export interface WidgetSnapshot {
  version: 1;
  /** 스냅샷을 만든 기준일 (로컬) 'yyyy-MM-dd' — 위젯은 오늘과 다르면 D-Day를 다시 계산한다 */
  baseDate: string;
  generatedAt: string; // ISO
  items: WidgetItem[]; // nextReplaceDate 오름차순, 최대 12개
  stats: { total: number; overdue: number; dueToday: number; dueSoon: number; healthyRatio: number };
  streak: { days: number; last7: boolean[] }; // last7[6] = 오늘
  affiliateDisclosure: string; // 위젯에는 구매 버튼이 없으므로 표시하지 않지만 계약에 둔다
}

export interface WidgetItem {
  id: string;
  name: string;
  iconName: string;          // lucide 키 → 위젯은 SF Symbol / VectorDrawable로 매핑 (§1.5)
  category: ConsumableCategory;
  cycleDays: number;
  nextReplaceDate: string;   // 'yyyy-MM-dd' — D-Day는 위젯이 렌더 시점 기준으로 계산
  /** 위젯에서 완료했지만 앱이 아직 반영하지 않음 (낙관적 상태) */
  pendingDone?: boolean;
}

export interface WidgetPendingAction {
  actionId: string;                 // UUID — 중복 반영 방지
  type: 'markReplaced';
  itemId: string;
  date: string;                     // 위젯에서 누른 날짜 'yyyy-MM-dd' (자정 넘어 반영돼도 그날로 기록)
  createdAt: string;
}
```

- **키:** `rd.widget.snapshot.v1`(JSON 문자열), `rd.widget.pendingActions.v1`(JSON 배열)
- **크기:** 품목 12개 제한 → 수 KB. iOS 위젯 메모리(약 30MB)·Glance RemoteViews 크기 제한에 여유.
- **버전:** 위젯은 모르는 `version`이면 "앱을 열어 주세요" 빈 상태를 보여준다.

### 1.3 앱 쪽 코드 (JS) — 스냅샷 생성·전송·큐 반영

```ts
// src/utils/widgetSnapshot.ts — 순수 함수 (테스트 가능), 날짜는 date-fns만
import { getDDay, toDateString, todayString, nowIsoString } from '@/utils/date';
import type { ConsumableItem } from '@/types/consumable';
import type { WidgetSnapshot } from '@/types/widget';

const MAX_WIDGET_ITEMS = 12;

export function buildWidgetSnapshot(
  items: ConsumableItem[],
  dailyLog: Record<string, boolean>, // 'yyyy-MM-dd' → 그날 지연 0이었는가
  baseDate = todayString(),
): WidgetSnapshot {
  const sorted = [...items].sort((a, b) => a.nextReplaceDate.localeCompare(b.nextReplaceDate));
  const ddays = sorted.map((item) => getDDay(item.nextReplaceDate, baseDate));
  const overdue = ddays.filter((d) => d < 0).length;
  return {
    version: 1,
    baseDate,
    generatedAt: nowIsoString(),
    items: sorted.slice(0, MAX_WIDGET_ITEMS).map(({ id, name, iconName, category, cycleDays, nextReplaceDate }) => ({
      id, name, iconName, category, cycleDays, nextReplaceDate,
    })),
    stats: {
      total: items.length,
      overdue,
      dueToday: ddays.filter((d) => d === 0).length,
      dueSoon: ddays.filter((d) => d > 0 && d <= 3).length,
      healthyRatio: items.length === 0 ? 1 : (items.length - overdue) / items.length,
    },
    streak: buildStreak(dailyLog, baseDate), // date-fns subDays로 최근 7일 + 연속 일수
    affiliateDisclosure: '',
  };
}
```

```ts
// src/utils/widgetSync.ts — store 구독 + 앱 복귀 시 큐 반영
import { AppState } from 'react-native';
import { WidgetBridge } from 'reset-day-widget'; // 로컬 Expo 모듈 (iOS·Android 공통 API)

export function startWidgetSync() {
  const push = () => {
    const { items, dailyLog } = useConsumableStore.getState();
    WidgetBridge.setSnapshot(JSON.stringify(buildWidgetSnapshot(items, dailyLog)));
    WidgetBridge.reloadAll();
  };
  const drain = async () => {
    const actions = parsePendingActions(await WidgetBridge.takePendingActions()); // 읽고 비우기(원자적)
    for (const action of actions) {
      await useConsumableStore.getState().applyWidgetAction(action); // actionId 중복 무시 → markReplaced(date) → resync 알림
    }
    push();
  };
  const unsubStore = useConsumableStore.subscribe((s, prev) => {
    if (s.items !== prev.items) push();
  });
  const sub = AppState.addEventListener('change', (state) => state === 'active' && void drain());
  void drain(); // 콜드 스타트 (하이드레이션 이후 호출)
  return () => { unsubStore(); sub.remove(); };
}
```

- `_layout.tsx`에서 `hasHydrated` 이후 1회 `startWidgetSync()` (알림 재예약과 같은 시점).
- `applyWidgetAction`은 기존 `markReplacedToday`와 같은 경로를 쓰되 `lastReplacedDate = action.date`를 받는다 → **상태 반영 → `resyncNotifications()`** 규칙 유지.

### 1.4 스트릭을 위한 최소 데이터 추가

현재 store에는 날짜별 이력이 없다. 스트릭이 필요하면 store v4에 아래를 추가한다.

```ts
dailyLog: Record<string, boolean>; // 'yyyy-MM-dd' → 그날 끝까지 지연 품목 0개였는가. 최근 30일만 보존
```

- 앱 실행·복귀 시 "어제까지 기록이 비어 있는 날"을 채운다. 앱을 열지 않은 날은 알 수 없으므로 **보수적으로 false**.
- 백업 JSON에는 포함하지 않는다 (기기 종속 통계). `migrate`에서 `{}`로 초기화.
- 필요 없다면 스트릭 대신 "이번 달 교체 완료 횟수"로 바꿔도 된다 (`markReplaced` 카운트만 저장).

### 1.5 아이콘 매핑

lucide 키(`src/constants/icons.ts`)를 위젯에서 그대로 쓸 수 없다.
- iOS: `WidgetIcon.swift`의 `[String: String]` lucide → SF Symbol (`toothbrush`→`mouth`, `filter`→`line.3.horizontal.decrease.circle`, `car`→`car.fill` …), 없으면 `arrow.triangle.2.circlepath`.
- Android: `res/drawable/ic_item_*.xml` VectorDrawable (lucide SVG를 Vector Asset으로 변환해 모듈 `res/`에 둔다).

### 1.6 CNG(Expo Managed)에서 네이티브 위젯을 붙이는 방법

| | iOS | Android |
| --- | --- | --- |
| 타깃/코드 위치 | `targets/widget/*.swift` + `expo-target.config.js` (`@bacons/apple-targets` 플러그인이 prebuild 때 Widget Extension 타깃 생성) | `modules/reset-day-widget/android/src/main/java/…` (로컬 Expo 모듈 — autolink) |
| 매니페스트/메타데이터 | 플러그인이 Info.plist·entitlements 생성 | 모듈의 `AndroidManifest.xml`(receiver)·`res/xml/*_info.xml`이 앱 매니페스트에 **병합** |
| 앱 ↔ 위젯 API | 로컬 Expo 모듈 iOS 쪽에서 `UserDefaults(suiteName:)` + `WidgetCenter.shared.reloadAllTimelines()` | 같은 모듈의 Android 쪽에서 DataStore 쓰기 + `GlanceAppWidget.updateAll()` |
| app.json | `ios.entitlements["com.apple.security.application-groups"] = ["group.com.yksoon.resetday"]`, `plugins: ["@bacons/apple-targets"]` | 추가 권한 없음 (WorkManager의 `RECEIVE_BOOT_COMPLETED`는 `blockedPermissions`와 충돌하지 않는지 확인) |
| 개발 | Expo Go 불가 → `eas build --profile development` | 동일 |

> **대안 — `expo-widgets` (SDK 58 공식):** TS로 SwiftUI/Compose 위젯을 쓰고 `onPress` 반환값으로 상호작용까지 지원한다.
> 다만 Android는 타임라인·구성형 위젯이 없고 컴포넌트가 일부만 지원되며(원형 게이지는 `CircularProgressIndicator`만), App Intents·`Text(.timer)`·Glance `ActionCallback` 같은 세밀한 제어는 네이티브가 낫다.
> 위젯 1~2개를 빠르게 내려면 `expo-widgets`, 이 문서의 4종 위젯을 그대로 구현하려면 네이티브 경로를 권장한다.

---

## 2. iOS — SwiftUI · WidgetKit · App Intents

### 2.1 타깃 구성

```
targets/widget/
├── expo-target.config.js     # type: 'widget', entitlements: App Group, deploymentTarget: '17.0'
├── ResetDayWidgetBundle.swift
├── SharedStore.swift         # App Group UserDefaults 읽기/쓰기 + 큐
├── Models.swift              # WidgetSnapshot Codable
├── RoutineWidget.swift       # 2x2 오늘의 리셋 (systemSmall) — 인터랙티브
├── DashboardWidget.swift     # 2x2 / 2x4 대시보드 (systemSmall / systemMedium)
├── ToggleRoutineIntent.swift # AppIntent
└── Assets.xcassets
```

```js
// targets/widget/expo-target.config.js
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'ResetDayWidget',
  deploymentTarget: '17.0',
  entitlements: {
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
```

### 2.2 데이터 공유 — App Group `UserDefaults`

```swift
// SharedStore.swift
import Foundation

enum SharedStore {
    static let suite = UserDefaults(suiteName: "group.com.yksoon.resetday")!
    private static let snapshotKey = "rd.widget.snapshot.v1"
    private static let queueKey = "rd.widget.pendingActions.v1"

    static func loadSnapshot() -> WidgetSnapshot? {
        guard let json = suite.string(forKey: snapshotKey), let data = json.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
    }

    static func saveSnapshot(_ snapshot: WidgetSnapshot) {
        guard let data = try? JSONEncoder().encode(snapshot) else { return }
        suite.set(String(decoding: data, as: UTF8.self), forKey: snapshotKey)
    }

    /// 위젯 → 앱 액션 큐. 앱이 `takePendingActions()`로 읽고 비운다.
    static func enqueue(_ action: PendingAction) {
        var queue = (try? JSONDecoder().decode([PendingAction].self,
                     from: Data((suite.string(forKey: queueKey) ?? "[]").utf8))) ?? []
        guard !queue.contains(where: { $0.itemId == action.itemId && $0.date == action.date }) else { return }
        queue.append(action)
        if let data = try? JSONEncoder().encode(queue) {
            suite.set(String(decoding: data, as: UTF8.self), forKey: queueKey)
        }
    }
}
```

> `UserDefaults`는 프로세스 간 원자적 트랜잭션이 없다. 앱과 위젯이 **동시에** 큐를 쓰는 일은 드물지만,
> 앱은 큐를 읽은 뒤 `actionId` 기준으로 중복을 거르고(멱등), 비우는 쪽은 앱 하나뿐이도록 해서 유실·중복을 막는다.
> 더 강한 보장이 필요하면 App Group 컨테이너의 SQLite(WAL)로 큐만 옮긴다.

```swift
// Models.swift
struct WidgetSnapshot: Codable {
    var version: Int
    var baseDate: String
    var items: [WidgetItem]
    var stats: Stats
    var streak: Streak
    struct Stats: Codable { var total, overdue, dueToday, dueSoon: Int; var healthyRatio: Double }
    struct Streak: Codable { var days: Int; var last7: [Bool] }
}

struct WidgetItem: Codable, Identifiable, Hashable {
    var id: String
    var name: String
    var iconName: String
    var category: String
    var cycleDays: Int
    var nextReplaceDate: String
    var pendingDone: Bool?

    /// 앱(date-fns differenceInCalendarDays)과 같은 의미: 로컬 달력 날짜 차이
    func dDay(on day: Date) -> Int {
        guard let next = LocalDay.parse(nextReplaceDate) else { return 0 }
        let cal = Calendar.current
        return cal.dateComponents([.day], from: cal.startOfDay(for: day), to: next).day ?? 0
    }
}

struct PendingAction: Codable {
    var actionId: String
    var type: String      // "markReplaced"
    var itemId: String
    var date: String      // "yyyy-MM-dd"
    var createdAt: String
}

enum LocalDay {
    static let formatter: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = .current
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()
    static func parse(_ s: String) -> Date? { formatter.date(from: s) }
    static func string(_ d: Date) -> String { formatter.string(from: d) }
}
```

### 2.3 2x2 루틴 위젯 — `SimpleWidgetEntry` + `TimelineProvider`

```swift
// RoutineWidget.swift
import WidgetKit
import SwiftUI

struct SimpleWidgetEntry: TimelineEntry {
    let date: Date                 // 이 엔트리가 표시되기 시작하는 시각
    let today: [WidgetItem]        // D-Day ≤ 0 (지연 포함) — 최대 3개
    let upcoming: [WidgetItem]     // D-1 ~ D-3
    let nextMidnight: Date         // 카운트다운 목표
    let isPlaceholder: Bool

    static let placeholder = SimpleWidgetEntry(
        date: .now, today: WidgetItem.samples, upcoming: [], nextMidnight: .now.nextMidnight, isPlaceholder: true)
}

struct RoutineProvider: TimelineProvider {
    func placeholder(in context: Context) -> SimpleWidgetEntry { .placeholder }

    func getSnapshot(in context: Context, completion: @escaping (SimpleWidgetEntry) -> Void) {
        completion(context.isPreview ? .placeholder : makeEntry(at: .now))
    }

    /// 타임라인 = [지금, 다음 자정]. 자정 엔트리에서 D-Day가 하루 줄어든 목록으로 바뀐다.
    /// 카운트다운 숫자는 Text(.timer)가 시스템에서 매초 그리므로 분/초 단위 엔트리를 만들지 않는다 (예산 절약).
    func getTimeline(in context: Context, completion: @escaping (Timeline<SimpleWidgetEntry>) -> Void) {
        let now = Date.now
        let midnight = now.nextMidnight
        let entries = [makeEntry(at: now), makeEntry(at: midnight)]
        // 자정 엔트리 이후 다시 요청 → 매일 1회 + 앱이 데이터를 바꿀 때 reload
        completion(Timeline(entries: entries, policy: .after(midnight.addingTimeInterval(60))))
    }

    private func makeEntry(at day: Date) -> SimpleWidgetEntry {
        let items = SharedStore.loadSnapshot()?.items ?? []
        let today = items.filter { $0.dDay(on: day) <= 0 }.prefix(3)
        let upcoming = items.filter { (1...3).contains($0.dDay(on: day)) }.prefix(2)
        return SimpleWidgetEntry(date: day, today: Array(today), upcoming: Array(upcoming),
                                 nextMidnight: day.nextMidnight, isPlaceholder: false)
    }
}

extension Date {
    var nextMidnight: Date {
        Calendar.current.nextDate(after: self, matching: DateComponents(hour: 0, minute: 0), matchingPolicy: .nextTime)!
    }
}
```

**자정 카운트다운 팁** — ⚠️ 2026-12-04 위젯에서 카운트다운을 제거했다 (라벨 없는 `HH:MM:SS`가 무슨 숫자인지 전달되지 않음). 아래와 이 문서의 `.timer`·`Chronometer` 예시는 다시 넣을 때를 위한 참고용이다. 자정 엔트리·자정 Worker는 목록·D-Day 갱신에 계속 쓴다.
- `Text(entry.nextMidnight, style: .timer)` → 시스템이 매초 `HH:MM:SS`를 갱신한다. 타임라인 엔트리를 1초·1분마다 만들 필요가 없다 (위젯 리로드 예산은 하루 약 40~70회).
- 자정이 지나면 `.timer`는 **0에서 다시 올라가는 경과 시간**이 된다. 그래서 반드시 자정 엔트리를 하나 더 넣어 새 목표(`다음날 자정`)로 교체한다.
- 남은 시간을 진행 바로도 보이려면 `ProgressView(timerInterval: startOfDay...nextMidnight, countsDown: true)`를 쓴다 — 역시 시스템이 그린다.
- 폭 고정: `.monospacedDigit()` + `.multilineTextAlignment(.trailing)`; 타이머 텍스트는 내용 폭을 크게 잡으므로 `.frame(maxWidth: 64)`로 제한.

### 2.4 인터랙티브 체크 — `ToggleRoutineIntent`

```swift
// ToggleRoutineIntent.swift
import AppIntents
import WidgetKit
import UserNotifications

struct ToggleRoutineIntent: AppIntent {
    static var title: LocalizedStringResource = "교체 완료 표시"
    static var description = IntentDescription("앱을 열지 않고 소모품을 오늘 교체한 것으로 표시합니다.")
    /// 위젯 버튼에서만 쓰는 인텐트 — 단축어 앱에는 노출하지 않는다
    static var isDiscoverable: Bool = false

    @Parameter(title: "품목 ID") var itemId: String

    init() {}
    init(itemId: String) { self.itemId = itemId }

    func perform() async throws -> some IntentResult {
        guard var snapshot = SharedStore.loadSnapshot(),
              let index = snapshot.items.firstIndex(where: { $0.id == itemId }) else { return .result() }

        let today = LocalDay.string(.now)
        let item = snapshot.items[index]

        // 1) 낙관적 갱신: 다음 교체일 = 오늘 + 주기 → 목록에서 즉시 사라지고 체크 애니메이션
        let next = Calendar.current.date(byAdding: .day, value: item.cycleDays, to: Calendar.current.startOfDay(for: .now))!
        snapshot.items[index].nextReplaceDate = LocalDay.string(next)
        snapshot.items[index].pendingDone = true
        SharedStore.saveSnapshot(snapshot)

        // 2) 앱에 전달할 액션 큐 (앱이 다음 실행·복귀 때 store에 반영 → 알림 전체 재예약)
        SharedStore.enqueue(PendingAction(actionId: UUID().uuidString, type: "markReplaced",
                                          itemId: itemId, date: today,
                                          createdAt: ISO8601DateFormatter().string(from: .now)))

        // 3) 이 품목의 '오늘 교체' 알림이 앱 반영 전에 울리지 않도록 대기 중인 로컬 알림만 제거
        //    (expo-notifications는 content.data를 userInfo에 담는다 — 실제 키 구조는 개발 빌드에서 확인)
        let center = UNUserNotificationCenter.current()
        let pending = await center.pendingNotificationRequests()
        let ids = pending.filter { req in
            (req.content.userInfo["body"] as? [String: Any])?["itemId"] as? String == itemId
                || req.content.userInfo["itemId"] as? String == itemId
        }.map(\.identifier)
        center.removePendingNotificationRequests(withIdentifiers: ids)

        // 4) 위젯 갱신 — 인터랙티브 인텐트 후에는 자동 리로드되지만, 같은 데이터를 쓰는 다른 위젯(대시보드)까지 명시적으로 갱신
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}
```

> 앱이 실행 중이면 앱 쪽 `AppState` 리스너가 큐를 바로 비운다. 앱이 종료돼 있어도 위젯은 낙관적 스냅샷으로 올바르게 보이고, 다음 실행 때 store·알림이 맞춰진다.

### 2.5 2x2 루틴 위젯 View (오늘의 리셋)

```swift
struct RoutineWidgetView: View {
    let entry: SimpleWidgetEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text("오늘의 리셋").font(.system(size: 13, weight: .bold))
                Spacer()
                Text(entry.nextMidnight, style: .timer)          // 자정까지 남은 시간
                    .font(.system(size: 11, weight: .semibold).monospacedDigit())
                    .multilineTextAlignment(.trailing)
                    .frame(maxWidth: 58)
                    .foregroundStyle(.secondary)
            }
            if entry.today.isEmpty {
                Label("오늘 교체할 품목 없음", systemImage: "checkmark.seal.fill")
                    .font(.system(size: 12, weight: .medium)).foregroundStyle(.green)
                Spacer(minLength: 0)
            } else {
                ForEach(entry.today) { item in
                    Button(intent: ToggleRoutineIntent(itemId: item.id)) {
                        HStack(spacing: 8) {
                            Image(systemName: item.pendingDone == true ? "checkmark.circle.fill" : "circle")
                                .font(.system(size: 17))
                                .foregroundStyle(item.pendingDone == true ? .green : .primary.opacity(0.6))
                                .contentTransition(.symbolEffect(.replace))
                            Text(item.name).font(.system(size: 13, weight: .medium)).lineLimit(1)
                            Spacer(minLength: 0)
                            Text(ddayLabel(item.dDay(on: entry.date)))
                                .font(.system(size: 11, weight: .bold).monospacedDigit())
                                .foregroundStyle(item.dDay(on: entry.date) < 0 ? .red : .orange)
                        }
                        .padding(.vertical, 6).padding(.horizontal, 8)
                        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
                Spacer(minLength: 0)
            }
        }
        .containerBackground(for: .widget) { WidgetBackground() }   // iOS 17 필수
        .widgetURL(URL(string: "resetdayapp://"))                  // 체크박스 밖 탭 → 앱 열기
    }
}

func ddayLabel(_ d: Int) -> String { d == 0 ? "D-Day" : d < 0 ? "+\(-d)일" : "D-\(d)" }

struct WidgetBackground: View {
    var body: some View {
        LinearGradient(colors: [Color(red: 0.07, green: 0.20, blue: 0.16), Color(red: 0.04, green: 0.12, blue: 0.10)],
                       startPoint: .topLeading, endPoint: .bottomTrailing)
    }
}
```

### 2.6 대시보드 위젯 View — 2x2 / 2x4 (원형 프로그레스 + 7일 스트릭)

```swift
struct DashboardWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: DashboardEntry   // stats, streak, nextItems, nextMidnight

    var body: some View {
        Group {
            switch family {
            case .systemSmall: small
            default: medium
            }
        }
        .containerBackground(for: .widget) { WidgetBackground() }
    }

    // 2x2: 링 + 연속 일수
    private var small: some View {
        VStack(spacing: 8) {
            ProgressRing(progress: entry.stats.healthyRatio, lineWidth: 10)
                .overlay(VStack(spacing: 0) {
                    Text("\(Int(entry.stats.healthyRatio * 100))%").font(.system(size: 22, weight: .bold).monospacedDigit())
                    Text("관리 양호").font(.system(size: 10, weight: .medium)).foregroundStyle(.secondary)
                })
                .frame(width: 92, height: 92)
            Label("\(entry.streak.days)일 연속", systemImage: "flame.fill")
                .font(.system(size: 12, weight: .semibold)).foregroundStyle(.orange)
        }
    }

    // 2x4: 왼쪽 링 / 오른쪽 7일 스트릭 + 다음 교체 품목
    private var medium: some View {
        HStack(spacing: 14) {
            ProgressRing(progress: entry.stats.healthyRatio, lineWidth: 12)
                .overlay(Text("\(Int(entry.stats.healthyRatio * 100))%").font(.system(size: 24, weight: .bold).monospacedDigit()))
                .frame(width: 104, height: 104)

            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Label("\(entry.streak.days)일 연속 지연 0", systemImage: "flame.fill")
                        .font(.system(size: 13, weight: .bold)).foregroundStyle(.orange)
                    Spacer()
                }
                StreakDots(last7: entry.streak.last7)
                VStack(alignment: .leading, spacing: 4) {
                    ForEach(entry.nextItems.prefix(2)) { item in
                        HStack {
                            Text(item.name).font(.system(size: 12, weight: .medium)).lineLimit(1)
                            Spacer()
                            Text(ddayLabel(item.dDay(on: entry.date))).font(.system(size: 11, weight: .bold).monospacedDigit())
                        }
                    }
                }
                .padding(8)
                .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            }
        }
    }
}

struct ProgressRing: View {
    let progress: Double; let lineWidth: CGFloat
    var body: some View {
        ZStack {
            Circle().stroke(.white.opacity(0.15), lineWidth: lineWidth)
            Circle().trim(from: 0, to: max(0.02, progress))
                .stroke(AngularGradient(colors: [.mint, .green, .mint], center: .center),
                        style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .rotationEffect(.degrees(-90))
        }
        .widgetAccentable()   // iOS 18+ 틴트/액센트 렌더링 모드에서 강조색 유지
    }
}

struct StreakDots: View {
    let last7: [Bool]
    private let labels = ["월", "화", "수", "목", "금", "토", "일"]
    var body: some View {
        HStack(spacing: 6) {
            ForEach(Array(last7.enumerated()), id: \.offset) { i, done in
                VStack(spacing: 2) {
                    Circle().fill(done ? AnyShapeStyle(.orange) : AnyShapeStyle(.white.opacity(0.18)))
                        .frame(width: 14, height: 14)
                        .overlay(done ? Image(systemName: "checkmark").font(.system(size: 7, weight: .black)) : nil)
                    Text(labels[i]).font(.system(size: 8)).foregroundStyle(.secondary)
                }
            }
        }
    }
}
```

**유리 질감(`.ultraThinMaterial`) 주의**
- 위젯은 배경화면을 실제로 블러하지 않는다. `.containerBackground` 위의 머티리얼은 **위젯 배경 그라데이션 위에서만** 반투명 효과를 낸다 → 그라데이션을 깔고 그 위 카드에 머티리얼을 쓰면 의도한 유리 느낌이 난다.
- iOS 18 틴트 모드 / iOS 26 클리어(유리) 렌더링 모드에서는 시스템이 배경을 제거하고 콘텐츠를 단색 처리한다. 강조할 요소에만 `.widgetAccentable()`을 붙이고, `@Environment(\.widgetRenderingMode)`가 `.fullColor`가 아닐 때는 색 대신 굵기·투명도로 위계를 준다.

### 2.7 위젯 번들

```swift
@main
struct ResetDayWidgetBundle: WidgetBundle {
    var body: some Widget {
        RoutineWidget()     // kind: "RoutineWidget", families: [.systemSmall]
        DashboardWidget()   // kind: "DashboardWidget", families: [.systemSmall, .systemMedium]
    }
}

struct RoutineWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "RoutineWidget", provider: RoutineProvider()) { RoutineWidgetView(entry: $0) }
            .configurationDisplayName("오늘의 리셋")
            .description("오늘 교체할 소모품을 바로 체크해요.")
            .supportedFamilies([.systemSmall])
            .contentMarginsDisabled()   // 자체 패딩 사용 시
    }
}
```

**앱 쪽 리로드 (로컬 Expo 모듈 iOS 구현)**

```swift
// modules/reset-day-widget/ios/ResetDayWidgetModule.swift
import ExpoModulesCore
import WidgetKit

public class ResetDayWidgetModule: Module {
    let suite = UserDefaults(suiteName: "group.com.yksoon.resetday")
    public func definition() -> ModuleDefinition {
        Name("ResetDayWidget")
        Function("setSnapshot") { (json: String) in suite?.set(json, forKey: "rd.widget.snapshot.v1") }
        Function("reloadAll") { WidgetCenter.shared.reloadAllTimelines() }
        Function("takePendingActions") { () -> String in
            let json = suite?.string(forKey: "rd.widget.pendingActions.v1") ?? "[]"
            suite?.set("[]", forKey: "rd.widget.pendingActions.v1")
            return json
        }
    }
}
```

---

## 3. Android — Kotlin · Jetpack Glance

### 3.1 모듈 구성 (로컬 Expo 모듈 — `android/`를 직접 고치지 않는다)

```
modules/reset-day-widget/
├── expo-module.config.json
├── index.ts                                   # WidgetBridge (setSnapshot / reloadAll / takePendingActions)
└── android/
    ├── build.gradle                            # glance-appwidget, glance-material3, work-runtime-ktx, datastore-preferences
    └── src/main/
        ├── AndroidManifest.xml                 # 두 receiver 선언 → 앱 매니페스트에 병합
        ├── java/com/yksoon/resetday/widget/
        │   ├── ResetDayWidgetModule.kt         # Expo 모듈 (JS 브리지)
        │   ├── WidgetRepository.kt             # 공유 DataStore 읽기/쓰기 + 큐
        │   ├── ControlWidget.kt                # 4x2 '하루를 리셋하다' 종합 제어
        │   ├── AchievementWidget.kt            # 2x2 오늘의 달성
        │   ├── Actions.kt                      # ActionCallback ( + / ✓ / ↻ )
        │   ├── RingBitmap.kt                   # 원형 게이지 비트맵
        │   └── MidnightWorker.kt               # 자정 갱신
        └── res/
            ├── xml/control_widget_info.xml
            ├── xml/achievement_widget_info.xml
            ├── drawable/ic_flame.xml · ic_check.xml · ic_plus.xml · ic_refresh.xml
            └── layout/widget_countdown.xml     # Chronometer (Glance 미지원 → AndroidRemoteViews)
```

```gradle
dependencies {
  implementation "androidx.glance:glance-appwidget:1.1.1"
  implementation "androidx.glance:glance-material3:1.1.1"
  implementation "androidx.datastore:datastore-preferences:1.1.1"
  implementation "androidx.work:work-runtime-ktx:2.9.1"
}
```

> 버전은 작성 시점 예시다. 실제 구현 때 SDK 58의 Kotlin/Compose 버전과 호환되는 최신 안정판을 확인해 맞춘다.

### 3.2 데이터 공유 — 공용 DataStore + 인스턴스별 Glance 상태

| 저장소 | 범위 | 내용 |
| --- | --- | --- |
| `reset_day_widget` Preferences DataStore | **앱 전체** (앱·모든 위젯 공용) | `snapshot` JSON, `pendingActions` JSON |
| `PreferencesGlanceStateDefinition` (`updateAppWidgetState`) | **위젯 인스턴스(`glanceId`)별** | 마지막 액션 피드백(`lastAction`, `lastActionAt`), 표시 모드 |

ContentProvider는 다른 앱에 데이터를 노출할 때 필요하다. 위젯 receiver는 **같은 앱 프로세스**에서 돌기 때문에 DataStore 싱글톤을 직접 공유하면 된다 (ContentProvider 불필요).

```kotlin
// WidgetRepository.kt
private val Context.widgetStore by preferencesDataStore(name = "reset_day_widget")

object WidgetRepository {
    private val SNAPSHOT = stringPreferencesKey("rd.widget.snapshot.v1")
    private val QUEUE = stringPreferencesKey("rd.widget.pendingActions.v1")
    private val json = Json { ignoreUnknownKeys = true }

    suspend fun snapshot(context: Context): WidgetSnapshot? =
        context.widgetStore.data.first()[SNAPSHOT]?.let { runCatching { json.decodeFromString<WidgetSnapshot>(it) }.getOrNull() }

    suspend fun saveSnapshot(context: Context, raw: String) =
        context.widgetStore.edit { it[SNAPSHOT] = raw }

    /** DataStore edit은 원자적이므로 큐 append/take가 경합에 안전하다 */
    suspend fun markReplaced(context: Context, itemId: String, today: LocalDate) {
        context.widgetStore.edit { prefs ->
            val snap = prefs[SNAPSHOT]?.let { json.decodeFromString<WidgetSnapshot>(it) } ?: return@edit
            val updated = snap.copy(items = snap.items.map {
                if (it.id == itemId) it.copy(nextReplaceDate = today.plusDays(it.cycleDays.toLong()).toString(), pendingDone = true) else it
            })
            prefs[SNAPSHOT] = json.encodeToString(updated)
            val queue = prefs[QUEUE]?.let { json.decodeFromString<List<PendingAction>>(it) }.orEmpty()
            if (queue.none { it.itemId == itemId && it.date == today.toString() }) {
                prefs[QUEUE] = json.encodeToString(queue + PendingAction(UUID.randomUUID().toString(), "markReplaced", itemId, today.toString(), Instant.now().toString()))
            }
        }
    }

    suspend fun takePendingActions(context: Context): String {
        var raw = "[]"
        context.widgetStore.edit { raw = it[QUEUE] ?: "[]"; it[QUEUE] = "[]" }
        return raw
    }
}

@Serializable data class WidgetItem(
    val id: String, val name: String, val iconName: String, val category: String,
    val cycleDays: Int, val nextReplaceDate: String, val pendingDone: Boolean? = null,
) {
    /** 앱(date-fns differenceInCalendarDays)과 같은 의미: 로컬 달력 날짜 차이 */
    fun dDay(today: LocalDate = LocalDate.now()) = ChronoUnit.DAYS.between(today, LocalDate.parse(nextReplaceDate)).toInt()
}
```

### 3.3 `GlanceAppWidget` · `GlanceAppWidgetReceiver` 선언

```kotlin
// ControlWidget.kt — 4x2 '하루를 리셋하다'
class ControlWidget : GlanceAppWidget() {
    override val stateDefinition = PreferencesGlanceStateDefinition
    override val sizeMode = SizeMode.Responsive(setOf(DpSize(250.dp, 110.dp), DpSize(320.dp, 140.dp)))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        // ⚠️ 데이터 로드는 provideContent 밖(코루틴)에서 — 컴포지션 안에서는 suspend 호출 불가
        val snapshot = WidgetRepository.snapshot(context)
        val ring = RingBitmap.render(context, snapshot?.stats?.healthyRatio ?: 0.0, sizePx = 168)
        provideContent {
            GlanceTheme(colors = ResetDayGlanceColors) {
                ControlContent(snapshot, ring)
            }
        }
    }
}

class ControlWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = ControlWidget()
    override fun onEnabled(context: Context) { MidnightWorker.schedule(context) }
}

class AchievementWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = AchievementWidget()
    override fun onEnabled(context: Context) { MidnightWorker.schedule(context) }
}
```

```xml
<!-- modules/reset-day-widget/android/src/main/AndroidManifest.xml (앱 매니페스트에 병합) -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <application>
    <receiver android:name="com.yksoon.resetday.widget.ControlWidgetReceiver"
              android:exported="true" android:label="하루를 리셋하다">
      <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>
      <meta-data android:name="android.appwidget.provider" android:resource="@xml/control_widget_info" />
    </receiver>
    <receiver android:name="com.yksoon.resetday.widget.AchievementWidgetReceiver"
              android:exported="true" android:label="오늘의 달성">
      <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>
      <meta-data android:name="android.appwidget.provider" android:resource="@xml/achievement_widget_info" />
    </receiver>
  </application>
</manifest>
```

### 3.4 `AppWidgetProviderInfo` XML 가이드

```xml
<!-- res/xml/control_widget_info.xml — 4x2 -->
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:description="@string/control_widget_description"
    android:initialLayout="@layout/glance_default_loading_layout"
    android:previewImage="@drawable/preview_control"
    android:previewLayout="@layout/glance_default_loading_layout"
    android:minWidth="250dp"  android:minHeight="110dp"
    android:minResizeWidth="180dp" android:minResizeHeight="110dp"
    android:maxResizeWidth="420dp" android:maxResizeHeight="220dp"
    android:targetCellWidth="4" android:targetCellHeight="2"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen"
    android:widgetFeatures="reconfigurable|configuration_optional"
    android:updatePeriodMillis="0" />
```

| 속성 | 값 | 이유 |
| --- | --- | --- |
| `targetCellWidth/Height` | 4×2 / 2×2 | Android 12+ 런처가 셀 단위로 배치 (갤럭시 One UI 포함) |
| `minWidth/minHeight` | 4x2: 250×110dp / 2x2: 110×110dp | 12 미만 런처·셀 계산 폴백 (`70 × n − 30`dp 공식 기준) |
| `updatePeriodMillis` | `0` | 주기 폴링 대신 **앱 push + 자정 Worker**로 갱신 (배터리) |
| `previewLayout` / `previewImage` | 둘 다 | 12+는 실제 레이아웃 미리보기, 이전 버전은 이미지 |
| `initialLayout` | Glance 기본 로딩 레이아웃 | 첫 렌더 전 빈 위젯 방지 |

### 3.5 버튼 액션 — `+` / `✓` / `↻` (`ActionCallback`)

```kotlin
// Actions.kt
val ItemIdKey = ActionParameters.Key<String>("itemId")
private val LastActionKey = stringPreferencesKey("lastAction")
private val LastActionAtKey = longPreferencesKey("lastActionAt")

/** ✓ 가장 임박한(또는 지정한) 품목을 오늘 교체 완료로 — 앱을 열지 않는다 */
class CompleteNextAction : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        val itemId = parameters[ItemIdKey]
            ?: WidgetRepository.snapshot(context)?.items?.firstOrNull { it.dDay() <= 0 }?.id
            ?: return
        WidgetRepository.markReplaced(context, itemId, LocalDate.now())   // 낙관적 스냅샷 + 큐 (원자적)

        // glanceId(이 위젯 인스턴스)의 상태 갱신 → 누른 위젯에만 "완료!" 피드백 표시
        updateAppWidgetState(context, PreferencesGlanceStateDefinition, glanceId) { prefs ->
            prefs.toMutablePreferences().apply {
                this[LastActionKey] = "done:$itemId"
                this[LastActionAtKey] = System.currentTimeMillis()
            }
        }
        ControlWidget().update(context, glanceId)        // 누른 위젯 즉시
        AchievementWidget().updateAll(context)           // 같은 데이터를 쓰는 다른 위젯도
    }
}

/** ↻ 기준일 재계산 + 새로고침 (자정을 지났는데 Worker가 늦은 경우 등) */
class RefreshAction : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        updateAppWidgetState(context, glanceId) { it[LastActionKey] = "refresh" }
        ControlWidget().updateAll(context)
        AchievementWidget().updateAll(context)
    }
}

// + 는 폼 입력이 필요하므로 백그라운드 콜백이 아니라 앱을 연다 (딥링크 → 추가 모달)
fun addItemAction(context: Context) = actionStartActivity(
    Intent(Intent.ACTION_VIEW, Uri.parse("resetdayapp://add")).setPackage(context.packageName)
)
```

- **무거운 작업은 WorkManager로:** `ActionCallback`은 브로드캐스트 수명(약 10초) 안에서 끝나야 한다. DataStore 쓰기·리렌더 정도는 충분하지만, 네트워크·대량 계산이 필요하면 `OneTimeWorkRequest`로 넘긴다.
- **알림 정합성 (한계):** expo-notifications의 Android 예약은 라이브러리 내부 저장소·AlarmManager에 있어 위젯에서 안전하게 취소할 수 없다. 앱이 열리면 큐 반영 → 전체 재예약으로 맞춰지지만, 그 전에 해당 품목의 D-Day 알림이 한 번 울릴 수 있다. 필요하면 `CompleteNextAction`에서 앱을 **헤드리스 JS 태스크**로 깨워 `resyncNotifications()`를 실행하는 확장을 검토한다.

### 3.6 Glance UI 제약 대응

| 제약 (RemoteViews 기반) | 대응 |
| --- | --- |
| `Canvas`·커스텀 드로잉 없음 → 결정형 원형 게이지 불가 (`CircularProgressIndicator`는 무한 회전만) | `RingBitmap.render()`로 `android.graphics.Canvas`에 그려 `ImageProvider(bitmap)` |
| 블러·머티리얼 없음 | 반투명 색(`ColorProvider(Color(0x33FFFFFF))`) + `cornerRadius` 카드로 유리 톤 흉내 |
| 타이머 텍스트 없음 | `AndroidRemoteViews` + `Chronometer`(`setChronometerCountDown(true)`, base = 자정의 `elapsedRealtime`) |
| Compose `Modifier` 사용 불가 | `GlanceModifier` (`padding`, `background`, `cornerRadius`(12+), `clickable(action)`, `fillMaxWidth`, `size`) |
| 컴포저블 제한 | `Box`·`Row`·`Column`·`Text`·`Image`·`Button`·`CircleIconButton`·`LazyColumn`·`LinearProgressIndicator`·`CheckBox`만 사용 |
| 다크모드 | `GlanceTheme` + `ColorProvider(day, night)` |
| 크기별 레이아웃 | `SizeMode.Responsive` + `LocalSize.current`로 분기 (트리는 동일하게, 스타일만 변경) |

```kotlin
// RingBitmap.kt — 결정형 원형 게이지
object RingBitmap {
    fun render(context: Context, progress: Double, sizePx: Int): Bitmap {
        val bmp = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
        val c = android.graphics.Canvas(bmp)
        val stroke = sizePx * 0.11f
        val rect = RectF(stroke / 2, stroke / 2, sizePx - stroke / 2, sizePx - stroke / 2)
        val track = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = stroke; color = 0x33FFFFFF }
        val arc = Paint(track).apply {
            color = 0xFF4ADE80.toInt(); strokeCap = Paint.Cap.ROUND
            shader = SweepGradient(sizePx / 2f, sizePx / 2f, intArrayOf(0xFF34D399.toInt(), 0xFF4ADE80.toInt(), 0xFF34D399.toInt()), null)
        }
        c.drawArc(rect, 0f, 360f, false, track)
        c.drawArc(rect, -90f, (360 * progress.coerceIn(0.02, 1.0)).toFloat(), false, arc)
        return bmp
    }
}
```

### 3.7 4x2 종합 제어 위젯 레이아웃

```kotlin
@Composable
private fun ControlContent(snapshot: WidgetSnapshot?, ring: Bitmap) {
    val context = LocalContext.current
    val today = LocalDate.now()
    val due = snapshot?.items?.filter { it.dDay(today) <= 0 }.orEmpty()
    val next = snapshot?.items?.firstOrNull { it.dDay(today) > 0 }

    Column(
        modifier = GlanceModifier.fillMaxSize().cornerRadius(24.dp)
            .background(ImageProvider(R.drawable.bg_widget_gradient))   // 다크 그린 그라데이션 shape drawable
            .padding(14.dp)
            .clickable(actionStartActivity(Intent(Intent.ACTION_VIEW, Uri.parse("resetdayapp://")))),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = GlanceModifier.fillMaxWidth()) {
            Text("하루를 리셋하다", style = TextStyle(color = WhiteText, fontSize = 15.sp, fontWeight = FontWeight.Bold))
            Spacer(GlanceModifier.defaultWeight())
            AndroidRemoteViews(countdownRemoteViews(context))           // 자정까지 HH:MM:SS
        }
        Spacer(GlanceModifier.height(10.dp))
        Row(GlanceModifier.fillMaxWidth().defaultWeight(), verticalAlignment = Alignment.CenterVertically) {
            Box(GlanceModifier.size(76.dp), contentAlignment = Alignment.Center) {
                Image(ImageProvider(ring), contentDescription = "관리 양호율", modifier = GlanceModifier.fillMaxSize())
                Text("${((snapshot?.stats?.healthyRatio ?: 0.0) * 100).roundToInt()}%",
                     style = TextStyle(color = WhiteText, fontSize = 17.sp, fontWeight = FontWeight.Bold))
            }
            Spacer(GlanceModifier.width(12.dp))
            Column(GlanceModifier.defaultWeight()) {
                Text(if (due.isEmpty()) "오늘 교체할 품목 없음" else "오늘 교체 ${due.size}개 · ${due.first().name}",
                     style = TextStyle(color = WhiteText, fontSize = 13.sp, fontWeight = FontWeight.Medium), maxLines = 1)
                Spacer(GlanceModifier.height(6.dp))
                LinearProgressIndicator(
                    progress = (snapshot?.stats?.healthyRatio ?: 0.0).toFloat(),
                    modifier = GlanceModifier.fillMaxWidth().height(6.dp),
                    color = ColorProvider(Color(0xFF4ADE80)), backgroundColor = ColorProvider(Color(0x33FFFFFF)),
                )
                Spacer(GlanceModifier.height(6.dp))
                Text(next?.let { "다음: ${it.name} D-${it.dDay(today)}" } ?: "",
                     style = TextStyle(color = MutedText, fontSize = 11.sp), maxLines = 1)
            }
        }
        Spacer(GlanceModifier.height(10.dp))
        Row(GlanceModifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            ControlButton(R.drawable.ic_plus, "추가", addItemAction(context))
            Spacer(GlanceModifier.width(10.dp))
            ControlButton(R.drawable.ic_check, "교체 완료",
                actionRunCallback<CompleteNextAction>(actionParametersOf(ItemIdKey to (due.firstOrNull()?.id ?: ""))),
                highlighted = due.isNotEmpty())
            Spacer(GlanceModifier.width(10.dp))
            ControlButton(R.drawable.ic_refresh, "새로고침", actionRunCallback<RefreshAction>())
        }
    }
}

@Composable
private fun ControlButton(icon: Int, label: String, action: Action, highlighted: Boolean = false) {
    Box(
        modifier = GlanceModifier.size(width = 64.dp, height = 36.dp).cornerRadius(18.dp)
            .background(if (highlighted) ColorProvider(Color(0xFF22C55E)) else ColorProvider(Color(0x26FFFFFF)))
            .clickable(action),
        contentAlignment = Alignment.Center,
    ) { Image(ImageProvider(icon), contentDescription = label, modifier = GlanceModifier.size(18.dp)) }
}

private fun countdownRemoteViews(context: Context) =
    RemoteViews(context.packageName, R.layout.widget_countdown).apply {
        val msToMidnight = Duration.between(LocalDateTime.now(), LocalDate.now().plusDays(1).atStartOfDay()).toMillis()
        setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + msToMidnight, null, true)
        setChronometerCountDown(R.id.countdown, true)
    }
```

> `ItemIdKey`가 빈 문자열이면 `CompleteNextAction`이 스냅샷에서 가장 임박한 품목을 다시 찾는다 (`parameters[ItemIdKey]`를 `takeIf { it.isNotEmpty() }`로 처리).

### 3.8 2x2 오늘의 달성 위젯 (원형/가로형 게이지 + 불꽃)

```kotlin
class AchievementWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Exact
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snap = WidgetRepository.snapshot(context)
        val ring = RingBitmap.render(context, snap?.stats?.healthyRatio ?: 0.0, sizePx = 220)
        provideContent { AchievementContent(snap, ring) }
    }
}

@Composable
private fun AchievementContent(snap: WidgetSnapshot?, ring: Bitmap) {
    val ratio = snap?.stats?.healthyRatio ?: 0.0
    Column(
        modifier = GlanceModifier.fillMaxSize().cornerRadius(24.dp)
            .background(ImageProvider(R.drawable.bg_widget_gradient)).padding(12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("오늘의 달성", style = TextStyle(color = MutedText, fontSize = 12.sp, fontWeight = FontWeight.Medium))
        Spacer(GlanceModifier.height(6.dp))
        Box(GlanceModifier.size(86.dp), contentAlignment = Alignment.Center) {
            Image(ImageProvider(ring), contentDescription = null, modifier = GlanceModifier.fillMaxSize())
            Text("${(ratio * 100).roundToInt()}%", style = TextStyle(color = WhiteText, fontSize = 20.sp, fontWeight = FontWeight.Bold))
        }
        Spacer(GlanceModifier.defaultWeight())
        Row(verticalAlignment = Alignment.CenterVertically) {
            Image(ImageProvider(R.drawable.ic_flame), contentDescription = "연속", modifier = GlanceModifier.size(16.dp))
            Spacer(GlanceModifier.width(4.dp))
            Text("${snap?.streak?.days ?: 0}일 연속", style = TextStyle(color = ColorProvider(Color(0xFFFFA94D)), fontSize = 13.sp, fontWeight = FontWeight.Bold))
        }
    }
}
```

### 3.9 자정 갱신 — `MidnightWorker`

```kotlin
class MidnightWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        ControlWidget().updateAll(applicationContext)       // D-Day는 렌더 시 LocalDate.now() 기준 재계산
        AchievementWidget().updateAll(applicationContext)
        schedule(applicationContext)                         // 다음 자정 재예약
        return Result.success()
    }
    companion object {
        fun schedule(context: Context) {
            val delay = Duration.between(LocalDateTime.now(), LocalDate.now().plusDays(1).atStartOfDay().plusMinutes(1))
            WorkManager.getInstance(context).enqueueUniqueWork(
                "rd-widget-midnight", ExistingWorkPolicy.REPLACE,
                OneTimeWorkRequestBuilder<MidnightWorker>().setInitialDelay(delay).build(),
            )
        }
    }
}
```

- 정확한 알람(`SCHEDULE_EXACT_ALARM`)은 쓰지 않는다 (Play 정책·권한 부담). 몇 분 늦을 수 있으므로 ↻ 버튼과 앱 push가 보완한다.
- 카운트다운 숫자는 `Chronometer`가 스스로 갱신하므로 Worker는 하루 1번이면 충분하다.

---

## 4. 테스트 · 출시 체크리스트

- [ ] 위젯 추가 직후(앱 데이터 없음) 빈 상태 / 품목 0개 / 품목 20개(12개 제한) 렌더링
- [ ] 위젯 ✓ → 앱 종료 상태 → 앱 실행: store `lastReplacedDate`·알림 재예약·스냅샷 재전송 확인, 같은 액션 2번 반영 안 됨
- [ ] 23:59 → 00:00 경계: 타이머가 0에서 다음날 카운트다운으로 바뀌고 D-Day가 1씩 줄어드는지 (시간대 변경·서머타임 포함)
- [ ] iOS: 틴트(18)·클리어(26) 렌더링 모드, 다크/라이트, `.ultraThinMaterial` 카드 가독성
- [ ] Android: One UI 런처 4x2/2x2 배치·리사이즈, 다크모드, 배터리 최적화 상태에서 자정 갱신
- [ ] 위젯이 기기 내부에서만 동작해 **개인정보처리방침 변경이 필요 없는지** 재확인 (네트워크·새 권한 없음). 권한이 늘면 `app.json` `blockedPermissions`와 방침을 함께 수정
- [ ] `npx tsc --noEmit` · `npx expo lint` · `npx expo-doctor` · development 빌드(iOS/Android)

## 5. 구현 순서 제안

1. `WidgetSnapshot` 타입 + `buildWidgetSnapshot()` (JS, 단위 테스트) — 위젯 없이도 검증 가능
2. 로컬 Expo 모듈 `reset-day-widget` (iOS/Android `setSnapshot`·`reloadAll`·`takePendingActions`)
3. iOS 대시보드(읽기 전용) → 루틴 위젯 + `ToggleRoutineIntent`
4. Android 2x2 달성 위젯 → 4x2 종합 제어 + `ActionCallback` + `MidnightWorker`
5. store v4 `dailyLog`(스트릭) — 필요 시
